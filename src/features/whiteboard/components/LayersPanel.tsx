"use client";

import { Eye, EyeOff, Lock, Unlock, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import type { WhiteboardObject } from "../types";

interface LayersPanelProps {
  objects: WhiteboardObject[];
  selectedIds: string[];
  onSelectObject: (id: string) => void;
  onToggleLock: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
}

export function LayersPanel({
  objects,
  selectedIds,
  onSelectObject,
  onToggleLock,
  onToggleVisibility,
  onDeleteObject,
  onMoveUp,
  onMoveDown,
}: LayersPanelProps) {
  const getObjectLabel = (obj: WhiteboardObject): string => {
    switch (obj.type) {
      case "path":
        return "手書き";
      case "rectangle":
        return "四角形";
      case "circle":
        return "円";
      case "line":
        return "線";
      case "arrow":
        return "矢印";
      case "text":
        return `テキスト: ${obj.text.substring(0, 20)}`;
      case "image":
        return "画像";
      default:
        return "オブジェクト";
    }
  };

  // レイヤー順でソート（後ろのものが上）
  const sortedObjects = [...objects].sort((a, b) => b.layer - a.layer);

  return (
    <div className="absolute top-20 right-4 w-64 bg-white border rounded-lg shadow-lg max-h-96 overflow-hidden flex flex-col">
      <div className="p-3 border-b font-semibold">レイヤー</div>
      <div className="overflow-y-auto flex-1">
        {sortedObjects.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            オブジェクトがありません
          </div>
        ) : (
          sortedObjects.map((obj, index) => (
            <div
              key={obj.id}
              className={`flex items-center gap-2 p-2 border-b hover:bg-gray-50 cursor-pointer ${
                selectedIds.includes(obj.id) ? "bg-blue-50" : ""
              }`}
              onClick={() => onSelectObject(obj.id)}
            >
              <div className="flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveUp(obj.id);
                  }}
                  disabled={index === 0}
                  className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                  title="前面へ"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveDown(obj.id);
                  }}
                  disabled={index === sortedObjects.length - 1}
                  className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                  title="背面へ"
                >
                  <ChevronDown size={14} />
                </button>
              </div>
              
              <div className="flex-1 text-sm truncate">{getObjectLabel(obj)}</div>
              
              <div className="flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(obj.id);
                  }}
                  className="p-1 hover:bg-gray-200 rounded"
                  title={obj.locked ? "表示" : "非表示"}
                >
                  {obj.locked ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(obj.id);
                  }}
                  className="p-1 hover:bg-gray-200 rounded"
                  title={obj.locked ? "ロック解除" : "ロック"}
                >
                  {obj.locked ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteObject(obj.id);
                  }}
                  className="p-1 hover:bg-red-100 text-red-600 rounded"
                  title="削除"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
