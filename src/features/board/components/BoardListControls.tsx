"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export type FilterValue = "all" | "owned" | "shared" | "public" | "private";
export type SortValue =
  | "updatedAt_desc"
  | "updatedAt_asc"
  | "createdAt_desc"
  | "createdAt_asc"
  | "title_asc"
  | "title_desc";

interface BoardListControlsProps {
  filter: FilterValue;
  sort: SortValue;
}

const FILTER_OPTIONS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "すべて" },
  { value: "owned", label: "自分が作成" },
  { value: "shared", label: "共有済み" },
  { value: "public", label: "公開中" },
  { value: "private", label: "非公開" },
];

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "updatedAt_desc", label: "更新日: 新しい順" },
  { value: "updatedAt_asc", label: "更新日: 古い順" },
  { value: "createdAt_desc", label: "作成日: 新しい順" },
  { value: "createdAt_asc", label: "作成日: 古い順" },
  { value: "title_asc", label: "タイトル: A→Z" },
  { value: "title_desc", label: "タイトル: Z→A" },
];

export function BoardListControls({ filter, sort }: BoardListControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(key, value);
      params.delete("page"); // フィルタ/ソート変更時は1ページ目に戻す
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  return (
    <div className="flex items-center gap-3">
      <select
        value={filter}
        onChange={(e) => updateParam("filter", e.target.value)}
        className="text-sm border rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary"
        aria-label="フィルター"
      >
        {FILTER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <select
        value={sort}
        onChange={(e) => updateParam("sort", e.target.value)}
        className="text-sm border rounded-md px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-primary"
        aria-label="並び替え"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
