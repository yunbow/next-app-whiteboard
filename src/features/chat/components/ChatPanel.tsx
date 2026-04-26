"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { createChatMessage, getChatMessages } from "../server/chat-actions";
import { Socket } from "socket.io-client";

const PALETTE = [
  "bg-blue-500", "bg-emerald-500", "bg-violet-500",
  "bg-orange-500", "bg-pink-500", "bg-teal-500",
  "bg-rose-500", "bg-indigo-500",
];
function avatarColor(userId: string) {
  let h = 0;
  for (let i = 0; i < userId.length; i++) h = userId.charCodeAt(i) + ((h << 5) - h);
  return PALETTE[Math.abs(h) % PALETTE.length];
}

interface ChatPanelProps {
  boardId: string;
  userId: string;
  userName: string;
  socket: Socket | null;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  content: string;
  createdAt: Date;
  userId: string;
  user: {
    name: string | null;
    email: string;
  };
}

export function ChatPanel({ boardId, userId, userName, socket, onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // メッセージ一覧を取得
  useEffect(() => {
    const loadMessages = async () => {
      const result = await getChatMessages(boardId);
      if (result.success && result.data) {
        setMessages(result.data);
      }
    };

    loadMessages();
  }, [boardId]);

  // Socket.IOでリアルタイムメッセージを受信
  useEffect(() => {
    if (!socket) return;

    socket.on("chat-message", (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      socket.off("chat-message");
    };
  }, [socket]);

  // 自動スクロール
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim()) return;

    setIsSending(true);
    try {
      const result = await createChatMessage({
        boardId,
        content: newMessage.trim(),
      });

      if (result.success) {
        // Socket.IOで他のユーザーに送信
        if (socket) {
          socket.emit("chat-message", { boardId, message: result.data });
        }

        // ローカルに追加
        setMessages((prev) => [...prev, result.data]);
        setNewMessage("");
      } else {
        const msg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(msg || "メッセージの送信に失敗しました");
      }
    } catch (error) {
      toast.error("メッセージの送信に失敗しました");
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString("ja-JP", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed right-4 bottom-4 w-80 h-96 bg-white border rounded-lg shadow-lg flex flex-col z-50">
      {/* ヘッダー */}
      <div className="flex items-center justify-between p-3 border-b">
        <h3 className="font-semibold">チャット</h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded"
          aria-label="閉じる"
        >
          <X size={18} />
        </button>
      </div>

      {/* メッセージ一覧 */}
      <ScrollArea className="flex-1 p-3" ref={scrollRef}>
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-8">
              まだメッセージがありません
            </div>
          ) : (
            messages.map((message) => {
              const isOwnMessage = message.userId === userId;
              const displayName = message.user.name || "名前未設定";
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${isOwnMessage ? "items-end" : "items-start"}`}
                >
                  {/* アバター + 名前 (クリックでプロフィールへ) */}
                  <Link
                    href={`/users/${message.userId}`}
                    className={`flex items-center gap-1.5 mb-1 group ${isOwnMessage ? "flex-row-reverse" : "flex-row"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 ${avatarColor(message.userId)}`}
                    >
                      {displayName[0]?.toUpperCase() ?? "?"}
                    </div>
                    <span className="text-xs text-muted-foreground group-hover:text-foreground group-hover:underline transition-colors">
                      {displayName} • {formatTime(message.createdAt)}
                    </span>
                  </Link>
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-lg ${
                      isOwnMessage
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* 入力フォーム */}
      <form onSubmit={handleSendMessage} className="p-3 border-t">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="メッセージを入力..."
            disabled={isSending}
            maxLength={1000}
          />
          <Button type="submit" size="icon" disabled={isSending || !newMessage.trim()}>
            <Send size={18} />
          </Button>
        </div>
      </form>
    </div>
  );
}
