"use client"

import {useState, useMemo, useLayoutEffect, useEffect} from "react"
import {UtensilsCrossed, Undo2, Fullscreen, Monitor, MonitorX, Settings} from "lucide-react"
import {useOrderStore} from "@/lib/order-store"
import {OrderCard} from "./order-card"
import {SettingsPanel} from "./settings-panel"
import {ConnectionBadge} from "./connection-badge"
import {cn} from "@/lib/utils"
import {getTimestampFromReceivedDate} from "@/lib/utils"
import {storage} from "@/hooks/use-storage"

type StatusFilter = "all" | "pending" | "in_production" | "produced"
type Density = "normal" | "compact"

function getResponsiveConfig(width: number, isFullscreen: boolean) {
    const fullscreenBonus = isFullscreen ? 44 : 0

    if (width <= 540) {
        return {
            density: "compact" as Density,
            minCardWidth: Math.max(128, 184 - fullscreenBonus),
            mainPadding: "p-1.5",
            gridGap: "gap-1.5",
        }
    }

    if (width <= 960) {
        return {
            density: "compact" as Density,
            minCardWidth: Math.max(148, 208 - fullscreenBonus),
            mainPadding: isFullscreen ? "p-2" : "p-3",
            gridGap: isFullscreen ? "gap-2" : "gap-3",
        }
    }

    if (width <= 1280) {
        return {
            density: "compact" as Density,
            minCardWidth: Math.max(176, 228 - fullscreenBonus),
            mainPadding: isFullscreen ? "p-2.5" : "p-4",
            gridGap: isFullscreen ? "gap-2.5" : "gap-3",
        }
    }

    return {
        density: "normal" as Density,
        minCardWidth: Math.max(220, 280 - (isFullscreen ? 40 : 0)),
        mainPadding: isFullscreen ? "p-3" : "p-4 sm:p-6",
        gridGap: isFullscreen ? "gap-3" : "gap-4",
    }
}

export function KitchenDashboard({wsConnected}: { wsConnected: boolean }) {
    const [mounted, setMounted] = useState(false)
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
    const [viewportWidth, setViewportWidth] = useState(0)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [isLayoutFull, setLayoutFull] = useState(true)

    useLayoutEffect(() => {
        setMounted(true)
    }, [])

    const {
        orders,
        setOrders,
        priorityThresholdMinutes,
        setPriorityThreshold,
        selectedSector,
        setSelectedSector,
        undoStack,
        removeOrder,
        deleteOrder,
        addOrder,
        undo,
    } = useOrderStore()

    const checkSector = () => {
        const sector = storage.get("sector") ?? ""
        if (sector) setSelectedSector(sector)
    }

    const getIpServer = () => {
        storage.set("ipServer", window.location.hostname)
    }

    const checkPriority = () => {
        const priority = storage.get("priority") || 15
        setPriorityThreshold(priority)
    }

    useEffect(() => {
        getIpServer()
        checkSector()
        checkPriority()
    }, [])

    useEffect(() => {
        const updateViewportWidth = () => {
            setViewportWidth(window.innerWidth)
        }

        updateViewportWidth()
        window.addEventListener("resize", updateViewportWidth)

        return () => {
            window.removeEventListener("resize", updateViewportWidth)
        }
    }, [])

    useEffect(() => {
        const updateFullscreenState = () => {
            setIsFullscreen(document.fullscreenElement !== null)
            setViewportWidth(window.innerWidth)
        }

        updateFullscreenState()
        document.addEventListener("fullscreenchange", updateFullscreenState)

        return () => {
            document.removeEventListener("fullscreenchange", updateFullscreenState)
        }
    }, [])

    // Count pending orders per sector (orders not yet produced)
    const sectorCounts = useMemo(() => {
        const counts: Record<string, number> = {}
        for (const o of orders) {
            counts[o.sector] = (counts[o.sector] ?? 0) + 1
        }
        return counts
    }, [orders])

    const totalCount = Object.values(sectorCounts).reduce((a, b) => a + b, 0)

    const pendingCount = useMemo(() => orders.filter((o) => o.status === "pending").length, [orders])
    const inProductionCount = useMemo(() => orders.filter((o) => o.status === "in_production").length, [orders])
    const inProducedCount = useMemo(() => orders.filter((o) => o.status === "produced").length, [orders])

    const filteredOrders = useMemo(() => {
        let result = selectedSector === "Todos" ? orders : orders.filter((o) => o.sector === selectedSector)
        result = result.filter((o) => o.status !== "canceled")
        if (statusFilter === "pending") result = result.filter((o) => o.status === "pending")
        if (statusFilter === "produced") result = result.filter((o) => o.status === "produced")
        if (statusFilter === "in_production") result = result.filter((o) => o.status === "in_production")
        return result
    }, [orders, selectedSector, statusFilter])

    const responsiveConfig = useMemo(
        () => getResponsiveConfig(viewportWidth, isFullscreen),
        [viewportWidth, isFullscreen]
    )

    function handleUndo() {
        undo()
    }

    const handleFullScreen = async () => {
        await toggleFullscreen()
    }

    const handleLayoutFull = () => {
        storage.set("layoutFull", !isLayoutFull)
        setLayoutFull(!isLayoutFull)
    }

    async function toggleFullscreen(element?: HTMLElement) {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen()
            } else {
                const el = element ?? document.documentElement
                await el.requestFullscreen()
            }
        } catch (error) {

        }
    }

    function checkLayout() {
        const layout = storage.get("layoutFull") ?? true
        setLayoutFull(layout)
    }

    useEffect(() => {
        checkLayout()
    }, []);


    // Avoid hydration mismatch by showing a loading state until mounted
    if (!mounted) {
        return (
            <div className="flex h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-3">
                    <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10">
                        <UtensilsCrossed className="size-6 text-primary animate-pulse"/>
                    </div>
                    <p className="text-sm text-muted-foreground">Carregando...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex h-screen flex-col bg-background font-sans">
            {/* Header */}
            {isLayoutFull && <header className={cn(
                "flex items-center gap-3 border-b border-border bg-card",
                responsiveConfig.density === "compact" ? "px-3 py-2.5" : "px-4 py-3 sm:px-6"
            )}>
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <UtensilsCrossed className="size-5 text-primary" aria-hidden/>
                    </div>
                    <div className="min-w-0">
                        <h1 className={cn(
                            "font-bold leading-none text-foreground tracking-tight truncate",
                            responsiveConfig.density === "compact" ? "text-sm" : "text-base"
                        )}>
                            Gestão de Pedidos
                        </h1>
                        <p className={cn(
                            "mt-0.5 text-muted-foreground hidden sm:block",
                            responsiveConfig.density === "compact" ? "text-[11px]" : "text-xs"
                        )}>
                            Monitor de cozinha em tempo real
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <ConnectionBadge connected={wsConnected}/>
                    <SettingsPanel
                        wsConnected={wsConnected}
                        footer={false}/>
                </div>
            </header>}

            {/* Toolbar */}
            {isLayoutFull && <div className={cn(
                "flex flex-wrap items-center justify-between border-b border-border bg-card/50",
                responsiveConfig.density === "compact" ? "gap-2 px-3 py-2" : "gap-3 px-4 py-3 sm:px-6"
            )}>
                {/* Quick status filters */}
                <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                        onClick={() => setStatusFilter("all")}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors border"
                                : "rounded-md px-3 py-1.5 text-xs font-medium transition-colors border",
                            statusFilter === "all"
                                ? "bg-secondary border-border text-foreground"
                                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                        )}
                    >
                        Todos
                        <span className="ml-1.5 text-[10px] font-bold tabular-nums">{totalCount}</span>
                    </button>
                    <button
                        onClick={() => setStatusFilter("pending")}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors border"
                                : "rounded-md px-3 py-1.5 text-xs font-medium transition-colors border",
                            statusFilter === "pending"
                                ? "bg-[var(--status-pending)]/20 border-[var(--status-pending)]/40 text-[var(--status-pending)]"
                                : "border-transparent text-muted-foreground hover:text-[var(--status-pending)] hover:border-[var(--status-pending)]/30"
                        )}
                    >
                        Pendentes
                        {pendingCount > 0 && (
                            <span className="ml-1.5 text-[10px] font-bold tabular-nums">{pendingCount}</span>
                        )}
                    </button>
                    <button
                        onClick={() => setStatusFilter("in_production")}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors border"
                                : "rounded-md px-3 py-1.5 text-xs font-medium transition-colors border",
                            statusFilter === "in_production"
                                ? "bg-blue-500/20 border-blue-500/40 text-blue-300"
                                : "border-transparent text-muted-foreground hover:text-blue-300 hover:border-blue-500/30"
                        )}
                    >
                        Em Produção
                        {inProductionCount > 0 && (
                            <span className="ml-1.5 text-[10px] font-bold tabular-nums">{inProductionCount}</span>
                        )}
                    </button>
                    {/*<button
                        onClick={() => setStatusFilter("produced")}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors border"
                                : "rounded-md px-3 py-1.5 text-xs font-medium transition-colors border",
                            statusFilter === "produced"
                                ? "bg-green-500/20 border-green-500/40 text-green-300"
                                : "border-transparent text-muted-foreground hover:text-green-300 hover:border-green-500/30"
                        )}
                    >
                        Produzidas
                        {inProducedCount > 0 && (
                            <span className="ml-1.5 text-[10px] font-bold tabular-nums">{inProducedCount}</span>
                        )}
                    </button>*/}
                    <span className="hidden sm:inline text-border">|</span>
                    <span className="hidden sm:inline text-xs text-muted-foreground">
                        Setor: <span className="font-semibold text-foreground">{selectedSector}</span>
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Undo button */}
                    <button
                        onClick={handleUndo}
                        disabled={undoStack.length === 0}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                : "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                            undoStack.length > 0
                                ? "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                                : "border-border/50 bg-secondary/50 text-muted-foreground cursor-not-allowed"
                        )}
                        aria-label="Desfazer última ação"
                    >
                        <Undo2 className="size-6 sm:size-3.5" aria-hidden/>
                        <span className="hidden sm:inline">Desfazer</span>
                        {undoStack.length > 0 && (
                            <span
                                className="rounded-full bg-primary/20 text-primary px-1.5 py-0.5 text-[10px] font-bold leading-none">
                                {undoStack.length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={handleFullScreen}
                        className={cn(
                            "hidden sm:flex",
                            responsiveConfig.density === "compact"
                                ? "items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                : "items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                            "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                        )}
                        aria-label="Full screen"
                    >
                        <Fullscreen className="size-3.5" aria-hidden/>
                        <span>Full screen</span>
                    </button>
                </div>
            </div>}

            {/* Orders Grid */}
            <main className={cn("flex-1 overflow-y-auto", responsiveConfig.mainPadding)}>
                {filteredOrders.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                        <div className="flex size-16 items-center justify-center rounded-full bg-secondary">
                            <UtensilsCrossed className="size-8 text-muted-foreground" aria-hidden/>
                        </div>
                        <p className="text-base font-medium text-foreground">Nenhum pedido ativo</p>
                        <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
                            {selectedSector === "Todos"
                                ? "Aguardando novos pedidos. Eles aparecerão aqui automaticamente."
                                : `Nenhum pedido pendente no setor "${selectedSector}".`}
                        </p>
                    </div>
                ) : (
                    <div
                        className={cn(
                            "grid auto-rows-min items-start",
                            responsiveConfig.gridGap
                        )}
                        style={{
                            gridTemplateColumns: `repeat(auto-fill, minmax(${responsiveConfig.minCardWidth}px, 1fr))`,
                        }}
                    >
                        {filteredOrders.map((order, index) => (
                            <OrderCard
                                key={order.id}
                                order={order}
                                isLayoutFull={isLayoutFull}
                                thresholdMinutes={priorityThresholdMinutes}
                                onDelete={deleteOrder}
                                density={responsiveConfig.density}
                            />
                        ))}
                    </div>
                )}
            </main>

            {/* Status bar */}
            <footer className="flex items-center justify-between border-t border-border bg-card px-4 py-2 sm:px-6">
                <StatsBar/>
                <div className="flex sm:hidden flex-row items-center gap-4">
                    <span className="text-xs font-semibold text-foreground">
                        {selectedSector}
                    </span>
                </div>
                <span className="text-xs text-muted-foreground">
                    <span className="hidden sm:inline">
                        {"Limite urgência:"}{" "}
                    </span>
                    <span className="font-semibold text-primary">
                        {priorityThresholdMinutes} min
                    </span>
                </span>
                <div className="hidden sm:flex flex-row items-center gap-4">
                    {isLayoutFull
                        ? <button
                            onClick={handleLayoutFull}
                            className={cn(
                                responsiveConfig.density === "compact"
                                    ? "flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                    : "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                                "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                            )}>
                            <MonitorX className="size-4" aria-hidden/>
                        </button>
                        : <button
                            onClick={handleLayoutFull}
                            className={cn(
                                responsiveConfig.density === "compact"
                                    ? "flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                    : "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                                "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                            )}>
                            <Monitor className="size-4" aria-hidden/>
                        </button>
                    }
                    {!isLayoutFull && <SettingsPanel wsConnected={wsConnected} footer={true}/>}
                    {!isLayoutFull && <button
                        onClick={handleFullScreen}
                        className={cn(
                            responsiveConfig.density === "compact"
                                ? "flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                                : "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                            "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                        )}
                        aria-label="Full screen"
                    >
                        <Fullscreen className="size-3.5" aria-hidden/>
                    </button>}
                    <span className="text-xs text-muted-foreground">
                        {`Versão: ${process.env.NEXT_PUBLIC_VERSION}`}
                    </span>
                </div>
            </footer>
        </div>
    )
}

function StatsBar() {
    const {orders, priorityThresholdMinutes} = useOrderStore()

    const urgent = orders.filter(
        (o) =>
            o.status === "pending" &&
            (Date.now() - getTimestampFromReceivedDate(o.createdAt)) / 60_000 >= priorityThresholdMinutes
    ).length

    const inProduction = orders.filter((o) => o.status === "in_production").length

    return (
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <span>
        Total: <span className="font-semibold text-foreground">{orders.length}</span>
      </span>
            {inProduction > 0 && (
                <span className="text-blue-300 font-medium">
          {inProduction} em produção
        </span>
            )}
            {urgent > 0 && (
                <span className="text-[var(--urgent)] font-semibold">
          {urgent} urgente{urgent !== 1 ? "s" : ""}
        </span>
            )}
        </div>
    )
}
