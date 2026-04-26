"use client";

import { useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { createPoll, vote, getPollResults } from "../server/chat-actions";

interface PollPanelProps {
  boardId: string;
  onClose: () => void;
  onPollCreated?: (pollId: string) => void;
}

export function PollPanel({ boardId, onClose, onPollCreated }: PollPanelProps) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [endTime, setEndTime] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleAddOption = () => {
    if (options.length < 10) {
      setOptions([...options, ""]);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleCreatePoll = async () => {
    if (!question.trim()) {
      toast.error("質問を入力してください");
      return;
    }

    const validOptions = options.filter((opt) => opt.trim());
    if (validOptions.length < 2) {
      toast.error("選択肢を2つ以上入力してください");
      return;
    }

    setIsCreating(true);
    try {
      const result = await createPoll({
        boardId,
        question: question.trim(),
        options: validOptions,
        endTime: endTime || undefined,
      });

      if (result.success) {
        toast.success("投票を作成しました");
        onPollCreated?.(result.data.id);
        onClose();
      } else {
        const msg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(msg || "投票の作成に失敗しました");
      }
    } catch (error) {
      toast.error("投票の作成に失敗しました");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 w-96 bg-white border rounded-lg shadow-lg z-50">
      {/* ヘッダー */}
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">投票を作成</h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded"
          aria-label="閉じる"
        >
          <X size={18} />
        </button>
      </div>

      {/* フォーム */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
        {/* 質問 */}
        <div className="space-y-2">
          <Label htmlFor="question">質問</Label>
          <Input
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="例: どのアイディアが良いですか？"
            maxLength={500}
          />
        </div>

        {/* 選択肢 */}
        <div className="space-y-2">
          <Label>選択肢</Label>
          {options.map((option, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={option}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                placeholder={`選択肢 ${index + 1}`}
                maxLength={200}
              />
              {options.length > 2 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleRemoveOption(index)}
                >
                  <Trash2 size={16} />
                </Button>
              )}
            </div>
          ))}
          {options.length < 10 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddOption}
              className="w-full"
            >
              <Plus size={16} className="mr-2" />
              選択肢を追加
            </Button>
          )}
        </div>

        {/* 終了時刻（オプション） */}
        <div className="space-y-2">
          <Label htmlFor="endTime">終了時刻（オプション）</Label>
          <Input
            id="endTime"
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
      </div>

      {/* フッター */}
      <div className="p-4 border-t flex gap-2">
        <Button variant="outline" onClick={onClose} className="flex-1">
          キャンセル
        </Button>
        <Button onClick={handleCreatePoll} disabled={isCreating} className="flex-1">
          {isCreating ? "作成中..." : "作成"}
        </Button>
      </div>
    </div>
  );
}
