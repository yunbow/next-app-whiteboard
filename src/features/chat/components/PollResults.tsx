"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { vote, getPollResults } from "../server/chat-actions";

interface PollResultsProps {
  pollId: string;
  onClose: () => void;
}

interface PollData {
  question: string;
  options: string[];
  votes: Record<string, number>;
  totalVotes: number;
  endTime: Date | null;
}

export function PollResults({ pollId, onClose }: PollResultsProps) {
  const [pollData, setPollData] = useState<PollData | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isVoting, setIsVoting] = useState(false);

  // 投票結果を取得
  useEffect(() => {
    const loadPollResults = async () => {
      const result = await getPollResults(pollId);
      if (result.success && result.data) {
        setPollData(result.data);
      }
    };

    loadPollResults();
  }, [pollId]);

  const handleVote = async (option: string) => {
    setIsVoting(true);
    try {
      const result = await vote({ pollId, option });

      if (result.success) {
        toast.success("投票しました");
        setSelectedOption(option);

        // 投票結果を再取得
        const pollResult = await getPollResults(pollId);
        if (pollResult.success && pollResult.data) {
          setPollData(pollResult.data);
        }
      } else {
        const errMsg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(errMsg || "投票に失敗しました");
      }
    } catch (error) {
      toast.error("投票に失敗しました");
    } finally {
      setIsVoting(false);
    }
  };

  if (!pollData) {
    return (
      <div className="fixed right-4 bottom-4 w-96 bg-white border rounded-lg shadow-lg p-4 z-50">
        <div className="text-center">読み込み中...</div>
      </div>
    );
  }

  const isExpired = pollData.endTime ? new Date(pollData.endTime) < new Date() : false;

  return (
    <div className="fixed right-4 bottom-4 w-96 bg-white border rounded-lg shadow-lg z-50">
      {/* ヘッダー */}
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">投票</h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded"
          aria-label="閉じる"
        >
          <X size={18} />
        </button>
      </div>

      {/* 内容 */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
        {/* 質問 */}
        <div>
          <h4 className="font-medium mb-2">{pollData.question}</h4>
          {pollData.endTime && (
            <p className="text-sm text-muted-foreground">
              {isExpired ? "終了しました" : `終了: ${new Date(pollData.endTime).toLocaleString("ja-JP")}`}
            </p>
          )}
        </div>

        {/* 選択肢 */}
        <div className="space-y-2">
          {pollData.options.map((option) => {
            const voteCount = pollData.votes[option] || 0;
            const percentage = pollData.totalVotes > 0 ? (voteCount / pollData.totalVotes) * 100 : 0;
            const isSelected = selectedOption === option;

            return (
              <button
                key={option}
                onClick={() => !isExpired && handleVote(option)}
                disabled={isVoting || isExpired}
                className={`w-full text-left p-3 border rounded-lg hover:bg-gray-50 transition-colors relative overflow-hidden ${
                  isSelected ? "border-blue-500 bg-blue-50" : ""
                } ${isExpired ? "cursor-not-allowed opacity-60" : ""}`}
              >
                {/* プログレスバー */}
                <div
                  className="absolute inset-0 bg-blue-100 transition-all"
                  style={{ width: `${percentage}%` }}
                />

                {/* 内容 */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-medium">{option}</span>
                  <span className="text-sm text-muted-foreground">
                    {voteCount} 票 ({percentage.toFixed(0)}%)
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 合計 */}
        <div className="text-sm text-muted-foreground text-center">
          合計: {pollData.totalVotes} 票
        </div>
      </div>

      {/* フッター */}
      <div className="p-4 border-t">
        <Button variant="outline" onClick={onClose} className="w-full">
          閉じる
        </Button>
      </div>
    </div>
  );
}
