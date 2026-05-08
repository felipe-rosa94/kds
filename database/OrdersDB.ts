import Dexie, {Table} from "dexie"

export interface Order {
    id: string
    sector: string
    items: {
        id: string
        name: string
        quantity: number
        produced: boolean
    }[]
    createdAt: string
    status: string
}

class OrdersDB extends Dexie {
    orders!: Table<Order>

    constructor() {
        super("OrdersDB")
        this.version(1).stores({
            orders: "id, status, createdAt"
        })
    }
}

export const ordersDB = new OrdersDB()
