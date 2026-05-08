export type OrderStatus = "pending" | "in_production" | "produced" | "canceled";

export interface OrderSubItem {
    id: string;
    name: string;
    quantity: number;
    observation: string;
}

export interface OrderItem {
    id: string;
    seq: number;
    name: string;
    quantity: number;
    produced: boolean;
    observation?: string;
    subItems: OrderSubItem[];
    canceled: boolean;
}

export interface Order {
    id: string;
    idShort: string;
    sector: string;
    items: OrderItem[];
    observation?: string;
    createdAt: string; // dd/MM/yyyy HH:mm:ss
    status: OrderStatus;
    table: string;
    toGo: boolean;
    customer: string;
    type: string;
    waiter: string;
}

export interface WsMessage {
    type:
        | "ALL"
        | "ORDER_ADD"
        | "ORDER_UPDATED"
        | "ORDER_DELETED"
        | "ORDER_LIST"
        | "ORDER_STATUS"
        | "UNDO"
        | "PING"
        | "PONG";
    orders?: Order | Order[] | { id: string };
}
