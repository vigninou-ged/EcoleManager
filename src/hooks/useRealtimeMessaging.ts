/**
 * useRealtimeMessaging — WebSocket hook for real-time messaging.
 * 
 * Connects to ws://<api>/ws/messaging/?token=<jwt> when VITE_API_BASE_URL is set.
 * Falls back gracefully to polling (already handled by useMessages' refetchInterval).
 * 
 * Features:
 * - Auto-reconnect with exponential backoff
 * - Browser push notifications for new messages
 * - React Query cache invalidation on incoming messages
 * - Heartbeat ping/pong every 30s
 */
import { useEffect, useRef, useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const WS_BASE = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/^http/, "ws").replace(/\/api\/?$/, "")
  : null;

const MAX_RECONNECT_DELAY = 30000;
const HEARTBEAT_INTERVAL = 30000;

interface WebSocketMessage {
  type: string;
  message?: {
    id: string;
    conversation_id: string;
    sender_id: string;
    sender_name: string;
    sender_role: string;
    content: string;
    read: boolean;
    created_at: string;
  };
  conversation?: Record<string, unknown>;
  user_id?: number;
  conversation_id?: string;
}

export function useRealtimeMessaging(selectedConvId?: string) {
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout>>();
  const heartbeatInterval = useRef<ReturnType<typeof setInterval>>();
  const reconnectDelay = useRef(1000);
  const [isConnected, setIsConnected] = useState(false);

  // Request browser notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const showBrowserNotification = useCallback((senderName: string, content: string, convId: string) => {
    if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
      const notification = new Notification(`${senderName}`, {
        body: content.length > 100 ? content.slice(0, 100) + "…" : content,
        icon: "/favicon.ico",
        tag: `msg-${convId}`,
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    }
  }, []);

  const handleMessage = useCallback((event: MessageEvent) => {
    try {
      const data: WebSocketMessage = JSON.parse(event.data);

      switch (data.type) {
        case "new_message": {
          const msg = data.message;
          if (!msg) break;

          // Invalidate React Query caches
          queryClient.invalidateQueries({ queryKey: ["messages", msg.conversation_id] });
          queryClient.invalidateQueries({ queryKey: ["conversations"] });

          // Show in-app toast if message is from another conversation
          if (msg.conversation_id !== selectedConvId) {
            toast.info(`${msg.sender_name}: ${msg.content.slice(0, 60)}`, {
              description: "Nouveau message",
              action: {
                label: "Voir",
                onClick: () => {
                  // Navigate handled by parent
                  queryClient.invalidateQueries({ queryKey: ["messages", msg.conversation_id] });
                },
              },
            });
          }

          // Browser push notification
          showBrowserNotification(msg.sender_name, msg.content, msg.conversation_id);
          break;
        }

        case "conversation_updated":
          queryClient.invalidateQueries({ queryKey: ["conversations"] });
          break;

        case "read_confirmed":
          if (data.conversation_id) {
            queryClient.invalidateQueries({ queryKey: ["conversations"] });
          }
          break;

        case "pong":
          // Heartbeat acknowledged
          break;

        case "connected":
          console.log("[WS] Connected, user_id:", data.user_id);
          break;
      }
    } catch {
      console.warn("[WS] Failed to parse message");
    }
  }, [queryClient, selectedConvId, showBrowserNotification]);

  const connect = useCallback(() => {
    if (!WS_BASE) return; // No API URL = mock mode, skip WS

    const token = localStorage.getItem("access_token");
    if (!token) return;

    const url = `${WS_BASE}/ws/messaging/?token=${token}`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        reconnectDelay.current = 1000;
        console.log("[WS] Connected");

        // Start heartbeat
        heartbeatInterval.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, HEARTBEAT_INTERVAL);
      };

      ws.onmessage = handleMessage;

      ws.onclose = (event) => {
        setIsConnected(false);
        clearInterval(heartbeatInterval.current);

        if (event.code !== 4001) {
          // Auto-reconnect with exponential backoff
          const delay = Math.min(reconnectDelay.current, MAX_RECONNECT_DELAY);
          console.log(`[WS] Disconnected, reconnecting in ${delay}ms...`);
          reconnectTimeout.current = setTimeout(() => {
            reconnectDelay.current *= 2;
            connect();
          }, delay);
        }
      };

      ws.onerror = () => {
        // Will trigger onclose
      };
    } catch {
      console.warn("[WS] Connection failed");
    }
  }, [handleMessage]);

  // Mark conversation as read via WebSocket
  const markReadViaWs = useCallback((conversationId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "mark_read", conversation_id: conversationId }));
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimeout.current);
      clearInterval(heartbeatInterval.current);
      if (wsRef.current) {
        wsRef.current.close(1000);
        wsRef.current = null;
      }
    };
  }, [connect]);

  return { isConnected, markReadViaWs };
}

/**
 * Mock version for development without backend.
 * Simulates WebSocket behavior for testing notifications.
 */
export function useRealtimeMessagingMock() {
  const [isConnected] = useState(false);
  const markReadViaWs = useCallback((_conversationId: string) => {
    // No-op in mock mode
  }, []);
  return { isConnected, markReadViaWs };
}
