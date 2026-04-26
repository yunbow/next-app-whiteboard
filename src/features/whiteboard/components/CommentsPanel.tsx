"use client";

import { useState } from "react";
import { MessageSquare, Check, X } from "lucide-react";
import type { Comment } from "../types";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface CommentsPanelProps {
  comments: Comment[];
  onAddComment: (objectId: string, text: string, x: number, y: number) => void;
  onResolveComment: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
}

export function CommentsPanel({
  comments,
  onAddComment,
  onResolveComment,
  onDeleteComment,
}: CommentsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unresolved">("unresolved");

  const filteredComments = comments.filter((comment) =>
    filter === "all" ? true : !comment.resolved
  );

  const unresolvedCount = comments.filter((c) => !c.resolved).length;

  return (
    <>
      {/* トグルボタン */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 left-4 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 flex items-center gap-2"
      >
        <MessageSquare size={20} />
        {unresolvedCount > 0 && (
          <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
            {unresolvedCount}
          </span>
        )}
      </button>

      {/* パネル */}
      {isOpen && (
        <div className="fixed bottom-20 left-4 w-80 bg-white border rounded-lg shadow-xl max-h-96 overflow-hidden flex flex-col">
          <div className="p-3 border-b">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">コメント</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter("unresolved")}
                className={`px-3 py-1 text-sm rounded ${
                  filter === "unresolved"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100"
                }`}
              >
                未解決 ({unresolvedCount})
              </button>
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1 text-sm rounded ${
                  filter === "all" ? "bg-blue-100 text-blue-600" : "bg-gray-100"
                }`}
              >
                すべて ({comments.length})
              </button>
            </div>
          </div>

          <div className="overflow-y-auto flex-1 p-3 space-y-3">
            {filteredComments.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-8">
                {filter === "unresolved"
                  ? "未解決のコメントはありません"
                  : "コメントはありません"}
              </div>
            ) : (
              filteredComments.map((comment) => (
                <div
                  key={comment.id}
                  className={`p-3 border rounded-lg ${
                    comment.resolved ? "bg-gray-50" : "bg-white"
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-semibold text-sm">
                        {comment.userName}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatDistanceToNow(comment.createdAt, {
                          addSuffix: true,
                          locale: ja,
                        })}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {!comment.resolved && (
                        <button
                          onClick={() => onResolveComment(comment.id)}
                          className="p-1 hover:bg-green-100 text-green-600 rounded"
                          title="解決済みにする"
                        >
                          <Check size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => onDeleteComment(comment.id)}
                        className="p-1 hover:bg-red-100 text-red-600 rounded"
                        title="削除"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm">{comment.text}</p>
                  {comment.resolved && (
                    <div className="mt-2 text-xs text-green-600 flex items-center gap-1">
                      <Check size={12} />
                      解決済み
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}
