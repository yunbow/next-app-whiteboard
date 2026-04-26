"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";
import { useTranslations } from "@/lib/i18n";

interface BoardFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  visibility?: string;
  onVisibilityChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
}

export function BoardFilters({
  search,
  onSearchChange,
  visibility,
  onVisibilityChange,
  sortBy,
  onSortChange,
}: BoardFiltersProps) {
  const { t } = useTranslations();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder={t("common.search")}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select value={visibility || "all"} onValueChange={onVisibilityChange}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder={t("board.allVisibility")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("board.allVisibility")}</SelectItem>
          <SelectItem value="public">{t("board.public")}</SelectItem>
          <SelectItem value="private">{t("board.private")}</SelectItem>
        </SelectContent>
      </Select>

      <Select value={sortBy} onValueChange={onSortChange}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder={t("common.sortBy")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="latest">{t("common.latest")}</SelectItem>
          <SelectItem value="oldest">{t("common.oldest")}</SelectItem>
          <SelectItem value="name">{t("board.name")}</SelectItem>
          <SelectItem value="updated">{t("board.recentlyUpdated")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
