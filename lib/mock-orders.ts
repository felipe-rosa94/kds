import type {Order} from "./types";

let counter = 100;

function minutesAgo(n: number): string {
    return new Date(Date.now() - n * 60_000).toISOString();
}

const SECTORS = ["Cozinha", "Bar", "Grill", "Sobremesas"];

export const ALL_SECTORS = ["Todos", ...SECTORS];
