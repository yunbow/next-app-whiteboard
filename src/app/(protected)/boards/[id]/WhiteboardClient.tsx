"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { 
  ArrowLeft, Users, Save, Undo, Redo, Trash2, 
  Download, ZoomIn, ZoomOut, Grid, Layers, MessageSquare, Cloud, MessageCircle, ThumbsUp, BarChart3
} from "lucide-react";
import { useSocket } from "@/features/whiteboard/hooks/useSocket";
import { useAutoSave } from "@/features/whiteboard/hooks/useAutoSave";
import { WhiteboardCanvas } from "@/features/whiteboard/components/WhiteboardCanvas";
import { Toolbar } from "@/features/whiteboard/components/Toolbar";
import { Minimap } from "@/features/whiteboard/components/Minimap";
import { LayersPanel } from "@/features/whiteboard/components/LayersPanel";
import { CommentsPanel } from "@/features/whiteboard/components/CommentsPanel";
import { TemplatesPanel } from "@/features/whiteboard/components/TemplatesPanel";
import { DriveDialog } from "@/features/board/components/DriveDialog";
import { ChatPanel } from "@/features/chat/components/ChatPanel";
import { PollPanel } from "@/features/chat/components/PollPanel";
import { PollResults } from "@/features/chat/components/PollResults";
import type { Tool, ToolSettings, WhiteboardObject, Comment } from "@/features/whiteboard/types";
import { saveBoardObjectsAction } from "@/features/board/server/board-actions";
import { exportToPNG, exportToJPG, exportToPDF, exportToSVG } from "@/features/whiteboard/utils/export";
import { toast } from "sonner";

interface WhiteboardClientProps {
  boardId: string;
  boardTitle: string;
  boardDescription: string | null;
  userId: string;
  userName: string;
  initialObjects: any[];
}

export function WhiteboardClient({
  boardId,
  boardTitle,
  boardDescription,
  userId,
  userName,
  initialObjects,
}: WhiteboardClientProps) {
  const { socket, isConnected } = useSocket();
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
  const [activeUsers, setActiveUsers] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [showLayers, setShowLayers] = useState(false);
  const [selectedObjectIds, setSelectedObjectIds] = useState<string[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [viewportX, setViewportX] = useState(0);
  const [viewportY, setViewportY] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // チャット・投票
  const [showChat, setShowChat] = useState(false);
  const [showPollPanel, setShowPollPanel] = useState(false);
  const [activePollId, setActivePollId] = useState<string | null>(null);
  
  // 履歴管理（初期オブジェクトがあれば履歴の最初に入れる）
  const [history, setHistory] = useState<WhiteboardObject[][]>(() =>
    objects.length > 0 ? [objects] : []
  );
  const [historyIndex, setHistoryIndex] = useState(objects.length > 0 ? 0 : -1);
  const isUndoRedoRef = useRef(false);

  // 自動保存
  const handleAutoSave = useCallback(async () => {
    if (objects.length === 0) return;
    
    try {
      await saveBoardObjectsAction(boardId, objects);
      console.log("Auto-saved");
    } catch (error) {
      console.error("Auto-save failed:", error);
    }
  }, [boardId, objects]);

  useAutoSave(handleAutoSave, 30000); // 30秒ごとに自動保存

  useEffect(() => {
    if (!socket) return;
    // 参照を変数にキャプチャ（handler 解除は同じ関数参照である必要がある）。
    const onUsersList = (users: any[]) => setActiveUsers(users.length);
    const onUserJoined = () => setActiveUsers((prev) => prev + 1);
    const onUserLeft = () => setActiveUsers((prev) => Math.max(1, prev - 1));
    socket.on("users-list", onUsersList);
    socket.on("user-joined", onUserJoined);
    socket.on("user-left", onUserLeft);
    // Cleanup: socket が再生成されても古いリスナが残り続けないよう off する。
    // 旧実装はこの cleanup が無くリスナが多重登録されて activeUsers が過剰に加算される原因になっていた。
    return () => {
      socket.off("users-list", onUsersList);
      socket.off("user-joined", onUserJoined);
      socket.off("user-left", onUserLeft);
    };
  }, [socket]);

  // 書き込み経路の単一エントリポイント。
  // 配列を直接渡しても、prev を受け取って次の配列を返す関数形式で渡しても受理する。
  // 全ての mutation（ボタン操作・Canvas からのコールバック・画像追加など）をここに集約することで、
  // 履歴への push が構造的に強制される。旧実装は各 handler が setObjects を直に呼んで履歴をバイパスしていた。
  //
  // 参照一致で変更判定する（旧 JSON.stringify 比較は描画毎の hot path で O(n) シリアライズを発生させていた）。
  // 呼び出し側は「変更した場合は新しい配列を返す／変更しない場合は prev を返す」規約を守る。
  const handleObjectsChange = useCallback(
    (
      next:
        | WhiteboardObject[]
        | ((prev: WhiteboardObject[]) => WhiteboardObject[])
    ) => {
      setObjects((prevObjects) => {
        const newObjects =
          typeof next === "function" ? next(prevObjects) : next;

        // 参照が同じ = 変更なし。undo/redo 経路でも履歴 push は不要。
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
      // handleObjectsChange 経由にすることで undo で元に戻せる。
      handleObjectsChange([]);
      if (socket) {
        objects.forEach((obj) => {
          socket.emit("object-delete", { boardId, objectId: obj.id });
        });
      }
    }
  }, [objects, socket, boardId, handleObjectsChange]);

  // 他の handler と一貫して useCallback でメモ化。
  // 子コンポーネント（ボタン等）に props として渡された場合の無駄な再レンダー / memo 破壊を防ぐ。
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const result = await saveBoardObjectsAction(boardId, objects);
      if (result.success) {
        toast.success("保存しました");
      } else {
        toast.error(typeof result.error === "string" ? result.error : result.error.message);
      }
    } catch (error) {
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

      // 画像をBase64に変換
      const reader = new FileReader();
      reader.onload = (event) => {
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
            url: event.target?.result as string,
            layer: 0,
            locked: false,
            createdBy: userId,
            createdAt: now,
            updatedAt: now,
          };

          handleObjectsChange((prev) => [...prev, newObject]);
          if (socket) {
            socket.emit("object-create", { boardId, object: newObject });
          }
          toast.success("画像を追加しました");
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }, [boardId, socket, userId, handleObjectsChange]);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.1, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.1, 0.1));
  };

  const handleZoomReset = () => {
    setZoom(1);
  };

  const handleExportPNG = () => {
    if (canvasRef.current) {
      exportToPNG(canvasRef.current, boardTitle);
      toast.success("PNGとしてエクスポートしました");
    }
    setShowExportMenu(false);
  };

  const handleExportJPG = () => {
    if (canvasRef.current) {
      exportToJPG(canvasRef.current, boardTitle);
      toast.success("JPGとしてエクスポートしました");
    }
    setShowExportMenu(false);
  };

  const handleExportPDF = async () => {
    if (canvasRef.current) {
      try {
        await exportToPDF(canvasRef.current, boardTitle);
        toast.success("PDFとしてエクスポートしました");
      } catch (error) {
        toast.error("PDFエクスポートに失敗しました");
      }
    }
    setShowExportMenu(false);
  };

  const handleExportSVG = () => {
    try {
      exportToSVG(objects, 2000, 1500, boardTitle);
      toast.success("SVGとしてエクスポートしました");
    } catch (error) {
      toast.error("SVGエクスポートに失敗しました");
    }
    setShowExportMenu(false);
  };

  const handleApplyTemplate = useCallback((templateObjects: WhiteboardObject[]) => {
    // テンプレートから流し込むオブジェクトに updatedAt をスタンプ。
    // LWW の判定が壊れないよう、既存/他ユーザー由来のオブジェクトより「今」であることを保証する。
    const now = Date.now();
    const stamped = templateObjects.map((o) => ({ ...o, updatedAt: now }));
    handleObjectsChange((prev) => [...prev, ...stamped]);
    if (socket) {
      stamped.forEach((obj) => {
        socket.emit("object-create", { boardId, object: obj });
      });
    }
    toast.success("テンプレートを適用しました");
  }, [socket, boardId, handleObjectsChange]);

  const handleAddComment = useCallback((objectId: string, text: string, x: number, y: number) => {
    const newComment: Comment = {
      id: `${Date.now()}-${Math.random()}`,
      objectId,
      userId,
      userName,
      text,
      x,
      y,
      createdAt: Date.now(),
      resolved: false,
    };
    setComments((prev) => [...prev, newComment]);
    toast.success("コメントを追加しました");
  }, [userId, userName]);

  const handleResolveComment = useCallback((commentId: string) => {
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, resolved: true } : c))
    );
    toast.success("コメントを解決済みにしました");
  }, []);

  const handleDeleteComment = useCallback((commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    toast.success("コメントを削除しました");
  }, []);

  const handleSelectObject = useCallback((id: string) => {
    setSelectedObjectIds([id]);
  }, []);

  const handleToggleLock = useCallback((id: string) => {
    handleObjectsChange((prev) =>
      prev.map((obj) => (obj.id === id ? { ...obj, locked: !obj.locked } : obj))
    );
  }, [handleObjectsChange]);

  // lock とは別の意味（編集不可 vs 描画しない）。hidden フラグを独立させた。
  // undefined は未設定 = 表示として扱う。
  const handleToggleVisibility = useCallback((id: string) => {
    handleObjectsChange((prev) =>
      prev.map((obj) =>
        obj.id === id ? { ...obj, hidden: !(obj.hidden ?? false) } : obj
      )
    );
  }, [handleObjectsChange]);

  const handleDeleteObject = useCallback((id: string) => {
    handleObjectsChange((prev) => prev.filter((obj) => obj.id !== id));
    if (socket) {
      socket.emit("object-delete", { boardId, objectId: id });
    }
  }, [socket, boardId, handleObjectsChange]);

  // Move は各要素の layer 値も更新するため、既存オブジェクトの mutation ではなく
  // スプレッドで新オブジェクトを作る（history に入れた古い配列を汚染しない）。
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

  const handleViewportChange = useCallback((x: number, y: number) => {
    setViewportX(x);
    setViewportY(y);
    // スクロール位置を更新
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
            <Link
              href="/boards"
              className="p-2 hover:bg-gray-100 rounded"
              title="ボード一覧に戻る"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-xl font-bold">{boardTitle}</h1>
              {boardDescription && (
                <p className="text-sm text-muted-foreground">
                  {boardDescription}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users size={16} />
              <span>{activeUsers} 人が編集中</span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected ? "bg-green-500" : "bg-red-500"
                }`}
                title={isConnected ? "接続中" : "切断"}
              />
              <span className="text-sm text-muted-foreground">
                {isConnected ? "接続中" : "切断"}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                title="元に戻す (Ctrl+Z)"
              >
                <Undo size={20} />
              </button>
              <button
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="p-2 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                title="やり直し (Ctrl+Shift+Z)"
              >
                <Redo size={20} />
              </button>
              <button
                onClick={handleClearAll}
                className="p-2 hover:bg-gray-100 rounded text-red-600"
                title="すべてクリア"
              >
                <Trash2 size={20} />
              </button>
              <div className="border-l mx-2" />
              <button
                onClick={handleZoomOut}
                className="p-2 hover:bg-gray-100 rounded"
                title="ズームアウト"
              >
                <ZoomOut size={20} />
              </button>
              <button
                onClick={handleZoomReset}
                className="px-3 py-2 hover:bg-gray-100 rounded text-sm"
                title="ズームリセット"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                onClick={handleZoomIn}
                className="p-2 hover:bg-gray-100 rounded"
                title="ズームイン"
              >
                <ZoomIn size={20} />
              </button>
              <div className="border-l mx-2" />
              <button
                onClick={() => setShowGrid(!showGrid)}
                className={`p-2 rounded ${showGrid ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`}
                title="グリッド表示"
              >
                <Grid size={20} />
              </button>
              <button
                onClick={() => setShowLayers(!showLayers)}
                className={`p-2 rounded ${showLayers ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`}
                title="レイヤーパネル"
              >
                <Layers size={20} />
              </button>
              <TemplatesPanel userId={userId} onApplyTemplate={handleApplyTemplate} />
              <div className="border-l mx-2" />
              <div className="relative">
                <button
                  onClick={() => setShowExportMenu(!showExportMenu)}
                  className="p-2 hover:bg-gray-100 rounded"
                  title="エクスポート"
                >
                  <Download size={20} />
                </button>
                {showExportMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg z-10">
                    <button
                      onClick={handleExportPNG}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 rounded-t-lg"
                    >
                      PNG形式でエクスポート
                    </button>
                    <button
                      onClick={handleExportJPG}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100"
                    >
                      JPG形式でエクスポート
                    </button>
                    <button
                      onClick={handleExportPDF}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100"
                    >
                      PDF形式でエクスポート
                    </button>
                    <button
                      onClick={handleExportSVG}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100 rounded-b-lg"
                    >
                      SVG形式でエクスポート
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowChat(!showChat)}
                className={`p-2 rounded ${showChat ? "bg-blue-100 text-blue-600" : "hover:bg-gray-100"}`}
                title="チャット"
              >
                <MessageCircle size={20} />
              </button>
              <button
                onClick={() => setShowPollPanel(true)}
                className="p-2 hover:bg-gray-100 rounded"
                title="投票を作成"
              >
                <BarChart3 size={20} />
              </button>
            </div>
            <DriveDialog boardId={boardId} mode="save">
              <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                <Cloud size={16} />
                Google Drive
              </button>
            </DriveDialog>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              <Save size={16} />
              {isSaving ? "保存中..." : "保存"}
            </button>
          </div>
        </div>
      </header>

      {/* ツールバー */}
      <Toolbar
        tool={tool}
        onToolChange={setTool}
        toolSettings={toolSettings}
        onToolSettingsChange={setToolSettings}
        onImageUpload={handleImageUpload}
      />

      {/* キャンバス */}
      <main className="flex-1 overflow-auto bg-gray-100 p-4 relative">
        <div 
          className="flex justify-center"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "top center",
            transition: "transform 0.2s",
          }}
        >
          <WhiteboardCanvas
            ref={canvasRef}
            boardId={boardId}
            userId={userId}
            userName={userName}
            socket={socket}
            tool={tool}
            toolSettings={toolSettings}
            initialObjects={objects}
            onObjectsChange={handleObjectsChange}
            onUndo={handleUndo}
            onRedo={handleRedo}
            showGrid={showGrid}
            selectedObjectIds={selectedObjectIds}
            onSelectionChange={setSelectedObjectIds}
          />
        </div>

        {/* ミニマップ */}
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

        {/* コメントパネル */}
        <CommentsPanel
          comments={comments}
          onAddComment={handleAddComment}
          onResolveComment={handleResolveComment}
          onDeleteComment={handleDeleteComment}
        />
      </main>

      {/* チャットパネル */}
      {showChat && (
        <ChatPanel
          boardId={boardId}
          userId={userId}
          userName={userName}
          socket={socket}
          onClose={() => setShowChat(false)}
        />
      )}

      {/* 投票作成パネル */}
      {showPollPanel && (
        <PollPanel
          boardId={boardId}
          onClose={() => setShowPollPanel(false)}
          onPollCreated={(pollId) => {
            setActivePollId(pollId);
            setShowPollPanel(false);
          }}
        />
      )}

      {/* 投票結果パネル */}
      {activePollId && (
        <PollResults
          pollId={activePollId}
          onClose={() => setActivePollId(null)}
        />
      )}
    </div>
  );
}
