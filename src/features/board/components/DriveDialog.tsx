"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Cloud, Loader2, Upload, Download, Trash2 } from "lucide-react";
import {
  saveBoardToDrive,
  loadBoardFromDrive,
  getDriveFileList,
  deleteDriveFile,
} from "../server/drive-actions";

interface DriveDialogProps {
  boardId?: string;
  mode: "save" | "load";
  children?: React.ReactNode;
}

export function DriveDialog({ boardId, mode, children }: DriveDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filename, setFilename] = useState("");
  const [files, setFiles] = useState<
    Array<{
      id: string;
      name: string;
      createdTime: string;
      modifiedTime: string;
      webViewLink: string;
    }>
  >([]);

  // ダイアログを開いたときにファイル一覧を取得（loadモードの場合）
  const handleOpenChange = async (isOpen: boolean) => {
    setOpen(isOpen);

    if (isOpen && mode === "load") {
      setLoading(true);
      try {
        const result = await getDriveFileList();
        if (result.success) {
          setFiles(result.data);
        } else {
          const msg = typeof result.error === "string" ? result.error : result.error.message;
          toast.error(msg || "ファイル一覧の取得に失敗しました");
        }
      } catch (error) {
        toast.error("ファイル一覧の取得に失敗しました");
      } finally {
        setLoading(false);
      }
    }
  };

  // Google Driveに保存
  const handleSave = async () => {
    if (!boardId) {
      toast.error("ボードIDが指定されていません");
      return;
    }

    if (!filename.trim()) {
      toast.error("ファイル名を入力してください");
      return;
    }

    setLoading(true);
    try {
      const result = await saveBoardToDrive(boardId, filename);

      if (result.success) {
        toast.success("Google Driveに保存しました");
        setOpen(false);
        setFilename("");
      } else {
        const msg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(msg || "保存に失敗しました");
      }
    } catch (error) {
      toast.error("保存に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  // Google Driveから読み込み
  const handleLoad = async (fileId: string) => {
    setLoading(true);
    try {
      const result = await loadBoardFromDrive(fileId);

      if (result.success) {
        toast.success("Google Driveから読み込みました");
        setOpen(false);
        router.push(`/boards/${result.data.boardId}`);
      } else {
        const msg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(msg || "読み込みに失敗しました");
      }
    } catch (error) {
      toast.error("読み込みに失敗しました");
    } finally {
      setLoading(false);
    }
  };

  // ファイルを削除
  const handleDelete = async (fileId: string) => {
    if (!confirm("このファイルを削除しますか？")) {
      return;
    }

    setLoading(true);
    try {
      const result = await deleteDriveFile(fileId);

      if (result.success) {
        toast.success("ファイルを削除しました");
        // ファイル一覧を再取得
        const listResult = await getDriveFileList();
        if (listResult.success && listResult.data) {
          setFiles(listResult.data);
        }
      } else {
        const msg = typeof result.error === "string" ? result.error : result.error.message;
        toast.error(msg || "削除に失敗しました");
      }
    } catch (error) {
      toast.error("削除に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm">
            <Cloud className="mr-2 h-4 w-4" />
            {mode === "save" ? "Google Driveに保存" : "Google Driveから読み込み"}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "save" ? "Google Driveに保存" : "Google Driveから読み込み"}
          </DialogTitle>
          <DialogDescription>
            {mode === "save"
              ? "ボードをGoogle Driveに保存します"
              : "Google Driveからボードを読み込みます"}
          </DialogDescription>
        </DialogHeader>

        {mode === "save" ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="filename">ファイル名</Label>
              <Input
                id="filename"
                placeholder="例: マイボード.json"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                disabled={loading}
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={loading || !filename.trim()}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  保存
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : files.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                保存されたファイルがありません
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        更新: {new Date(file.modifiedTime).toLocaleString("ja-JP")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleLoad(file.id)}
                        disabled={loading}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(file.id)}
                        disabled={loading}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
