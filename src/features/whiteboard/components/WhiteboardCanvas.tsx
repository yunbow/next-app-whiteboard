"use client";

import { useEffect, useLayoutEffect, useRef, useState, useCallback, forwardRef } from "react";
import { Socket } from "socket.io-client";
import type {
  WhiteboardObject,
  Point,
  Tool,
  User,
  PathObject,
  RectangleObject,
  CircleObject,
  LineObject,
  TextObject,
  ImageObject,
  ToolSettings,
} from "../types";

// 点と線分の距離を計算 (純関数: コンポーネント外に置き、hitTest の useCallback 依存を空に保つ)
function pointToLineDistance(
  point: Point,
  lineStart: Point,
  lineEnd: Point
): number {
  const A = point.x - lineStart.x;
  const B = point.y - lineStart.y;
  const C = lineEnd.x - lineStart.x;
  const D = lineEnd.y - lineStart.y;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = lineStart.x;
    yy = lineStart.y;
  } else if (param > 1) {
    xx = lineEnd.x;
    yy = lineEnd.y;
  } else {
    xx = lineStart.x + param * C;
    yy = lineStart.y + param * D;
  }

  const dx = point.x - xx;
  const dy = point.y - yy;
  return Math.sqrt(dx * dx + dy * dy);
}

interface WhiteboardCanvasProps {
  boardId: string;
  userId: string;
  userName: string;
  socket: Socket | null;
  tool: Tool;
  toolSettings: ToolSettings;
  initialObjects?: WhiteboardObject[];
  onObjectsChange: (objects: WhiteboardObject[]) => void;
  onUndo: () => void;
  onRedo: () => void;
  showGrid?: boolean;
  selectedObjectIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  readOnly?: boolean;
  addObjectRef?: React.MutableRefObject<((obj: WhiteboardObject) => void) | null>;
}

export const WhiteboardCanvas = forwardRef<HTMLCanvasElement, WhiteboardCanvasProps>(
function WhiteboardCanvas({
  boardId,
  userId,
  userName,
  socket,
  tool,
  toolSettings,
  initialObjects,
  onObjectsChange,
  onUndo,
  onRedo,
  readOnly = false,
  addObjectRef,
}: WhiteboardCanvasProps, forwardedRef) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!forwardedRef) return;
    if (typeof forwardedRef === "function") {
      forwardedRef(canvasRef.current);
    } else {
      (forwardedRef as React.MutableRefObject<HTMLCanvasElement | null>).current = canvasRef.current;
    }
  });
  const textInputRef = useRef<HTMLInputElement>(null);
  const imageCache = useRef<Map<string, HTMLImageElement>>(new Map());
  const redrawRef = useRef<() => void>(() => {});
  const [objects, setObjects] = useState<WhiteboardObject[]>(initialObjects ?? []);
  const [users, setUsers] = useState<User[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [remoteStrokes, setRemoteStrokes] = useState<Map<string, Point[]>>(new Map());
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });
  const [textInput, setTextInput] = useState<{
    x: number;
    y: number;
    text: string;
  } | null>(null);

  // オブジェクトのヒットテスト
  const hitTest = useCallback((point: Point, obj: WhiteboardObject): boolean => {
    const tolerance = 10;
    
    switch (obj.type) {
      case "path": {
        const pathObj = obj as PathObject;
        return pathObj.points.some(
          (p) =>
            Math.abs(p.x - point.x) < tolerance &&
            Math.abs(p.y - point.y) < tolerance
        );
      }
      case "rectangle": {
        const rectObj = obj as RectangleObject;
        return (
          point.x >= rectObj.x - tolerance &&
          point.x <= rectObj.x + rectObj.width + tolerance &&
          point.y >= rectObj.y - tolerance &&
          point.y <= rectObj.y + rectObj.height + tolerance
        );
      }
      case "circle": {
        const circleObj = obj as CircleObject;
        const distance = Math.sqrt(
          Math.pow(point.x - circleObj.x, 2) +
          Math.pow(point.y - circleObj.y, 2)
        );
        return Math.abs(distance - circleObj.radius) < tolerance;
      }
      case "line": {
        const lineObj = obj as LineObject;
        const distance = pointToLineDistance(
          point,
          { x: lineObj.x1, y: lineObj.y1 },
          { x: lineObj.x2, y: lineObj.y2 }
        );
        return distance < tolerance;
      }
      case "text": {
        const textObj = obj as TextObject;
        const width = textObj.text.length * textObj.fontSize * 0.6;
        const height = textObj.fontSize * 1.2;
        return (
          point.x >= textObj.x - tolerance &&
          point.x <= textObj.x + width + tolerance &&
          point.y >= textObj.y - height - tolerance &&
          point.y <= textObj.y + tolerance
        );
      }
      case "image": {
        const imgObj = obj as ImageObject;
        return (
          point.x >= imgObj.x - tolerance &&
          point.x <= imgObj.x + imgObj.width + tolerance &&
          point.y >= imgObj.y - tolerance &&
          point.y <= imgObj.y + imgObj.height + tolerance
        );
      }
      default:
        return false;
    }
  }, []);

  // 選択されたオブジェクトを取得
  const getSelectedObject = useCallback(() => {
    if (!selectedObjectId) return null;
    return objects.find((obj) => obj.id === selectedObjectId) || null;
  }, [selectedObjectId, objects]);

  // キャンバスの描画
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // クリア
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // オブジェクトを描画
    objects.forEach((obj) => {
      const isSelected = obj.id === selectedObjectId;
      
      switch (obj.type) {
        case "path": {
          const pathObj = obj as PathObject;
          ctx.strokeStyle = pathObj.color;
          ctx.lineWidth = pathObj.width;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          pathObj.points.forEach((point, index) => {
            if (index === 0) {
              ctx.moveTo(point.x, point.y);
            } else {
              ctx.lineTo(point.x, point.y);
            }
          });
          ctx.stroke();
          
          // 選択状態の表示
          if (isSelected && pathObj.points.length > 0) {
            const minX = Math.min(...pathObj.points.map((p) => p.x));
            const maxX = Math.max(...pathObj.points.map((p) => p.x));
            const minY = Math.min(...pathObj.points.map((p) => p.y));
            const maxY = Math.max(...pathObj.points.map((p) => p.y));
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(minX - 5, minY - 5, maxX - minX + 10, maxY - minY + 10);
            ctx.setLineDash([]);
          }
          break;
        }
        case "rectangle": {
          const rectObj = obj as RectangleObject;
          ctx.strokeStyle = rectObj.color;
          ctx.lineWidth = rectObj.strokeWidth;
          if (rectObj.fillColor) {
            ctx.fillStyle = rectObj.fillColor;
            ctx.fillRect(rectObj.x, rectObj.y, rectObj.width, rectObj.height);
          }
          ctx.strokeRect(rectObj.x, rectObj.y, rectObj.width, rectObj.height);
          
          if (isSelected) {
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(rectObj.x - 5, rectObj.y - 5, rectObj.width + 10, rectObj.height + 10);
            ctx.setLineDash([]);
          }
          break;
        }
        case "circle": {
          const circleObj = obj as CircleObject;
          ctx.strokeStyle = circleObj.color;
          ctx.lineWidth = circleObj.strokeWidth;
          ctx.beginPath();
          ctx.arc(circleObj.x, circleObj.y, circleObj.radius, 0, 2 * Math.PI);
          if (circleObj.fillColor) {
            ctx.fillStyle = circleObj.fillColor;
            ctx.fill();
          }
          ctx.stroke();
          
          if (isSelected) {
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(circleObj.x, circleObj.y, circleObj.radius + 5, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          break;
        }
        case "line": {
          const lineObj = obj as LineObject;
          ctx.strokeStyle = lineObj.color;
          ctx.lineWidth = lineObj.width;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(lineObj.x1, lineObj.y1);
          ctx.lineTo(lineObj.x2, lineObj.y2);
          ctx.stroke();
          
          if (isSelected) {
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            const minX = Math.min(lineObj.x1, lineObj.x2);
            const maxX = Math.max(lineObj.x1, lineObj.x2);
            const minY = Math.min(lineObj.y1, lineObj.y2);
            const maxY = Math.max(lineObj.y1, lineObj.y2);
            ctx.strokeRect(minX - 5, minY - 5, maxX - minX + 10, maxY - minY + 10);
            ctx.setLineDash([]);
          }
          break;
        }
        case "text": {
          const textObj = obj as TextObject;
          ctx.fillStyle = textObj.color;
          ctx.font = `${textObj.fontSize}px sans-serif`;
          ctx.fillText(textObj.text, textObj.x, textObj.y);

          if (isSelected) {
            const width = ctx.measureText(textObj.text).width;
            const height = textObj.fontSize * 1.2;
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(textObj.x - 5, textObj.y - height, width + 10, height + 5);
            ctx.setLineDash([]);
          }
          break;
        }
        case "image": {
          const imgObj = obj as ImageObject;
          const cached = imageCache.current.get(imgObj.id);
          if (cached) {
            ctx.drawImage(cached, imgObj.x, imgObj.y, imgObj.width, imgObj.height);
          } else {
            const img = new Image();
            img.onload = () => {
              imageCache.current.set(imgObj.id, img);
              redrawRef.current();
            };
            img.src = imgObj.url;
          }
          if (isSelected) {
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(imgObj.x - 5, imgObj.y - 5, imgObj.width + 10, imgObj.height + 10);
            ctx.setLineDash([]);
          }
          break;
        }
      }
    });

    // リモートユーザーの描画中のストロークを描画
    remoteStrokes.forEach((points, socketId) => {
      if (points.length > 0) {
        ctx.strokeStyle = "#999";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        points.forEach((point, index) => {
          if (index === 0) {
            ctx.moveTo(point.x, point.y);
          } else {
            ctx.lineTo(point.x, point.y);
          }
        });
        ctx.stroke();
      }
    });

    // 現在の描画を表示
    if (isDrawing && currentPath.length > 0 && tool === "pen") {
      ctx.strokeStyle = toolSettings.color;
      ctx.lineWidth = toolSettings.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      currentPath.forEach((point, index) => {
        if (index === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          ctx.lineTo(point.x, point.y);
        }
      });
      ctx.stroke();
    }

    // 図形描画のプレビュー
    if (isDrawing && startPoint && (tool === "rectangle" || tool === "circle" || tool === "line")) {
      const lastPoint = currentPath[currentPath.length - 1];
      if (lastPoint) {
        ctx.strokeStyle = toolSettings.color;
        ctx.lineWidth = toolSettings.width;
        
        if (tool === "rectangle") {
          const width = lastPoint.x - startPoint.x;
          const height = lastPoint.y - startPoint.y;
          ctx.strokeRect(startPoint.x, startPoint.y, width, height);
        } else if (tool === "circle") {
          const radius = Math.sqrt(
            Math.pow(lastPoint.x - startPoint.x, 2) +
            Math.pow(lastPoint.y - startPoint.y, 2)
          );
          ctx.beginPath();
          ctx.arc(startPoint.x, startPoint.y, radius, 0, 2 * Math.PI);
          ctx.stroke();
        } else if (tool === "line") {
          ctx.beginPath();
          ctx.moveTo(startPoint.x, startPoint.y);
          ctx.lineTo(lastPoint.x, lastPoint.y);
          ctx.stroke();
        }
      }
    }

    // 他のユーザーのカーソルを描画
    users.forEach((user) => {
      if (user.cursor && user.userId !== userId) {
        ctx.fillStyle = "#3b82f6";
        ctx.beginPath();
        ctx.arc(user.cursor.x, user.cursor.y, 5, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.fillStyle = "#000";
        ctx.font = "12px sans-serif";
        ctx.fillText(user.userName, user.cursor.x + 10, user.cursor.y - 10);
      }
    });
  }, [objects, users, userId, isDrawing, currentPath, startPoint, tool, toolSettings, remoteStrokes, selectedObjectId]);

  // img.onload などの非同期コールバックが常に最新の redraw を参照できるよう ref を同期する
  // useLayoutEffect: render 後・paint 前に同期するため、非同期の onload 発火時には必ず最新値を参照できる
  useLayoutEffect(() => {
    redrawRef.current = redraw;
  }, [redraw]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // Socket.IOイベントハンドラー
  useEffect(() => {
    if (!socket) return;

    const handleUsersList = (usersList: User[]) => setUsers(usersList);

    const handleUserJoined = (user: User) => setUsers((prev) => [...prev, user]);

    const handleUserLeft = ({ socketId }: { socketId: string }) => {
      setUsers((prev) => prev.filter((u) => u.socketId !== socketId));
      setRemoteStrokes((prev) => {
        const newMap = new Map(prev);
        newMap.delete(socketId);
        return newMap;
      });
    };

    const handleCursorUpdate = ({ socketId, x, y }: { socketId: string; x: number; y: number }) => {
      setUsers((prev) =>
        prev.map((u) => (u.socketId === socketId ? { ...u, cursor: { x, y } } : u))
      );
    };

    // LWW: サーバが付与した updatedAt を基準に、既存より新しい場合のみ反映する。
    const handleObjectCreated = (object: WhiteboardObject) => {
      setObjects((prev) => {
        const idx = prev.findIndex((o) => o.id === object.id);
        if (idx === -1) return [...prev, object];
        const incomingAt = object.updatedAt ?? 0;
        const existingAt = prev[idx].updatedAt ?? 0;
        if (incomingAt <= existingAt) return prev;
        const next = [...prev];
        next[idx] = object;
        return next;
      });
    };

    const handleObjectUpdated = (object: WhiteboardObject) => {
      setObjects((prev) => {
        const idx = prev.findIndex((o) => o.id === object.id);
        if (idx === -1) return prev;
        const incomingAt = object.updatedAt ?? 0;
        const existingAt = prev[idx].updatedAt ?? 0;
        if (incomingAt <= existingAt) return prev;
        const next = [...prev];
        next[idx] = object;
        return next;
      });
    };

    const handleObjectDeleted = (objectId: string) =>
      setObjects((prev) => prev.filter((o) => o.id !== objectId));

    const handleDrawingStroke = ({ socketId, stroke }: { socketId: string; stroke: Point[] }) => {
      setRemoteStrokes((prev) => {
        const newMap = new Map(prev);
        newMap.set(socketId, stroke);
        return newMap;
      });
    };

    socket.on("users-list", handleUsersList);
    socket.on("user-joined", handleUserJoined);
    socket.on("user-left", handleUserLeft);
    socket.on("cursor-update", handleCursorUpdate);
    socket.on("object-created", handleObjectCreated);
    socket.on("object-updated", handleObjectUpdated);
    socket.on("object-deleted", handleObjectDeleted);
    socket.on("drawing-stroke-update", handleDrawingStroke);

    return () => {
      socket.off("users-list", handleUsersList);
      socket.off("user-joined", handleUserJoined);
      socket.off("user-left", handleUserLeft);
      socket.off("cursor-update", handleCursorUpdate);
      socket.off("object-created", handleObjectCreated);
      socket.off("object-updated", handleObjectUpdated);
      socket.off("object-deleted", handleObjectDeleted);
      socket.off("drawing-stroke-update", handleDrawingStroke);
    };
  }, [socket]);

  useEffect(() => {
    onObjectsChange(objects);
  }, [objects, onObjectsChange]);

  useEffect(() => {
    if (!addObjectRef) return;
    addObjectRef.current = (obj: WhiteboardObject) => {
      setObjects((prev) => [...prev, obj]);
      if (socket) {
        socket.emit("object-create", { boardId, object: obj });
      }
    };
    return () => {
      if (addObjectRef) addObjectRef.current = null;
    };
  }, [addObjectRef, socket, boardId]);

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    const point = getMousePos(e);

    // 選択ツール
    if (tool === "select") {
      // オブジェクトを逆順で検索（上にあるものを優先）
      const clickedObject = [...objects]
        .reverse()
        .find((obj) => hitTest(point, obj));

      if (clickedObject) {
        setSelectedObjectId(clickedObject.id);
        setIsDragging(true);
        
        // ドラッグオフセットを計算
        if (clickedObject.type === "path") {
          const pathObj = clickedObject as PathObject;
          const minX = Math.min(...pathObj.points.map((p) => p.x));
          const minY = Math.min(...pathObj.points.map((p) => p.y));
          setDragOffset({ x: point.x - minX, y: point.y - minY });
        } else if (clickedObject.type === "rectangle") {
          const rectObj = clickedObject as RectangleObject;
          setDragOffset({ x: point.x - rectObj.x, y: point.y - rectObj.y });
        } else if (clickedObject.type === "circle") {
          const circleObj = clickedObject as CircleObject;
          setDragOffset({ x: point.x - circleObj.x, y: point.y - circleObj.y });
        } else if (clickedObject.type === "line") {
          const lineObj = clickedObject as LineObject;
          setDragOffset({ x: point.x - lineObj.x1, y: point.y - lineObj.y1 });
        } else if (clickedObject.type === "text") {
          const textObj = clickedObject as TextObject;
          setDragOffset({ x: point.x - textObj.x, y: point.y - textObj.y });
        } else if (clickedObject.type === "image") {
          const imgObj = clickedObject as ImageObject;
          setDragOffset({ x: point.x - imgObj.x, y: point.y - imgObj.y });
        }
      } else {
        setSelectedObjectId(null);
      }
      return;
    }

    // 消しゴムツール
    if (tool === "eraser") {
      const clickedObject = [...objects]
        .reverse()
        .find((obj) => hitTest(point, obj));

      if (clickedObject) {
        const newObjects = objects.filter((obj) => obj.id !== clickedObject.id);
        setObjects(newObjects);
        if (socket) {
          socket.emit("object-delete", { boardId, objectId: clickedObject.id });
        }
      }
      return;
    }

    // テキストツール
    if (tool === "text") {
      setTextInput({ x: point.x, y: point.y, text: "" });
      setTimeout(() => {
        textInputRef.current?.focus();
      }, 0);
      return;
    }

    // 描画ツール
    setIsDrawing(true);
    setStartPoint(point);
    setCurrentPath([point]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getMousePos(e);

    // カーソル位置を送信
    if (socket) {
      socket.emit("cursor-move", { boardId, x: point.x, y: point.y });
    }

    // 選択ツールでドラッグ中
    if (tool === "select" && isDragging && selectedObjectId) {
      const selectedObj = getSelectedObject();
      if (!selectedObj) return;

      const newX = point.x - dragOffset.x;
      const newY = point.y - dragOffset.y;

      let updatedObject: WhiteboardObject | null = null;

      if (selectedObj.type === "path") {
        const pathObj = selectedObj as PathObject;
        const minX = Math.min(...pathObj.points.map((p) => p.x));
        const minY = Math.min(...pathObj.points.map((p) => p.y));
        const deltaX = newX - minX;
        const deltaY = newY - minY;
        
        updatedObject = {
          ...pathObj,
          points: pathObj.points.map((p) => ({
            x: p.x + deltaX,
            y: p.y + deltaY,
          })),
        };
      } else if (selectedObj.type === "rectangle") {
        const rectObj = selectedObj as RectangleObject;
        updatedObject = {
          ...rectObj,
          x: newX,
          y: newY,
        };
      } else if (selectedObj.type === "circle") {
        const circleObj = selectedObj as CircleObject;
        updatedObject = {
          ...circleObj,
          x: newX,
          y: newY,
        };
      } else if (selectedObj.type === "line") {
        const lineObj = selectedObj as LineObject;
        const deltaX = newX - lineObj.x1;
        const deltaY = newY - lineObj.y1;
        updatedObject = {
          ...lineObj,
          x1: newX,
          y1: newY,
          x2: lineObj.x2 + deltaX,
          y2: lineObj.y2 + deltaY,
        };
      } else if (selectedObj.type === "text") {
        const textObj = selectedObj as TextObject;
        updatedObject = {
          ...textObj,
          x: newX,
          y: newY,
        };
      } else if (selectedObj.type === "image") {
        const imgObj = selectedObj as ImageObject;
        updatedObject = {
          ...imgObj,
          x: newX,
          y: newY,
        };
      }

      if (updatedObject) {
        setObjects((prev) =>
          prev.map((obj) => (obj.id === selectedObjectId ? updatedObject! : obj))
        );
      }
      return;
    }

    if (!isDrawing) return;

    setCurrentPath((prev) => [...prev, point]);

    // リアルタイム描画を送信
    if (socket && tool === "pen") {
      socket.emit("drawing-stroke", {
        boardId,
        stroke: [...currentPath, point],
      });
    }
  };

  const handleMouseUp = () => {
    // 選択ツールでドラッグ終了
    if (tool === "select" && isDragging && selectedObjectId) {
      const selectedObj = getSelectedObject();
      if (selectedObj && socket) {
        // emit 前にローカル updatedAt をスタンプ。サーバがブロードキャスト時に
        // 自身の時計で上書きするが、ローカル状態でも LWW が崩れないよう事前値を入れておく。
        const stamped = { ...selectedObj, updatedAt: Date.now() };
        setObjects((prev) => prev.map((o) => (o.id === stamped.id ? stamped : o)));
        socket.emit("object-update", { boardId, object: stamped });
      }
      setIsDragging(false);
      return;
    }

    if (!isDrawing || !startPoint) return;

    // 旧実装は `${Date.now()}-${Math.random()}` で ID 衝突の理論リスクがあった。
    // crypto.randomUUID() で衝突確率を 128-bit の一意性に引き上げる。
    const objectId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
    const now = Date.now();
    let newObject: WhiteboardObject | null = null;

    if (tool === "pen" && currentPath.length > 0) {
      newObject = {
        id: objectId,
        type: "path",
        points: currentPath,
        color: toolSettings.color,
        width: toolSettings.width,
        layer: 0,
        locked: false,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
      } as PathObject;
    } else if (tool === "rectangle" && currentPath.length > 0) {
      const lastPoint = currentPath[currentPath.length - 1];
      newObject = {
        id: objectId,
        type: "rectangle",
        x: startPoint.x,
        y: startPoint.y,
        width: lastPoint.x - startPoint.x,
        height: lastPoint.y - startPoint.y,
        color: toolSettings.color,
        strokeWidth: toolSettings.width,
        layer: 0,
        locked: false,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
      } as RectangleObject;
    } else if (tool === "circle" && currentPath.length > 0) {
      const lastPoint = currentPath[currentPath.length - 1];
      const radius = Math.sqrt(
        Math.pow(lastPoint.x - startPoint.x, 2) +
        Math.pow(lastPoint.y - startPoint.y, 2)
      );
      newObject = {
        id: objectId,
        type: "circle",
        x: startPoint.x,
        y: startPoint.y,
        radius,
        color: toolSettings.color,
        strokeWidth: toolSettings.width,
        layer: 0,
        locked: false,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
      } as CircleObject;
    } else if (tool === "line" && currentPath.length > 0) {
      const lastPoint = currentPath[currentPath.length - 1];
      newObject = {
        id: objectId,
        type: "line",
        x1: startPoint.x,
        y1: startPoint.y,
        x2: lastPoint.x,
        y2: lastPoint.y,
        color: toolSettings.color,
        width: toolSettings.width,
        layer: 0,
        locked: false,
        createdBy: userId,
        createdAt: now,
        updatedAt: now,
      } as LineObject;
    }

    if (newObject) {
      setObjects((prev) => [...prev, newObject!]);
      if (socket) {
        socket.emit("object-create", { boardId, object: newObject });
      }
    }

    setIsDrawing(false);
    setCurrentPath([]);
    setStartPoint(null);
  };

  // テキスト入力の確定
  const handleTextSubmit = () => {
    if (!textInput || !textInput.text.trim()) {
      setTextInput(null);
      return;
    }

    const objectId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
    const now = Date.now();
    const newObject: TextObject = {
      id: objectId,
      type: "text",
      x: textInput.x,
      y: textInput.y,
      text: textInput.text,
      color: toolSettings.color,
      fontSize: toolSettings.fontSize,
      layer: 0,
      locked: false,
      createdBy: userId,
      createdAt: now,
      updatedAt: now,
    };

    setObjects((prev) => [...prev, newObject]);
    if (socket) {
      socket.emit("object-create", { boardId, object: newObject });
    }

    setTextInput(null);
  };

  // キーボードイベント
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete/Backspaceで選択オブジェクトを削除
      if ((e.key === "Delete" || e.key === "Backspace") && selectedObjectId && tool === "select") {
        const newObjects = objects.filter((obj) => obj.id !== selectedObjectId);
        setObjects(newObjects);
        if (socket) {
          socket.emit("object-delete", { boardId, objectId: selectedObjectId });
        }
        setSelectedObjectId(null);
        e.preventDefault();
      }

      // Ctrl+Z で元に戻す
      if (e.ctrlKey && e.key === "z" && !e.shiftKey) {
        onUndo();
        e.preventDefault();
      }

      // Ctrl+Shift+Z または Ctrl+Y でやり直し
      if ((e.ctrlKey && e.shiftKey && e.key === "z") || (e.ctrlKey && e.key === "y")) {
        onRedo();
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObjectId, objects, socket, boardId, tool, onUndo, onRedo]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        className="border border-gray-300 cursor-crosshair bg-white"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      
      {/* テキスト入力 */}
      {textInput && (
        <input
          ref={textInputRef}
          type="text"
          value={textInput.text}
          onChange={(e) =>
            setTextInput({ ...textInput, text: e.target.value })
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleTextSubmit();
            } else if (e.key === "Escape") {
              setTextInput(null);
            }
          }}
          onBlur={handleTextSubmit}
          className="absolute border-2 border-blue-500 px-2 py-1 bg-white"
          style={{
            left: `${textInput.x}px`,
            top: `${textInput.y - toolSettings.fontSize}px`,
            fontSize: `${toolSettings.fontSize}px`,
            color: toolSettings.color,
          }}
        />
      )}
    </div>
  );
});

WhiteboardCanvas.displayName = "WhiteboardCanvas";
