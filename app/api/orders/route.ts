import {NextResponse} from "next/server";

// ❌ REST API for orders is DISABLED
// All order operations now use WebSocket (Socket.IO) instead
// See ws-server.js for the WebSocket server

export async function GET() {
    return NextResponse.json({ error: "Use WebSocket instead" }, { status: 503 });
}

export async function POST() {
    return NextResponse.json({ error: "Use WebSocket instead" }, { status: 503 });
}
