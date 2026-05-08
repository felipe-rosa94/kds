import { NextResponse } from "next/server";

// ❌ REST API for orders is DISABLED
// All order operations now use WebSocket (Socket.IO) instead
// See ws-server.js for the WebSocket server

export async function PATCH() {
  return NextResponse.json({ error: "Use WebSocket instead" }, { status: 503 });
}

export async function DELETE() {
  return NextResponse.json({ error: "Use WebSocket instead" }, { status: 503 });
}
