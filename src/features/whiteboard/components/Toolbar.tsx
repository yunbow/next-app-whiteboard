"use client";

import { Pencil, Eraser, Square, Circle, Minus, Type, MousePointer, ArrowRight, Image as ImageIcon, Hand } from "lucide-react";
import type { Tool, ToolSettings } from "../types";

interface ToolbarProps {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  toolSettings: ToolSettings;
  onToolSettingsChange: (settings: ToolSettings) => void;
  onImageUpload: () => void;
}

const tools: { id: Tool; icon: React.ReactNode; label: string }[] = [
  { id: "select", icon: <MousePointer size={20} />, label: "選択" },
  { id: "hand", icon: <Hand size={20} />, label: "手のひら" },
  { id: "pen", icon: <Pencil size={20} />, label: "ペン" },
  { id: "eraser", icon: <Eraser size={20} />, label: "消しゴム" },
  { id: "rectangle", icon: <Square size={20} />, label: "四角形" },
  { id: "circle", icon: <Circle size={20} />, label: "円" },
  { id: "line", icon: <Minus size={20} />, label: "線" },
  { id: "arrow", icon: <ArrowRight size={20} />, label: "矢印" },
  { id: "text", icon: <Type size={20} />, label: "テキスト" },
  { id: "image", icon: <ImageIcon size={20} />, label: "画像" },
];

const colors = [
  "#000000",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

const widths = [1, 2, 4, 8, 16];
const fontSizes = [12, 16, 20, 24, 32];

export function Toolbar({
  tool,
  onToolChange,
  toolSettings,
  onToolSettingsChange,
  onImageUpload,
}: ToolbarProps) {
  const handleToolClick = (toolId: Tool) => {
    if (toolId === "image") {
      onImageUpload();
    } else {
      onToolChange(toolId);
    }
  };

  return (
    <div className="flex items-center gap-4 p-4 bg-white border-b">
      {/* ツール選択 */}
      <div className="flex gap-1 border rounded-lg p-1">
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => handleToolClick(t.id)}
            className={`p-2 rounded hover:bg-gray-100 ${
              tool === t.id ? "bg-blue-100 text-blue-600" : ""
            }`}
            title={t.label}
          >
            {t.icon}
          </button>
        ))}
      </div>

      {/* 色選択 */}
      <div className="flex gap-2 items-center border-l pl-4">
        <span className="text-sm text-gray-600">色:</span>
        <div className="flex gap-1">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() =>
                onToolSettingsChange({ ...toolSettings, color })
              }
              className={`w-8 h-8 rounded border-2 ${
                toolSettings.color === color
                  ? "border-blue-500"
                  : "border-gray-300"
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>

      {/* 線の太さ */}
      {tool !== "text" && (
        <div className="flex gap-2 items-center border-l pl-4">
          <span className="text-sm text-gray-600">太さ:</span>
          <div className="flex gap-1">
            {widths.map((width) => (
              <button
                key={width}
                onClick={() =>
                  onToolSettingsChange({ ...toolSettings, width })
                }
                className={`w-8 h-8 rounded border flex items-center justify-center ${
                  toolSettings.width === width
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
                title={`${width}px`}
              >
                <div
                  className="bg-black rounded-full"
                  style={{
                    width: `${Math.min(width * 2, 16)}px`,
                    height: `${Math.min(width * 2, 16)}px`,
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* フォントサイズ */}
      {tool === "text" && (
        <div className="flex gap-2 items-center border-l pl-4">
          <span className="text-sm text-gray-600">サイズ:</span>
          <div className="flex gap-1">
            {fontSizes.map((size) => (
              <button
                key={size}
                onClick={() =>
                  onToolSettingsChange({ ...toolSettings, fontSize: size })
                }
                className={`px-3 py-1 rounded border ${
                  toolSettings.fontSize === size
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
                title={`${size}px`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
