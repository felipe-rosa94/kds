"use client";

import {useEffect, useState} from "react";
import {CheckCircle2, Trash2, ChefHat, Play, EllipsisVertical} from "lucide-react";
import {cn} from "@/lib/utils";
import type {Order, OrderStatus} from "@/lib/types";
import {useOrderStore} from "@/lib/order-store";
import {OrderTimer} from "./order-timer";
import {useElapsedSeconds} from "@/hooks/use-order-timer";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {formatReceivedDate} from "@/lib/utils";

interface OrderCardProps {
    order: Order;
    thresholdMinutes: number;
    isLayoutFull: boolean;
    onDelete: (id: string) => void;
    density?: "normal" | "compact";
}

const STATUS_LABELS: Record<OrderStatus, string> = {
    pending: "Pendente",
    in_production: "Em Produção",
    produced: "Produzido",
};

const SECTOR_COLORS: Record<string, string> = {
    Cozinha: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    Bar: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    Grill: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    Sobremesas: "bg-pink-500/20 text-pink-300 border-pink-500/30",
};

export function OrderCard({
                              order,
                              isLayoutFull,
                              thresholdMinutes,
                              onDelete,
                              density = "normal"
                          }: OrderCardProps) {
    const {setStatus, toggleItem, updateOrder} = useOrderStore();
    const elapsed = useElapsedSeconds(order.createdAt);
    const isUrgent = elapsed >= thresholdMinutes * 60;
    const [isObservationDialogOpen, setIsObservationDialogOpen] = useState(false);
    const [observation, setObservation] = useState(order.observation ?? "");

    const sectorColor =
        SECTOR_COLORS[order.sector] ||
        "bg-slate-500/20 text-slate-300 border-slate-500/30";

    const allProduced = order.items.every((i) => i.produced);
    const isCompact = density === "compact";

    function handleAdvanceStatus() {
        if (order.status === "pending") {
            setStatus(order.id, "in_production");
        } else if (order.status === "in_production") {
            // eu alterei pra quando for
            setStatus(order.id, "produced");
        }
    }

    function handleDelete() {
        onDelete(order.id);
    }

    function handleOpenObservationDialog() {
        setObservation(order.observation ?? "");
        setIsObservationDialogOpen(true);
    }

    function handleSaveObservation() {
        updateOrder({
            ...order,
            observation: observation.trim(),
        });
        setIsObservationDialogOpen(false);
    }

    useEffect(() => {
        setObservation(order.observation ?? "");
    }, [order.observation]);

    const nextLabel =
        order.status === "pending"
            ? "Iniciar Produção"
            : order.status === "in_production"
                ? "Marcar como Produzido"
                : "Produzido";

    const statusBadgeStyle =
        order.status === "pending"
            ? "bg-[var(--status-pending)]/20 text-[var(--status-pending)] border-[var(--status-pending)]/30"
            : order.status === "in_production"
                ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                : "bg-[var(--status-produced)]/20 text-[var(--status-produced)] border-[var(--status-produced)]/30";

    const cardSubitems = (subitem: any, item: any, index: any) => {
        if (subitem.name === "SEPARADOR") {
            return <div key={index} className="opacity-60 w-full h-0.5 mt-2 mb-2 bg-[#212528]"/>
        } else {
            return <span key={index} className={cn(
                isCompact
                    ? "text-xs leading-snug ml-2"
                    : "text-sm leading-relaxed ml-4",
                subitem.id === 'OBS'
                    ? cn(
                        item.produced
                            ? "line-through"
                            : "",
                        isCompact
                            ? "text-sm"
                            : "text-base", "font-semibold text-yellow-500"
                    )
                    : item.produced
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
            )}>
                {(subitem.quantity < 2) ? '' : `${subitem.quantity}x `}{subitem.name}
            </span>
        }
    }

    return (
        <article
            className={cn(
                "relative flex flex-col rounded-lg border transition-all duration-300",
                isCompact ? "gap-2.5 p-3" : "gap-3 p-4",
                "bg-card border-border",
                order.status === "in_production" && !isUrgent && "border-blue-500/50 bg-blue-950/20",
                isUrgent && "border-[var(--urgent)]/60 bg-[var(--urgent-bg)] shadow-[0_0_0_1px_color-mix(in_oklch,var(--urgent)_20%,transparent)]"
            )}
            aria-label={`Pedido ${order.id}, setor ${order.sector}`}
        >
            {/* Header */}
            <div>
                <div className="flex items-start justify-between gap-2">
                    <span className={cn(isCompact ? "text-base" : "text-base")}>
                        {order.table !== "0" ? `Mesa ${order.table}` : order.type}
                    </span>
                    <div className="flex flex-row items-center gap-2">
                        {order.toGo && <span
                            className={cn(
                                isCompact
                                    ? "text-center px-3 text-sm font-semibold rounded-full border"
                                    : "text-center pl-4 pr-4 text-lg font-semibold rounded-full border",
                                sectorColor
                            )}>
                            Levar
                        </span>}
                        {isLayoutFull && <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    className={cn(
                                        "inline-flex items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                        isCompact ? "size-7" : "size-8"
                                    )}
                                    aria-label={`Abrir ações do pedido ${order.id}`}
                                >
                                    <EllipsisVertical className={cn("shrink-0", isCompact ? "size-4" : "size-5")}/>
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem onClick={handleOpenObservationDialog}>
                                    <ChefHat className="size-4"/>
                                    {order.observation ? "Editar observação" : "Adicionar observação"}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={handleDelete}
                                    variant="destructive"
                                >
                                    <Trash2 className="size-4"/>
                                    Excluir pedido
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>}
                    </div>
                </div>
                <div className="flex items-center justify-between mt-2 gap-2">
                    {order.customer && <span className={cn(isCompact && "text-sm")}>
                           {order.customer}
                    </span>}
                    {(!!order?.idShort && order?.idShort !== "0") &&
                        <span className={cn("font-semibold", isCompact && "text-sm")}>
                        #{order.idShort}
                    </span>}
                </div>
                <div className={cn(
                    'h-0.5 bg-[#212528]',
                    isLayoutFull ? 'mt-2 mb-2' : 'mt-1 mb-1'
                )}/>
                {order.observation && (
                    <div
                        className={cn(
                            "mb-2 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-100",
                            isCompact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"
                        )}>
                        <span className="font-semibold">Observação:</span> {order.observation}
                    </div>
                )}
                <div className="flex flex-row items-center justify-between">
                    <OrderTimer
                        createdAt={order.createdAt}
                        thresholdMinutes={thresholdMinutes}
                        density={density}
                    />
                    {/*{isUrgent && (
                        <span
                            className={cn(
                                "font-bold text-[var(--urgent)] uppercase tracking-wide animate-pulse",
                                isCompact ? "text-[11px]" : "text-xs"
                            )}>
                           Urgente
                        </span>
                    )}*/}
                    <span className={cn(
                        isCompact ? "text-[11px] font-medium px-1.5 py-0.5 rounded-full border" : "text-xs font-medium px-2 py-0.5 rounded-full border",
                        statusBadgeStyle
                    )}>
                        {STATUS_LABELS[order.status]}
                    </span>
                </div>
            </div>

            {/* Items */}
            <ul className={cn("flex flex-col", isCompact ? "gap-1" : "gap-1.5")} role="list"
                aria-label="Itens do pedido">
                {order.items.map((item, index) => {
                    if (item?.canceled) return <div key={index}/>
                    return <li key={item.id}>
                        <button
                            onClick={() => toggleItem(order.id, item.id)}
                            className={cn(
                                "w-full flex flex-col items-start rounded px-2 text-left transition-colors",
                                isCompact ? "gap-1.5 py-1" : "gap-2.5 py-1.5",
                                "hover:bg-secondary/60",
                                item.produced ? "opacity-50" : "opacity-100"
                            )}
                            aria-pressed={item.produced}
                            aria-label={`${item.name} — ${item.produced ? "produzido" : "pendente"}`}
                        >
                            <div
                                className={cn("flex flex-row items-center justify-center", isCompact ? "gap-2" : "gap-2.5")}>
                                {isLayoutFull && <CheckCircle2
                                    className={cn(
                                        isCompact ? "size-3.5 shrink-0 transition-colors" : "size-4 shrink-0 transition-colors",
                                        item.produced ? "text-[var(--status-produced)]" : "text-border"
                                    )}
                                />}
                                <span
                                    className={cn(
                                        "text-yellow-500",
                                        isCompact ? "text-base leading-snug font-semibold" : "text-base leading-relaxed font-semibold",
                                        item.produced
                                            ? "line-through"
                                            : ""
                                    )}>
                                {(item.quantity < 2) ? '' : `${item.quantity}x `}{item.name.toUpperCase()}
                                </span>
                            </div>
                            {item.subItems.map((s, index) => cardSubitems(s, item, index))}
                        </button>
                    </li>

                })}
            </ul>

            {/* Footer action */}
            {isLayoutFull && <div className="mt-1 flex items-center gap-2">
                <button
                    onClick={handleAdvanceStatus}
                    disabled={order.status === "produced"}
                    className={cn(
                        "flex flex-1 items-center justify-center rounded font-semibold",
                        isCompact ? "gap-1.5 py-1.5 text-xs" : "gap-2 py-2 text-sm",
                        "transition-colors duration-200",
                        order.status === "pending"
                            ? "bg-primary text-primary-foreground hover:bg-primary/90"
                            : order.status === "in_production"
                                ? allProduced
                                    ? "bg-[var(--status-produced)] text-[var(--background)] hover:bg-[var(--status-produced)]/90"
                                    : "bg-[var(--status-produced)]/70 text-[var(--background)] hover:bg-[var(--status-produced)]/80"
                                : "bg-secondary text-muted-foreground cursor-default"
                    )}
                    aria-label={nextLabel}
                >
                    {order.status === "pending" ? (
                        <Play className={cn(isCompact ? "size-3.5" : "size-4")}/>
                    ) : (
                        <ChefHat className={cn(isCompact ? "size-3.5" : "size-4")}/>
                    )}
                    {nextLabel}
                </button>
            </div>}

            {/* Progress bar */}
            {(isLayoutFull && order.items.length > 0) && (
                <div
                    className="h-0.5 rounded-full bg-border overflow-hidden"
                    role="progressbar"
                    aria-valuenow={order.items.filter((i) => i.produced).length}
                    aria-valuemax={order.items.length}
                >
                    <div
                        className="h-full bg-[var(--status-produced)] transition-all duration-500"
                        style={{
                            width: `${
                                (order.items.filter((i) => i.produced).length / order.items.length) *
                                100
                            }%`,
                        }}
                    />
                </div>
            )}
            {isLayoutFull && <div className="flex flex-row items-center justify-between mt-2">
                <span className={cn(isCompact ? "text-xs" : "text-sm")}>
                    {order.waiter}
                </span>
                <span className={cn(isCompact ? "text-xs" : "text-sm")}>
                    {formatReceivedDate(order.createdAt)}
                </span>
            </div>}

            <Dialog open={isObservationDialogOpen} onOpenChange={setIsObservationDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Observação do pedido</DialogTitle>
                        <DialogDescription>
                            Digite uma observação para este pedido. Ela ficará visível no card.
                        </DialogDescription>
                    </DialogHeader>

                    <Input
                        value={observation}
                        onChange={(event) => setObservation(event.target.value)}
                        placeholder="Ex.: sem cebola, caprichar no molho"
                        maxLength={120}
                    />

                    <DialogFooter>
                        <button
                            type="button"
                            onClick={() => setIsObservationDialogOpen(false)}
                            className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveObservation}
                            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                            Salvar observação
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </article>
    );
}
