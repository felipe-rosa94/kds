"use client";

import { useEffect, useState } from "react";
import { KitchenDashboard } from "@/components/kitchen/kitchen-dashboard";
import { useOrderStore } from "@/lib/order-store";

export default function Page() {
  const [wsConnected, setWsConnected] = useState(false);

  const { connectWebSocket, disconnectWebSocket } = useOrderStore();

  useEffect(() => {

    connectWebSocket(setWsConnected);

    return () => {
      disconnectWebSocket();
    };
  }, [connectWebSocket, disconnectWebSocket]);

  return <KitchenDashboard wsConnected={wsConnected} />;
}
