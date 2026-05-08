"use client"

import {create} from "zustand"
import {playNewOrderSound} from "./sound"
import type {Order, OrderStatus, WsMessage} from "./types"
import {storage} from "@/hooks/use-storage"
import {getTimestampFromReceivedDate} from "@/lib/utils"

interface UndoAction {
    type: "status_change"
    order: Order // Store full order for complete restoration
    timestamp: number
}

type Sectors = string

interface OrderStore {
    orders: Order[]
    priorityThresholdMinutes: number
    selectedSector: string
    sectors: Sectors[]
    undoStack: UndoAction[]
    socket: WebSocket | null
    reconnectTimeoutId: number | null
    shouldReconnect: boolean
    setOrders: (orders: Order[]) => void
    addOrder: (order: Order) => void
    updateOrder: (order: Order) => void
    updateStatus: (id: string, status: OrderStatus) => void
    removeOrder: (id: string) => void
    deleteOrder: (id: string) => void
    setStatus: (id: string, status: OrderStatus) => void
    toggleItem: (orderId: string, itemId: string) => void
    setPriorityThreshold: (minutes: number) => void
    setSectors: (sectors: Sectors[]) => void
    setSelectedSector: (sector: string) => void
    undo: () => void
    clearUndoStack: () => void
    connectWebSocket: (onConnectionChange: (connected: boolean) => void) => void
    disconnectWebSocket: () => void
}

const MAX_UNDO_STACK = 20
const MAX_RECONNECT_ATTEMPTS = 5
let socket: WebSocket | null = null

function toWebSocketUrl(url: string): string {
    if (url.startsWith("http://")) {
        return `ws://${url.slice("http://".length)}`
    }

    if (url.startsWith("https://")) {
        return `wss://${url.slice("https://".length)}`
    }

    return url
}

function sortByCreatedAt(orders: Order[]): Order[] {
    return [...orders].sort(
        (a, b) => getTimestampFromReceivedDate(a.createdAt) - getTimestampFromReceivedDate(b.createdAt)
    )
}

function sendMessage(data: any) {
    if (socket !== null && socket.readyState === WebSocket.OPEN) {
        socket.send(data)
    }
}

function removeOrderLocally(orders: Order[], id: string): Order[] {
    return orders.filter((o) => o.id !== id)
}

function removeOrdersLocally(orders: Order[], remover: Order[]): Order[] {
    const idsToRemove = new Set(remover.map(r => r.id))
    return orders.filter(o => !idsToRemove.has(o.id))
}

function upsertOrderLocally(orders: Order[], order: Order): Order[] {
    if (order.status === "produced") {
        return removeOrderLocally(orders, String(order.id))
    }

    const existingOrder = orders.find((o) => o.id === String(order.id))

    if (!existingOrder) {
        return sortByCreatedAt([...orders, order])
    }

    return sortByCreatedAt(
        orders.map((o) => (o.id === String(order.id) ? order : o))
    )
}

export const useOrderStore = create<OrderStore>((set, get) => ({
    orders: [],
    priorityThresholdMinutes: 15,
    selectedSector: "Todos",
    sectors: [],
    undoStack: [],
    socket: null,
    reconnectTimeoutId: null,
    shouldReconnect: false,

    setOrders: (orders) => {
        set({
            orders: sortByCreatedAt(orders),
        })
    },

    addOrder: (order) => {
        set((state) => ({
            orders: sortByCreatedAt([...state.orders, order]),
        }))
    },

    updateOrder: (order) => {
        sendMessage(JSON.stringify({
            type: "ORDER_UPDATED",
            orders: [order],
        }))
        set((state) => ({
            orders: upsertOrderLocally(state.orders, order),
        }))
    },

    updateStatus: (id, status) => {
        set((state) => {
            if (status === "produced") {
                return {
                    orders: removeOrderLocally(state.orders, String(id)),
                }
            }

            return {
                orders: sortByCreatedAt(
                    state.orders.map((o) => (o.id === String(id) ? {...o, status: status} : o))
                ),
            }
        })
    },

    removeOrder: (id) => {
        set((state) => ({
            orders: removeOrderLocally(state.orders, id),
        }))
    },

    deleteOrder: (id) => {
        sendMessage(JSON.stringify({
            type: "ORDER_DELETED",
            orders: [{id}],
        }))
    },

    setStatus: (id, status) => {
        set((state) => {
            const order = state.orders.find((o) => o.id === id)
            if (!order) return state
            const updatedOrder = {...order, status}

            sendMessage(JSON.stringify({
                type: "ORDER_UPDATED",
                orders: [updatedOrder],

            }))

            // Save undo action with full order copy
            const undoAction: UndoAction = {
                type: "status_change",
                order: JSON.parse(JSON.stringify(order)),
                timestamp: Date.now(),
            }

            const newUndoStack = [...state.undoStack, undoAction].slice(-MAX_UNDO_STACK)

            // Update order status, filter out "produced" orders from the visible list
            const updatedOrders = state.orders
                .map((o) => (o.id === id ? updatedOrder : o))
                .filter((o) => o.status !== "produced")

            return {
                orders: updatedOrders,
                undoStack: newUndoStack,
            }
        })
    },

    toggleItem: (orderId, itemId) =>
        set((state) => {
            const order = state.orders.find((o) => o.id === orderId)
            if (!order) return state

            // Save undo snapshot before toggling
            const undoAction: UndoAction = {
                type: "status_change",
                order: JSON.parse(JSON.stringify(order)),
                timestamp: Date.now(),
            }
            const newUndoStack = [...state.undoStack, undoAction].slice(-MAX_UNDO_STACK)

            const updatedItems = order.items.map((item) =>
                item.id === itemId ? {...item, produced: !item.produced} : item
            )
            const allProduced = updatedItems.every((i) => i.produced)
            const anyProduced = updatedItems.some((i) => i.produced)

            // Auto-advance status:
            // pending + any item checked → in_production
            // in_production + all items checked → produced (remove from list)
            let newStatus = order.status
            if (order.status === "pending" && anyProduced) {
                newStatus = "in_production"
            } else if (order.status === "in_production" && allProduced) {
                newStatus = "produced"
            } else if (order.status === "in_production" && !anyProduced) {
                newStatus = "pending"
            }

            const updatedOrder = {...order, items: updatedItems, status: newStatus}

            sendMessage(JSON.stringify({
                type: "ORDER_UPDATED",
                orders: [updatedOrder],
            }))

            const updatedOrders = state.orders
                .map((o) =>
                    o.id === orderId ? updatedOrder : o
                )
                .filter((o) => o.status !== "produced")

            sendMessage(JSON.stringify({
                type: "UNDO",
                orders: newUndoStack,
            }))

            return {orders: updatedOrders, undoStack: newUndoStack}
        }),

    setPriorityThreshold: (minutes) => set({priorityThresholdMinutes: minutes}),

    setSectors: (sectors: Sectors[]) => {
        set({sectors: sectors})
    },

    setSelectedSector: (sector) => {
        set({selectedSector: sector})
    },

    undo: () =>
        set((state) => {
            if (state.undoStack.length === 0) return state

            const lastAction = state.undoStack[state.undoStack.length - 1]
            const newUndoStack = state.undoStack.slice(0, -1)

            if (lastAction.type === "status_change") {
                const restoredOrder = lastAction.order
                // Check if order still exists
                const existingOrder = state.orders.find((o) => o.id === restoredOrder.id)

                if (existingOrder) {
                    // Order exists, restore its previous state

                    let orders = state.orders.map((o) =>
                        o.id === restoredOrder.id ? restoredOrder : o
                    )

                    /*sendMessage(JSON.stringify({
                        type: "ORDER_LIST",
                        orders: [orders],
                    }))*/

                    sendMessage(JSON.stringify({
                        type: "ORDER_UPDATED",
                        orders: [restoredOrder],
                    }))

                    sendMessage(JSON.stringify({
                        type: "UNDO",
                        orders: newUndoStack,
                    }))

                    return {
                        orders: orders,
                        undoStack: newUndoStack,
                    }
                } else {
                    // Order was removed (marked as produced), restore it to the list

                    sendMessage(JSON.stringify({
                        type: "ORDER_UPDATED",
                        orders: [restoredOrder],
                    }))

                    sendMessage(JSON.stringify({
                        type: "UNDO",
                        orders: newUndoStack,
                    }))

                    return {
                        orders: sortByCreatedAt([...state.orders, restoredOrder]),
                        undoStack: newUndoStack,
                    }
                }
            }

            sendMessage(JSON.stringify({
                type: "UNDO",
                orders: newUndoStack,
            }))

            return {undoStack: newUndoStack}
        }),

    clearUndoStack: () => set({undoStack: []}),

    connectWebSocket: (onConnectionChange) => {
        const currentSocket = get().socket
        if (
            currentSocket &&
            (currentSocket.readyState === WebSocket.OPEN ||
                currentSocket.readyState === WebSocket.CONNECTING)
        ) {
            return
        }

        const ipServer = storage.get("ipServer") || "localhost"

        const wsUrl = toWebSocketUrl(
            `ws://${ipServer}:3005?client=a2Rz`
        )

        set({shouldReconnect: true})

        const connect = (attempt = 0) => {
            socket = new WebSocket(wsUrl)

            set({socket})

            socket.addEventListener("open", () => {
                onConnectionChange(true)
                console.log("[WS] Connected to WebSocket server")
                const printer = storage.get("sector") ?? ""
                sendMessage(JSON.stringify({
                    type: "GET_ORDERS",
                    printer: printer
                }))
            })

            socket.addEventListener("message", (event) => {
                if (typeof event.data !== "string") {
                    return
                }

                try {
                    const message = JSON.parse(event.data) as WsMessage
                    switch (message.type) {
                        case "ALL":
                            if (message.orders && Array.isArray(message.orders)) {
                                const orders: Order[] = message.orders.filter(o => o.status !== "produced")
                                const sectors: Sectors[] = []

                                orders.forEach(o => {
                                    if (!sectors.includes(o.sector))
                                        sectors.push(o.sector)
                                })

                                if (!sectors.includes("Todos"))
                                    sectors.unshift("Todos")
                                get().setOrders(orders)
                                get().setSectors(sectors)
                                playNewOrderSound()
                            }
                            break
                        case "ORDER_ADD":
                            if (message.orders && Array.isArray(message.orders)) {
                                const orders = message.orders
                                console.log(orders)
                                const sectors: Sectors[] = []
                                orders.forEach(o => {
                                    const exist = get().orders.findIndex(order => order.id === o.id)

                                    if (exist === -1) {
                                        get().addOrder(o)
                                    }

                                    if (!sectors.includes(o.sector))
                                        sectors.push(o.sector)
                                })
                                if (!sectors.includes("Todos"))
                                    sectors.unshift("Todos")
                                get().setSectors(sectors)
                                playNewOrderSound()
                            }
                            break
                        case "ORDER_UPDATED":
                            if (message.orders && Array.isArray(message.orders)) {
                                const orders = message.orders
                                const sectors: Sectors[] = []
                                set((state) => ({
                                    orders: orders.reduce(
                                        (currentOrders, order) => upsertOrderLocally(currentOrders, order),
                                        state.orders
                                    ),
                                }))
                                orders.forEach(o => {
                                    if (!sectors.includes(o.sector))
                                        sectors.push(o.sector)
                                })
                                if (!sectors.includes("Todos"))
                                    sectors.unshift("Todos")
                                get().setSectors(sectors)
                                playNewOrderSound()
                            } else if (
                                message.orders &&
                                !Array.isArray(message.orders) &&
                                "id" in message.orders &&
                                "status" in message.orders
                            ) {
                                get().updateStatus(message.orders.id, message.orders.status as OrderStatus)
                            } else if (
                                message.orders &&
                                !Array.isArray(message.orders) &&
                                "undoStack" in message.orders &&
                                Array.isArray(message.orders.undoStack)
                            ) {
                                set({undoStack: message.orders.undoStack as UndoAction[]})
                            }
                            break
                        case "ORDER_DELETED":
                            if (message.orders && Array.isArray(message.orders)) {
                                set((state) => ({
                                    //@ts-ignore
                                    orders: removeOrdersLocally(state.orders, message.orders),
                                }))
                            }
                            break
                        case "ORDER_STATUS":
                            //@ts-ignore
                            get().updateStatus(message?.orders?.id, message?.orders?.status)
                            break
                        case "UNDO":
                            //@ts-ignore
                            set({undoStack: message?.orders})
                            break
                    }
                } catch (error) {
                    console.error("[WS] Failed to parse message:", error)
                }
            })

            socket.addEventListener("close", () => {
                onConnectionChange(false)
                console.log("[WS] Disconnected from WebSocket server")

                const {shouldReconnect, socket: activeSocket} = get()
                if (activeSocket === socket) {
                    set({socket: null})
                }

                if (!shouldReconnect || attempt >= MAX_RECONNECT_ATTEMPTS) {
                    return
                }

                const delay = Math.min(1000 * 2 ** attempt, 5000)
                const reconnectTimeoutId = window.setTimeout(() => {
                    set({reconnectTimeoutId: null})
                    connect(attempt + 1)
                }, delay)

                set({reconnectTimeoutId})
            })

            socket.addEventListener("error", (error) => {
                console.error("[WS] WebSocket error:", error)
            })
        }

        connect()
    },

    disconnectWebSocket: () => {
        const {socket, reconnectTimeoutId} = get()

        if (reconnectTimeoutId !== null) {
            window.clearTimeout(reconnectTimeoutId)
        }

        set({
            shouldReconnect: false,
            reconnectTimeoutId: null,
            socket: null,
        })

        if (socket) {
            socket.close()
        }
    },
}))
