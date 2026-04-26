"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft, Save, Undo, Redo, Trash2,
  Download, ZoomIn, ZoomOut, Grid, Layers, Cloud, MessageCircle, BarChart3, Lock,
  Settings, Eye, Globe,
} from "lucide-react";
import type { Plan } from "@prisma/client";
import { useSocket } from "@/features/whiteboard/hooks/useSocket";
import { useAutoSave } from "@/features/whiteboard/hooks/useAutoSave";
import { WhiteboardCanvas } from "@/features/whiteboard/components/WhiteboardCanvas";
import { Toolbar } from "@/features/whiteboard/components/Toolbar";
import { Minimap } from "@/features/whiteboard/components/Minimap";
import { LayersPanel } from "@/features/whiteboard/components/LayersPanel";
import { CommentsPanel } from "@/features/whiteboard/components/CommentsPanel";
import { OnlineUsers } from "@/features/whiteboard/components/OnlineUsers";
import { TemplatesPanel } from "@/features/whiteboard/components/TemplatesPanel";
import { DriveDialog } from "@/features/board/components/DriveDialog";
import { ChatPanel } from "@/features/chat/components/ChatPanel";
import { PollPanel } from "@/features/chat/components/PollPanel";
import { PollResults } from "@/features/chat/components/PollResults";
import type { Tool, ToolSettings, WhiteboardObject, Comment, User } from "@/features/whiteboard/types";
import { saveBoardObjectsAction, updateBoard, joinPublicBoardAction } from "@/features/board/server/board-actions";
import { useRouter } from "next/navigation";
import { exportToPNG, exportToJPG, exportToPDF, exportToSVG } from "@/features/whiteboard/utils/export";
import { PLAN_LIMITS } from "@/lib/stripe/plan-limits";
import { toast } from "sonner";

interface WhiteboardClientProps {
  boardId: string;
  boardTitle: string;
  boardDescription: string | null;
  userId: string;
  userName: string;
  userPlan: Plan;
  initialObjects: any[];
  canEdit: boolean;
  canJoinAsEditor: boolean;
  isOwner: boolean;
  boardIsPublic: boolean;
  boardPublicRole: string;
}

export function WhiteboardClient({
  boardId,
  boardTitle,
  boardDescription,
  userId,
  userName,
  userPlan,
  initialObjects,
  canEdit,
  canJoinAsEditor,
  isOwner,
  boardIsPublic,
  boardPublicRole,
}: WhiteboardClientProps) {
  const router = useRouter();
  const { socket, isConnected } = useSocket();
  const limits = PLAN_LIMITS[userPlan];

  // リアルタイムコラボ: Basic+ のみ socket を有効化
  const effectiveSocket = limits.canCollaborate ? socket : null;

  const [tool, setTool] = useState<Tool>("pen");
  const [toolSettings, setToolSettings] = useState<ToolSettings>({
    color: "#000000",
    width: 2,
    fontSize: 16,
  });
  const [objects, setObjects] = useState<WhiteboardObject[]>(() => {
    try {
      return initialObjects
        .map((obj) => {
          if (typeof obj.data === "string") {
            return JSON.parse(obj.data) as WhiteboardObject;
          }
          return obj as WhiteboardObject;
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  });
  const [isSaving, setIsSaving] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [zoom, setZoom] = useState(1);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showLayers, setShowLayers] = useState(false);
  const [selectedObjectIds, setSelectedObjectIds] = useState<string[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [viewportX, setViewportX] = useState(0);
  const [viewportY, setViewportY] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const addObjectRef = useRef<((obj: WhiteboardObject) => void) | null>(null);

  const [showChat, setShowChat] = useState(false);
  const [showPollPanel, setShowPollPanel] = useState(false);
  const [activePollId, setActivePollId] = useState<string | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [settingsIsPublic, setSettingsIsPublic] = useState(boardIsPublic);
  const [settingsPublicRole, setSettingsPublicRole] = useState<"viewer" | "editor">(
    boardPublicRole === "editor" ? "editor" : "viewer"
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const [history, setHistory] = useState<WhiteboardObject[][]>(() =>
    objects.length > 0 ? [objects] : []
  );
  const [historyIndex, setHistoryIndex] = useState(objects.length > 0 ? 0 : -1);
  const isUndoRedoRef = useRef(false);

  const handleAutoSave = useCallback(async () => {
    if (objects.length === 0) return;
    try {
      await saveBoardObjectsAction(boardId, objects);
    } catch (error) {
      console.error("Auto-save failed:", error);
    }
  }, [boardId, objects]);

  useAutoSave(handleAutoSave, 30000);

  // 接続確立のたびに join-board を送る（isConnected が true になるたびに再送）
  useEffect(() => {
    if (!effectiveSocket || !isConnected) return;
    effectiveSocket.emit("join-board", { boardId });
  }, [effectiveSocket, isConnected, boardId]);

  useEffect(() => {
    if (!effectiveSocket) return;
    const onUsersList = (users: User[]) => setOnlineUsers(users);
    const onUserJoined = (user: User) =>
      setOnlineUsers((prev) => [...prev.filter((u) => u.socketId !== user.socketId), user]);
    const onUserLeft = ({ socketId }: { socketId: string }) =>
      setOnlineUsers((prev) => prev.filter((u) => u.socketId !== socketId));
    effectiveSocket.on("users-list", onUsersList);
    effectiveSocket.on("user-joined", onUserJoined);
    effectiveSocket.on("user-left", onUserLeft);
    return () => {
      effectiveSocket.off("users-list", onUsersList);
      effectiveSocket.off("user-joined", onUserJoined);
      effectiveSocket.off("user-left", onUserLeft);
    };
  }, [effectiveSocket]);

  const handleObjectsChange = useCallback(
    (next: WhiteboardObject[] | ((prev: WhiteboardObject[]) => WhiteboardObject[])) => {
      setObjects((prevObjects) => {
        const newObjects = typeof next === "function" ? next(prevObjects) : next;
        if (!isUndoRedoRef.current && prevObjects !== newObjects) {
          setHistory((prevHistory) => {
            const newHistory = prevHistory.slice(0, historyIndex + 1);
            newHistory.push(newObjects);
            if (newHistory.length > 50) {
              newHistory.shift();
              setHistoryIndex((prev) => prev);
              return newHistory;
            }
            setHistoryIndex(newHistory.length - 1);
            return newHistory;
          });
        }
        isUndoRedoRef.current = false;
        return newObjects;
      });
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      isUndoRedoRef.current = true;
      setHistoryIndex((prev) => prev - 1);
      setObjects(history[historyIndex - 1]);
    }
  }, [historyIndex, history]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      isUndoRedoRef.current = true;
      setHistoryIndex((prev) => prev + 1);
      setObjects(history[historyIndex + 1]);
    }
  }, [historyIndex, history]);

  const handleClearAll = useCallback(() => {
    if (confirm("すべてのオブジェクトを削除しますか？")) {
      handleObjectsChange([]);
      if (effectiveSocket) {
        objects.forEach((obj) => {
          effectiveSocket.emit("object-delete", { boardId, objectId: obj.id });
        });
      }
    }
  }, [objects, effectiveSocket, boardId, handleObjectsChange]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const result = await saveBoardObjectsAction(boardId, objects);
      if (result.success) {
        toast.success("保存しました");
      } else {
        toast.error(typeof result.error === "string" ? result.error : result.error.message);
      }
    } catch {
      toast.error("保存に失敗しました");
    } finally {
      setIsSaving(false);
    }
  }, [boardId, objects]);

  const handleImageUpload = useCallback(() => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const formData = new FormData();
      formData.append("file", file);

      let uploadedUrl: string;
      try {
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error ?? "画像のアップロードに失敗しました");
          return;
        }
        uploadedUrl = json.url as string;
      } catch {
        toast.error("画像のアップロードに失敗しました");
        return;
      }

      const img = new Image();
      img.onload = () => {
        const objectId =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`;
        const now = Date.now();
        const newObject: WhiteboardObject = {
          id: objectId,
          type: "image",
          x: 100,
          y: 100,
          width: img.width,
          height: img.height,
          url: uploadedUrl,
          layer: 0,
          locked: false,
          createdBy: userId,
          createdAt: now,
          updatedAt: now,
        };
        addObjectRef.current?.(newObject);
        toast.success("画像を追加しました");
      };
      img.src = uploadedUrl;
    };
    input.click();
  }, [userId]);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.1, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.1, 0.1));
  const handleZoomReset = () => setZoom(1);

  // プランゲート: 機能がロックされている場合にアップグレード誘導 toast を表示
  const handleUpgradeRequired = useCallback((feature: string, requiredPlan: "BASIC" | "PREMIUM") => {
    const planName = requiredPlan === "BASIC" ? "Basicプラン" : "Premiumプラン";
    toast(`${feature}は${planName}で利用できます`, {
      action: {
        label: "アップグレード",
        onClick: () => { window.location.href = "/settings/billing"; },
      },
    });
  }, []);

  const handleExportPNG = () => {
    if (!limits.canExport) { handleUpgradeRequired("エクスポート", "PREMIUM"); return; }
    if (canvasRef.current) { exportToPNG(canvasRef.current, boardTitle); toast.success("PNGとしてエクスポートしました"); }
    setShowExportMenu(false);
  };

  const handleExportJPG = () => {
    if (!limits.canExport) { handleUpgradeRequired("エクスポート", "PREMIUM"); return; }
    if (canvasRef.current) { exportToJPG(canvasRef.current, boardTitle); toast.success("JPGとしてエクスポートしました"); }
    setShowExportMenu(false);
  };

  const handleExportPDF = async () => {
    if (!limits.canExport) { handleUpgradeRequired("エクスポート", "PREMIUM"); return; }
    if (canvasRef.current) {
      try { await exportToPDF(canvasRef.current, boardTitle); toast.success("PDFとしてエクスポートしました"); }
      catch { toast.error("PDFエクスポートに失敗しました"); }
    }
    setShowExportMenu(false);
  };

  const handleExportSVG = () => {
    if (!limits.canExport) { handleUpgradeRequired("エクスポート", "PREMIUM"); return; }
    try { exportToSVG(objects, 2000, 1500, boardTitle); toast.success("SVGとしてエクスポートしました"); }
    catch { toast.error("SVGエクスポートに失敗しました"); }
    setShowExportMenu(false);
  };

  const handleApplyTemplate = useCallback((templateObjects: WhiteboardObject[]) => {
    const now = Date.now();
    const stamped = templateObjects.map((o) => ({ ...o, updatedAt: now }));
    handleObjectsChange((prev) => [...prev, ...stamped]);
    if (effectiveSocket) {
      stamped.forEach((obj) => {
        effectiveSocket.emit("object-create", { boardId, object: obj });
      });
    }
    toast.success("テンプレートを適用しました");
  }, [effectiveSocket, boardId, handleObjectsChange]);

  const handleAddComment = useCallback((objectId: string, text: string, x: number, y: number) => {
    const newComment: Comment = {
      id: `${Date.now()}-${Math.random()}`,
      objectId, userId, userName, text, x, y,
      createdAt: Date.now(),
      resolved: false,
    };
    setComments((prev) => [...prev, newComment]);
    toast.success("コメントを追加しました");
  }, [userId, userName]);

  const handleResolveComment = useCallback((commentId: string) => {
    setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, resolved: true } : c)));
    toast.success("コメントを解決済みにしました");
  }, []);

  const handleDeleteComment = useCallback((commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    toast.success("コメントを削除しました");
  }, []);

  const handleSelectObject = useCallback((id: string) => setSelectedObjectIds([id]), []);

  const handleToggleLock = useCallback((id: string) => {
    handleObjectsChange((prev) => prev.map((obj) => (obj.id === id ? { ...obj, locked: !obj.locked } : obj)));
  }, [handleObjectsChange]);

  const handleToggleVisibility = useCallback((id: string) => {
    handleObjectsChange((prev) =>
      prev.map((obj) => (obj.id === id ? { ...obj, hidden: !(obj.hidden ?? false) } : obj))
    );
  }, [handleObjectsChange]);

  const handleDeleteObject = useCallback((id: string) => {
    handleObjectsChange((prev) => prev.filter((obj) => obj.id !== id));
    if (effectiveSocket) {
      effectiveSocket.emit("object-delete", { boardId, objectId: id });
    }
  }, [effectiveSocket, boardId, handleObjectsChange]);

  const handleMoveUp = useCallback((id: string) => {
    handleObjectsChange((prev) => {
      const index = prev.findIndex((obj) => obj.id === id);
      if (index === -1 || index === prev.length - 1) return prev;
      const newObjects = [...prev];
      newObjects[index] = { ...prev[index + 1], layer: index };
      newObjects[index + 1] = { ...prev[index], layer: index + 1 };
      return newObjects;
    });
  }, [handleObjectsChange]);

  const handleMoveDown = useCallback((id: string) => {
    handleObjectsChange((prev) => {
      const index = prev.findIndex((obj) => obj.id === id);
      if (index === -1 || index === 0) return prev;
      const newObjects = [...prev];
      newObjects[index] = { ...prev[index - 1], layer: index };
      newObjects[index - 1] = { ...prev[index], layer: index - 1 };
      return newObjects;
    });
  }, [handleObjectsChange]);

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      const result = await updateBoard({
        id: boardId,
        isPublic: settingsIsPublic,
        publicRole: settingsPublicRole,
      });
      if (result.success) {
        toast.success("公開設定を保存しました");
        setShowSettings(false);
      } else {
        toast.error(typeof result.error === "string" ? result.error : result.error.message);
      }
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleJoinBoard = async () => {
    setIsJoining(true);
    try {
      const result = await joinPublicBoardAction(boardId);
      if (result.success) {
        toast.success("編集者として参加しました");
        router.refresh();
      } else {
        toast.error(typeof result.error === "string" ? result.error : result.error.message);
        setIsJoining(false);
      }
    } catch {
      toast.error("参加に失敗しました");
      setIsJoining(false);
    }
  };

  const handleViewportChange = useCallback((x: number, y: number) => {
    setViewportX(x);
    setViewportY(y);
    const mainElement = document.querySelector("main");
    if (mainElement) {
      mainElement.scrollLeft = x * zoom;
      mainElement.scrollTop = y * zoom;
    }
  }, [zoom]);

  return (
    <div className="h-screen flex flex-col">
      {/* ヘッダー */}
      <header className="border-b bg-white">
        <div className="flex justify-between items-center p-4">
          <div className="flex items-center gap-4">
            <Link href="/boards" className="p-2 hover:bg-gray-100 rounded" title="ボード一覧に戻る">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-xl font-bold">{boardTitle}</h1>
              {boardDescription && (
                <p className="text-sm text-muted-foreground">{boardDescription}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* 閲覧モード表示 */}
            {!canEdit && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
                <Eye size={12} />
                閲覧のみ
              </span>
            )}

            {/* オーナー設定ボタン */}
            {isOwner && (
              <div className="relative">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`flex items-center gap-1 px-3 py-2 rounded text-sm ${showSettings ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`}
                  title="公開設定"
                >
                  <Globe size={16} />
                  {settingsIsPublic ? "公開中" : "非公開"}
                </button>
                {showSettings && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-lg shadow-xl z-20 p-4 space-y-4">
                    <p className="font-semibold text-sm">公開設定</p>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsIsPublic}
                        onChange={(e) => setSettingsIsPublic(e.target.checked)}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">ログインユーザーに公開する</span>
                    </label>
                    {settingsIsPublic && (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">公開ユーザーの権限</p>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="publicRole"
                            value="viewer"
                            checked={settingsPublicRole === "viewer"}
                            onChange={() => setSettingsPublicRole("viewer")}
                          />
                          <span className="text-sm">閲覧のみ</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="publicRole"
                            value="editor"
                            checked={settingsPublicRole === "editor"}
                            onChange={() => setSettingsPublicRole("editor")}
                          />
                          <span className="text-sm">編集可能（参加ボタンで参加）</span>
                        </label>
                      </div>
                    )}
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={handleSaveSettings}
                        disabled={isSavingSettings}
                        className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                        {isSavingSettings ? "保存中..." : "保存"}
                      </button>
                      <button
                        onClick={() => setShowSettings(false)}
                        className="px-3 py-1.5 text-sm rounded hover:bg-gray-100"
                      >
                        キャンセル
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* オンラインユーザー */}
            <OnlineUsers users={onlineUsers} currentUserId={userId} />

            {/* 接続状態 */}
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`}
                title={isConnected ? "接続中" : "切断"}
              />
              <span className="text-sm text-muted-foreground">
                {isConnected ? "接続中" : "切断"}
              </span>
            </div>

            <div className="flex gap-2">
              {/* Undo / Redo / Clear */}
              <button onClick={handleUndo} disabled={!canEdit || historyIndex <= 0}
                className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed" title="元に戻す">
                <Undo size={20} />
              </button>
              <button onClick={handleRedo} disabled={!canEdit || historyIndex >= history.length - 1}
                className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed" title="やり直し">
                <Redo size={20} />
              </button>
              <button onClick={handleClearAll} disabled={!canEdit} className="p-2 hover:bg-gray-100 rounded text-red-600 disabled:opacity-30 disabled:cursor-not-allowed" title="すべてクリア">
                <Trash2 size={20} />
              </button>

              <div className="border-l mx-2" />

              {/* ズーム */}
              <button onClick={handleZoomOut} className="p-2 hover:bg-gray-100 rounded" title="ズームアウト">
                <ZoomOut size={20} />
              </button>
              <button onClick={handleZoomReset} className="px-3 py-2 hover:bg-gray-100 rounded text-sm" title="ズームリセット">
                {Math.round(zoom * 100)}%
              </button>
              <button onClick={handleZoomIn} className="p-2 hover:bg-gray-100 rounded" title="ズームイン">
                <ZoomIn size={20} />
              </button>

              <div className="border-l mx-2" />

              {/* グリッド */}
              <button onClick={() => setShowGrid(!showGrid)}
                className={`p-2 rounded ${showGrid ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`} title="グリッド表示">
                <Grid size={20} />
              </button>

              {/* レイヤー */}
              <button onClick={() => setShowLayers(!showLayers)}
                className={`p-2 rounded ${showLayers ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`} title="レイヤーパネル">
                <Layers size={20} />
              </button>

              {/* テンプレート: Basic+ */}
              {limits.canUseTemplates ? (
                <TemplatesPanel userId={userId} onApplyTemplate={handleApplyTemplate} />
              ) : (
                <div className="relative">
                  <button
                    onClick={() => handleUpgradeRequired("テンプレート", "BASIC")}
                    className="p-2 hover:bg-gray-100 rounded opacity-60"
                    title="テンプレート (Basicプランで利用可)"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                      <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                    </svg>
                  </button>
                  <Lock size={10} className="absolute top-1 right-1 text-amber-500" />
                </div>
              )}

              <div className="border-l mx-2" />

              {/* エクスポート: Premium */}
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className={`p-2 hover:bg-gray-100 rounded ${!limits.canExport ? "opacity-60" : ""}`}
                  title={limits.canExport ? "エクスポート" : "エクスポート (Premiumプランで利用可)"}
                >
                  <Download size={20} />
                </button>
                {!limits.canExport && (
                  <Lock size={10} className="absolute top-1 right-1 text-amber-500" />
                )}
                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-52 bg-white border rounded-lg shadow-lg z-10">
                    {(["PNG", "JPG", "PDF", "SVG"] as const).map((fmt) => {
                      const handlers = {
                        PNG: handleExportPNG,
                        JPG: handleExportJPG,
                        PDF: handleExportPDF,
                        SVG: handleExportSVG,
                      };
                      return (
                        <button key={fmt} onClick={handlers[fmt]}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center justify-between first:rounded-t-lg last:rounded-b-lg">
                          <span>{fmt}形式でエクスポート</span>
                          {!limits.canExport && <Lock size={12} className="text-amber-500" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              {/* チャット: Premium */}
              <div className="relative">
                <button
                  onClick={() => limits.canChat ? setShowChat(!showChat) : handleUpgradeRequired("チャット", "PREMIUM")}
                  className={`p-2 rounded ${showChat && limits.canChat ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"} ${!limits.canChat ? "opacity-60" : ""}`}
                  title={limits.canChat ? "チャット" : "チャット (Premiumプランで利用可)"}
                >
                  <MessageCircle size={20} />
                </button>
                {!limits.canChat && <Lock size={10} className="absolute top-1 right-1 text-amber-500" />}
              </div>

              {/* 投票: Premium */}
              <div className="relative">
                <button
                  onClick={() => limits.canPoll ? setShowPollPanel(true) : handleUpgradeRequired("投票", "PREMIUM")}
                  className={`p-2 hover:bg-gray-100 rounded ${!limits.canPoll ? "opacity-60" : ""}`}
                  title={limits.canPoll ? "投票を作成" : "投票 (Premiumプランで利用可)"}
                >
                  <BarChart3 size={20} />
                </button>
                {!limits.canPoll && <Lock size={10} className="absolute top-1 right-1 text-amber-500" />}
              </div>
            </div>

            {/* Google Drive: Premium */}
            {limits.canUseDrive ? (
              <DriveDialog boardId={boardId} mode="save">
                <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                  <Cloud size={16} />
                  Google Drive
                </button>
              </DriveDialog>
            ) : (
              <button
                onClick={() => handleUpgradeRequired("Google Drive連携", "PREMIUM")}
                className="flex items-center gap-2 px-4 py-2 bg-green-600/50 text-white rounded cursor-pointer"
                title="Google Drive連携 (Premiumプランで利用可)"
              >
                <Cloud size={16} />
                Google Drive
                <Lock size={12} />
              </button>
            )}

            {canEdit && (
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                <Save size={16} />
                {isSaving ? "保存中..." : "保存"}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ツールバー: 編集権限があるときのみ表示 */}
      {canEdit && (
        <Toolbar
          tool={tool}
          onToolChange={setTool}
          toolSettings={toolSettings}
          onToolSettingsChange={setToolSettings}
          onImageUpload={handleImageUpload}
        />
      )}

      {/* 参加バナー: 公開ボードで編集権限があるが未参加のユーザー向け */}
      {canJoinAsEditor && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex items-center justify-between">
          <p className="text-sm text-blue-700">
            このボードは編集参加が可能です。参加すると編集できるようになります。
          </p>
          <button
            onClick={handleJoinBoard}
            disabled={isJoining}
            className="ml-4 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 shrink-0"
          >
            {isJoining ? "参加中..." : "参加して編集"}
          </button>
        </div>
      )}

      {/* キャンバス */}
      <main className="flex-1 overflow-auto bg-gray-100 p-4 relative">
        <div
          className="flex justify-center"
          style={{ transform: `scale(${zoom})`, transformOrigin: "top center", transition: "transform 0.2s" }}
        >
          <WhiteboardCanvas
            ref={canvasRef}
            boardId={boardId}
            userId={userId}
            userName={userName}
            socket={effectiveSocket}
            tool={tool}
            toolSettings={toolSettings}
            initialObjects={objects}
            onObjectsChange={handleObjectsChange}
            onUndo={handleUndo}
            onRedo={handleRedo}
            showGrid={showGrid}
            selectedObjectIds={selectedObjectIds}
            onSelectionChange={setSelectedObjectIds}
            readOnly={!canEdit}
            addObjectRef={addObjectRef}
          />
        </div>

        {/* ミニマップ: Premium のみ */}
        {limits.canUseMinimap && (
          <Minimap
            objects={objects}
            canvasWidth={1920}
            canvasHeight={1080}
            viewportX={viewportX}
            viewportY={viewportY}
            viewportWidth={800}
            viewportHeight={600}
            zoom={zoom}
            onViewportChange={handleViewportChange}
          />
        )}

        {/* レイヤーパネル */}
        {showLayers && (
          <LayersPanel
            objects={objects}
            selectedIds={selectedObjectIds}
            onSelectObject={handleSelectObject}
            onToggleLock={handleToggleLock}
            onToggleVisibility={handleToggleVisibility}
            onDeleteObject={handleDeleteObject}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
          />
        )}

        {/* コメントパネル: Basic+ のみ */}
        {limits.canUseComments && (
          <CommentsPanel
            comments={comments}
            onAddComment={handleAddComment}
            onResolveComment={handleResolveComment}
            onDeleteComment={handleDeleteComment}
          />
        )}
      </main>

      {/* チャットパネル: Premium のみ */}
      {limits.canChat && showChat && (
        <ChatPanel
          boardId={boardId}
          userId={userId}
          userName={userName}
          socket={effectiveSocket}
          onClose={() => setShowChat(false)}
        />
      )}

      {/* 投票作成パネル: Premium のみ */}
      {limits.canPoll && showPollPanel && (
        <PollPanel
          boardId={boardId}
          onClose={() => setShowPollPanel(false)}
          onPollCreated={(pollId) => {
            setActivePollId(pollId);
            setShowPollPanel(false);
          }}
        />
      )}

      {/* 投票結果パネル: Premium のみ */}
      {limits.canPoll && activePollId && (
        <PollResults
          pollId={activePollId}
          onClose={() => setActivePollId(null)}
        />
      )}
    </div>
  );
}
