"use client";

import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormErrorProps {
  message?: string;
  id?: string;
  className?: string;
}

/**
 * 統一されたフォームエラーメッセージコンポーネント
 */
export function FormError({ message, id, className }: FormErrorProps) {
  if (!message) return null;

  return (
    <div
      id={id}
      role="alert"
      className={cn(
        "flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md",
        className
      )}
    >
      <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
