"use client";

import {useState, useEffect} from "react";
import {getTimestampFromReceivedDate} from "@/lib/utils";

export function useElapsedSeconds(createdAt: string): number {
    const getElapsed = () => {
        const created = getTimestampFromReceivedDate(createdAt);
        const now = Date.now();

        const diff = Math.floor((now - created) / 1000);

        // 🔥 nunca deixa negativo
        return Math.max(0, diff);
    };

    const [elapsed, setElapsed] = useState(getElapsed);

    useEffect(() => {
        const id = setInterval(() => {
            setElapsed(getElapsed());
        }, 1000);

        return () => clearInterval(id);
    }, [createdAt]);

    return elapsed;
}

export function formatElapsed(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
