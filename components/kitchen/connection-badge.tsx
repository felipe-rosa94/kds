"use client";

import { Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConnectionBadgeProps {
  connected: boolean;
}

export function ConnectionBadge({ connected }: ConnectionBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        connected
          ? "border-[var(--status-produced)]/30 bg-[var(--status-produced)]/10 text-[var(--status-produced)]"
          : "border-border bg-secondary text-muted-foreground"
      )}
      role="status"
      aria-live="polite"
      aria-label={connected ? "WebSocket conectado" : "WebSocket desconectado"}
    >
      {connected ? (
        <Wifi className="size-3" aria-hidden />
      ) : (
        <WifiOff className="size-3" aria-hidden />
      )}
      {connected ? "WS Ativo" : "HTTP Fallback"}
    </span>
  );
}
