import {clsx, type ClassValue} from "clsx"
import {twMerge} from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function parseReceivedDate(dateStr: string): Date {
    const [datePart, timePart = "00:00:00"] = dateStr.trim().split(" ")
    const [day, month, year] = datePart.split("/").map(Number)
    const [hour = 0, minute = 0, second = 0] = timePart.split(":").map(Number)

    return new Date(year, month - 1, day, hour, minute, second)
}

export function getTimestampFromReceivedDate(dateStr: string): number {
    return parseReceivedDate(dateStr).getTime()
}

export function formatReceivedDate(dateStr: string, locale = "pt-BR"): string {
    return parseReceivedDate(dateStr).toLocaleTimeString(locale, {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    }).replace(",", "")
}
