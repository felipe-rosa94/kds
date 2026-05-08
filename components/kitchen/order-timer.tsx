"use client";

import {Timer } from "lucide-react";
import {useElapsedSeconds, formatElapsed} from "@/hooks/use-order-timer";
import {cn} from "@/lib/utils";

interface OrderTimerProps {
    createdAt: string;
    thresholdMinutes: number;
    density?: "normal" | "compact";
}

export function OrderTimer({createdAt, thresholdMinutes, density = "normal"}: OrderTimerProps) {
    const elapsed = useElapsedSeconds(createdAt);
    const isUrgent = elapsed >= thresholdMinutes * 60;
    const display = formatElapsed(elapsed);

    return <span className={cn(
        density === "compact"
            ? "inline-flex items-center gap-1 text-sm font-mono font-semibold tabular-nums"
            : "inline-flex items-center gap-1 text-base font-mono font-semibold tabular-nums",
        isUrgent
            ? "text-[var(--urgent)] animate-pulse"
            : "text-muted-foreground"
    )} aria-label={`Tempo decorrido: ${display}`}>
        <Timer className={cn("shrink-0", density === "compact" ? "size-3" : "size-3.5")} aria-hidden/>
        {display}
    </span>
}
