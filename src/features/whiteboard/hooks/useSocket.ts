"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

export function useSocket() {
  const [socket] = useState<Socket | null>(() => {
    if (typeof window === "undefined") return null;
    return io(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", {
      path: "/socket.io",
      autoConnect: false, // 手動で接続を制御する
    });
  });
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;

    const handleConnect = () => {
      console.log("[socket] connected:", socket.id);
      setIsConnected(true);
    };
    const handleDisconnect = (reason: string) => {
      console.log("[socket] disconnected:", reason);
      setIsConnected(false);
    };
    const handleConnectError = (err: Error) => {
      console.error("[socket] connect_error:", err.message);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    // React Strict Mode で cleanup → remount されても再接続する
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.disconnect();
    };
  }, [socket]);

  return { socket, isConnected };
}
