/*
"use client";

import type { Order } from "./types";

/!**
 * ⚠️ This file is DEPRECATED
 *
 * All WebSocket communication now uses Socket.IO through OrdersProvider
 * All REST API calls are disabled - use WebSocket instead
 *
 * See: components/kitchen/orders-provider.tsx
 * See: ws-server.js
 *!/

// Deprecated HTTP functions - DO NOT USE
export async function httpFetchOrders(): Promise<Order[]> {
  throw new Error("REST API is disabled. Use WebSocket instead.");
}

export async function httpUpdateOrder(
  id: string,
  data: Partial<Order>
): Promise<Order> {
  throw new Error("REST API is disabled. Use WebSocket instead.");
}

export async function httpDeleteOrder(id: string): Promise<void> {
  throw new Error("REST API is disabled. Use WebSocket instead.");
}

export async function httpCreateOrder(
  data: Omit<Order, "id" | "createdAt">
): Promise<Order> {
  throw new Error("REST API is disabled. Use WebSocket instead.");
}
*/
