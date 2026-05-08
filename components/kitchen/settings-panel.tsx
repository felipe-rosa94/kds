"use client"

import {useEffect, useState} from "react"
import {Settings, X, Wifi, WifiOff, Check, Plus, Minus} from "lucide-react"
import {useOrderStore} from "@/lib/order-store"
import {cn} from "@/lib/utils"
import {getVolume, setVolume, subscribeToVolume} from "@/lib/sound"
import {storage} from "@/hooks/use-storage"

interface SettingsPanelProps {
    wsConnected: boolean,
    footer: boolean,
}

export function SettingsPanel({wsConnected, footer = false}: SettingsPanelProps) {
    const [open, setOpen] = useState(false)
    const {
        priorityThresholdMinutes,
        setPriorityThreshold,
        selectedSector,
        sectors,
        setSectors,
        setSelectedSector,
    } = useOrderStore()

    const [draftThreshold, setDraftThreshold] = useState(priorityThresholdMinutes)
    const [soundVolume, setSoundVolume] = useState(0)
    const [draftSector, setDraftSector] = useState(selectedSector)

    useEffect(() => {
        setSoundVolume(Math.round(getVolume() * 100))

        return subscribeToVolume((volume) => {
            setSoundVolume(Math.round(volume * 100))
        })
    }, [])

    function handleOpen() {
        setDraftThreshold(priorityThresholdMinutes)
        setDraftSector(selectedSector)

        if (!sectors.length && selectedSector) {
            setSectors([selectedSector])
        }

        setSoundVolume(Math.round(getVolume() * 100))
        setOpen(true)
    }

    function handleSave() {
        const val = Math.max(1, Math.min(120, draftThreshold))
        setPriorityThreshold(val)
        setSelectedSector(draftSector)
        storage.set("priority", val)

        if (draftSector === "Todos")
            storage.remove("sector")
        else
            storage.set("sector", draftSector)

        storage.set("soundVolume", String(soundVolume / 100))
        setVolume(soundVolume / 100)

        setOpen(false)
    }

    function handleChangeVolume(value: string) {
        const v = Number(value)
        setSoundVolume(v)
        setVolume(v / 100)
        storage.set("soundVolume", String(v / 100))
    }

    function handleClickTime(increase: boolean = true) {
        setDraftThreshold((current) => {
            if (increase) {
                return Math.min(current + 1, 60);
            }

            return Math.max(current - 1, 1);
        });
    }

    function handleClickVolume(increase: boolean = true) {
        setSoundVolume((current) => {
            if (increase) {
                return Math.min(current + 1, 100);
            }

            return Math.max(current - 1, 1);
        });
    }

    /*useEffect(() => {
        const sectors = storage.get("sectors") || ["Todos"]
        setSectors(sectors)
    }, []);*/

    return (
        <>
            {/* Trigger */}
            <button
                onClick={handleOpen}
                className={cn(
                    "flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground hover:bg-accent transition-colors",
                    footer
                        ? "flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                        : ""
                )}
                aria-label="Abrir configurações"
            >
                <Settings className="size-5 sm:size-4" aria-hidden/>
                {!footer && <span className="hidden sm:inline">Configurações</span>}
            </button>

            {/* Overlay */}
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Configurações do sistema"
                    onClick={(e) => e.target === e.currentTarget && setOpen(false)}
                >
                    <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-2xl">
                        <div className="mb-6 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-foreground">Configurações</h2>
                            <button
                                onClick={() => setOpen(false)}
                                className="rounded p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                                aria-label="Fechar configurações"
                            >
                                <X className="size-4"/>
                            </button>
                        </div>

                        {/* WS Status */}
                        <div className="mb-5 flex items-center gap-3 rounded-lg border border-border bg-secondary p-3">
                            {wsConnected ? (
                                <Wifi className="size-4 text-[var(--status-produced)]"/>
                            ) : (
                                <WifiOff className="size-4 text-muted-foreground"/>
                            )}
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-foreground">WebSocket</span>
                                <span
                                    className={cn(
                                        "text-xs",
                                        wsConnected
                                            ? "text-[var(--status-produced)]"
                                            : "text-muted-foreground"
                                    )}>
                                    {wsConnected ? "Conectado" : "Desconectado — usando HTTP"}
                            </span>
                            </div>
                        </div>

                        {/* Sector Selection */}
                        <div className="mb-5 flex flex-col gap-2">
                            <label className="text-sm font-medium text-foreground">
                                Setor de Visualização
                            </label>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Selecione qual setor deseja monitorar.
                            </p>
                            <div className="grid grid-cols-2 gap-2 mt-1">
                                {sectors.map((sector) => (
                                    <button
                                        key={sector}
                                        onClick={() => setDraftSector(sector)}
                                        className={cn(
                                            "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                                            draftSector === sector
                                                ? "border-primary bg-primary/10 text-primary"
                                                : "border-border bg-secondary text-secondary-foreground hover:bg-accent"
                                        )}
                                    >
                                        {sector}
                                        {draftSector === sector && <Check className="size-3.5"/>}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Threshold */}
                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="threshold"
                                className="text-sm font-medium text-foreground"
                            >
                                Tempo de prioridade (minutos)
                            </label>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                                Pedidos acima deste tempo serão destacados como urgentes.
                            </p>
                            <div className="flex items-center gap-3 mt-1">

                                <Minus onClick={() => handleClickTime(false)} className="text-[var(--primary)]"/>

                                <input
                                    id="threshold"
                                    type="range"
                                    min={1}
                                    max={60}
                                    value={draftThreshold}
                                    onChange={(e) => {
                                        setDraftThreshold(Number(e.target.value))
                                    }}
                                    className="flex-1 accent-[var(--primary)]"
                                    aria-valuemin={1}
                                    aria-valuemax={60}
                                    aria-valuenow={draftThreshold}
                                />

                                <Plus onClick={() => handleClickTime(true)} className="text-[var(--primary)]"/>

                                <span className="w-12 text-right font-mono text-sm font-bold text-primary">
                                    {draftThreshold} min
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label
                                htmlFor="threshold"
                                className="text-sm font-medium text-foreground"
                            >
                                Volume Som
                            </label>

                            <div className="flex items-center gap-3 mt-1">
                                <Minus onClick={() => handleClickVolume(false)} className="text-[var(--primary)]"/>
                                <input
                                    id="threshold"
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={soundVolume}
                                    onChange={(e) => {
                                        handleChangeVolume(e.target.value)
                                    }}
                                    className="flex-1 accent-[var(--primary)]"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={soundVolume}
                                />
                                <Plus onClick={() => handleClickVolume(true)} className="text-[var(--primary)]"/>
                                <span className="w-12 text-right font-mono text-sm font-bold text-primary">
                                    {soundVolume}%
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                onClick={() => setOpen(false)}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleSave}
                                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                                Salvar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
