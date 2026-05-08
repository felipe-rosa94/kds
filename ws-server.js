const http = require("http")
const dotenv = require("dotenv")

dotenv.config()

const {WebSocketServer, WebSocket} = require("ws")

const PORT = process.env.WS_PORT || 5000

const server = http.createServer()
const wss = new WebSocketServer({server})

let nextClientId = 1

function send(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message))
    }
}

function broadcast(message) {
    const serializedMessage = JSON.stringify(message)

    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(serializedMessage)
        }
    })
}

function normalizeMessage(message) {
    switch (message.type) {
        case "ALL":
            return {type: "ALL", orders: message.orders}
        case "NEW":
            return {type: "ORDER_ADD", orders: message.orders}
        case "UPDATED":
            return {type: "ORDER_UPDATED", orders: message.orders}
        case "DELETED":
            return {type: "ORDER_DELETED", orders: message.orders}
        case "GET_ORDERS":
            return {type: "GET_ORDERS", printer: message.printer}
        case "ORDER_UPDATED":
            return {type: "ORDER_UPDATED", orders: message.orders}
        case "ORDER_STATUS":
            return {type: "ORDER_STATUS", orders: message.orders}
        case "UNDO":
            return {type: "UNDO", orders: message.orders}
        default:
            return message
    }
}

wss.on("connection", (ws, req) => {
    const params = new URLSearchParams(req.url.replace("/", ""))
    const client = params.get("client")

    if (client !== "cmVjZWl2ZQ" && client !== "a2Rz") {
        console.log("[WS] Unauthorized connection attempt")
        ws.close(1008, "Unauthorized")
        return
    }
    const ip = req.socket.remoteAddress
    console.log(`[WS] Client connected: ${ip}`)
    const clientId = nextClientId++

    ws.on("message", (rawMessage) => {
        try {
            const parsedMessage = JSON.parse(rawMessage.toString())
            const message = normalizeMessage(parsedMessage)

            if (!message) {
                console.warn("[WS] Ignoring unknown message:", parsedMessage)
                return
            }

            if (message.type === "PING") {
                send(ws, {type: "PONG"})
                return
            }

            broadcast(message)
        } catch (error) {
            console.error("[WS] Failed to process message:", error)
        }
    })

    ws.on("close", () => {
        console.log(`[WS] Client disconnected: ${clientId}`)
    })

    ws.on("error", (error) => {
        console.error(`[WS] Client error (${clientId}):`, error)
    })
})

server.listen(PORT, () => {
    console.log(`[WS] WebSocket server running on port ${PORT}`)
})
