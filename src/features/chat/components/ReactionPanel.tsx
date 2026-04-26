"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { addReaction, removeReaction, getReactions } from "../server/chat-actions";

interface ReactionPanelProps {
  objectId: string;
  userId: string;
  onClose: () => void;
}

interface Reaction {
  emoji: string;
  count: number;
  users: Array<{ id: string; name: string | null; username: string | null; email: string }>;
}

const EMOJI_LIST = ["👍", "❤️", "😊", "🎉", "🚀", "👏", "💡", "🔥"];

export function ReactionPanel({ objectId, userId, onClose }: ReactionPanelProps) {
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [loading, setLoading] = useState(false);

  // リアクション一覧を取得
  useEffect(() => {
    const loadReactions = async () => {
      const result = await getReactions(objectId);
      if (result.success && result.data) {
        setReactions(result.data);
      }
    };

    loadReactions();
  }, [objectId]);

  const handleAddReaction = async (emoji: string) => {
    setLoading(true);
    try {
      const result = await addReaction({ objectId, emoji });

      if (result.success) {
        // リアクション一覧を再取得
        const reactionsResult = await getReactions(objectId);
        if (reactionsResult.success && reactionsResult.data) {
          setReactions(reactionsResult.data);
        }
        toast.success("リアクションを追加しました");
      } else {
        const addErrMsg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(addErrMsg || "リアクションの追加に失敗しました");
      }
    } catch (error) {
      toast.error("リアクションの追加に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveReaction = async (emoji: string) => {
    setLoading(true);
    try {
      const result = await removeReaction({ objectId, emoji });

      if (result.success) {
        // リアクション一覧を再取得
        const reactionsResult = await getReactions(objectId);
        if (reactionsResult.success && reactionsResult.data) {
          setReactions(reactionsResult.data);
        }
        toast.success("リアクションを削除しました");
      } else {
        const removeErrMsg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(removeErrMsg || "リアクションの削除に失敗しました");
      }
    } catch (error) {
      toast.error("リアクションの削除に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  const hasUserReacted = (emoji: string) => {
    const reaction = reactions.find((r) => r.emoji === emoji);
    return reaction?.users.some((u) => u.id === userId) || false;
  };

  return (
    <div className="absolute top-full left-0 mt-2 bg-white border rounded-lg shadow-lg p-3 z-50 min-w-[200px]">
      <div className="text-sm font-semibold mb-2">リアクション</div>

      {/* 絵文字選択 */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        {EMOJI_LIST.map((emoji) => {
          const reacted = hasUserReacted(emoji);
          return (
            <button
              key={emoji}
              onClick={() => (reacted ? handleRemoveReaction(emoji) : handleAddReaction(emoji))}
              disabled={loading}
              className={`text-2xl p-2 rounded hover:bg-gray-100 transition-colors ${
                reacted ? "bg-blue-100" : ""
              }`}
              title={emoji}
            >
              {emoji}
            </button>
          );
        })}
      </div>

      {/* リアクション一覧 */}
      {reactions.length > 0 && (
        <div className="border-t pt-2 space-y-1">
          {reactions.map((reaction) => (
            <div key={reaction.emoji} className="flex items-center justify-between text-sm">
              <span>
                {reaction.emoji} {reaction.count}
              </span>
              <span className="text-muted-foreground text-xs">
                {reaction.users.map((u) => u.name || (u.username ? `@${u.username}` : "名前未設定")).join(", ")}
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={onClose}
        className="mt-2 w-full text-sm text-muted-foreground hover:text-foreground"
      >
        閉じる
      </button>
    </div>
  );
}
