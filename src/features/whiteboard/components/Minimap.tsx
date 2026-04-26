"use client";

import { useEffect, useRef } from "react";
import type { WhiteboardObject } from "../types";

interface MinimapProps {
  objects: WhiteboardObject[];
  canvasWidth: number;
  canvasHeight: number;
  viewportX: number;
  viewportY: number;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
  onViewportChange: (x: number, y: number) => void;
}

export function Minimap({
  objects,
  canvasWidth,
  canvasHeight,
  viewportX,
  viewportY,
  viewportWidth,
  viewportHeight,
  zoom,
  onViewportChange,
}: MinimapProps) {
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const minimapWidth = 200;
  const minimapHeight = 150;
  const scale = Math.min(minimapWidth / canvasWidth, minimapHeight / canvasHeight);

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // クリア
    ctx.clearRect(0, 0, minimapWidth, minimapHeight);

    // 背景
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, minimapWidth, minimapHeight);

    // オブジェクトを簡易描画
    ctx.save();
    ctx.scale(scale, scale);

    objects.forEach((obj) => {
      ctx.fillStyle = "#3b82f6";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2;

      switch (obj.type) {
        case "rectangle":
          ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
          break;
        case "circle":
          ctx.beginPath();
          ctx.arc(obj.x, obj.y, obj.radius, 0, 2 * Math.PI);
          ctx.fill();
          break;
        case "line":
        case "arrow":
          ctx.beginPath();
          ctx.moveTo(obj.x1, obj.y1);
          ctx.lineTo(obj.x2, obj.y2);
          ctx.stroke();
          break;
        case "text":
          ctx.fillRect(obj.x, obj.y - 10, 20, 10);
          break;
        case "image":
          ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
          break;
      }
    });

    ctx.restore();

    // ビューポート表示
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      viewportX * scale,
      viewportY * scale,
      viewportWidth * scale / zoom,
      viewportHeight * scale / zoom
    );
  }, [objects, canvasWidth, canvasHeight, viewportX, viewportY, viewportWidth, viewportHeight, zoom, scale]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = minimapRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;

    onViewportChange(x, y);
  };

  return (
    <div className="absolute bottom-4 right-4 bg-white border-2 border-gray-300 rounded-lg shadow-lg p-2">
      <canvas
        ref={minimapRef}
        width={minimapWidth}
        height={minimapHeight}
        className="cursor-pointer"
        onClick={handleClick}
      />
      <div className="text-xs text-center text-gray-500 mt-1">ミニマップ</div>
    </div>
  );
}
