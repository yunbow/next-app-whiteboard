"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Check, X, Loader2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createCheckoutSessionAction,
  createPortalSessionAction,
} from "@/features/billing/server/billing-actions";
import { PLANS } from "@/lib/stripe/plans";
import { PLAN_LIMITS } from "@/lib/stripe/plan-limits";
import type { Plan } from "@prisma/client";

type Props = {
  currentPlan: Plan;
  stripeSubscriptionStatus: string | null;
};

const PLAN_BADGE_COLORS: Record<Plan, string> = {
  FREE: "bg-muted text-muted-foreground",
  BASIC: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  PREMIUM: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
};

const PLAN_BORDER_COLORS: Record<Plan, string> = {
  FREE: "border-border",
  BASIC: "border-blue-400",
  PREMIUM: "border-purple-400",
};

const COMPARISON_ROWS: { label: string; key: keyof typeof PLAN_LIMITS.FREE }[] = [
  { label: "リアルタイムコラボレーション", key: "canCollaborate" },
  { label: "コメント機能", key: "canUseComments" },
  { label: "テンプレート", key: "canUseTemplates" },
  { label: "チャット", key: "canChat" },
  { label: "投票・アンケート", key: "canPoll" },
  { label: "エクスポート (PNG/JPG/PDF/SVG)", key: "canExport" },
  { label: "Google Drive 連携", key: "canUseDrive" },
  { label: "ミニマップ", key: "canUseMinimap" },
];

export function BillingContent({ currentPlan, stripeSubscriptionStatus }: Props) {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState<Plan | "portal" | null>(null);

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("プランを変更しました。反映まで少々お待ちください。");
    }
  }, [searchParams]);

  const handleCheckout = async (targetPlan: "BASIC" | "PREMIUM") => {
    setLoading(targetPlan);
    try {
      const result = await createCheckoutSessionAction(targetPlan);
      if (result.success) {
        window.location.href = result.data.url;
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("エラーが発生しました");
    } finally {
      setLoading(null);
    }
  };

  const handlePortal = async () => {
    setLoading("portal");
    try {
      const result = await createPortalSessionAction();
      if (result.success) {
        window.location.href = result.data.url;
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("エラーが発生しました");
    } finally {
      setLoading(null);
    }
  };

  const isPaidUser = currentPlan !== "FREE";
  const isPastDue = stripeSubscriptionStatus === "past_due";

  return (
    <div className="max-w-4xl pb-8 space-y-10">
      {/* 現在のプラン */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">現在のプラン:</span>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${PLAN_BADGE_COLORS[currentPlan]}`}>
            {currentPlan}
          </span>
        </div>
        {isPastDue && (
          <span className="rounded-md bg-destructive/10 px-3 py-1 text-sm font-medium text-destructive">
            お支払いに問題があります
          </span>
        )}
      </div>

      {/* プランカード */}
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isUpgrade =
            (currentPlan === "FREE" && plan.id !== "FREE") ||
            (currentPlan === "BASIC" && plan.id === "PREMIUM");
          const limits = PLAN_LIMITS[plan.id];
          const maxBoards = limits.maxBoards === Infinity ? "無制限" : `${limits.maxBoards}枚`;

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-xl border-2 p-6 transition-shadow ${
                isCurrent
                  ? PLAN_BORDER_COLORS[plan.id]
                  : plan.highlight
                  ? "border-blue-300 shadow-md"
                  : "border-border"
              }`}
            >
              {/* バッジ類 */}
              {isCurrent && (
                <span className="absolute -top-3 left-4 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  現在のプラン
                </span>
              )}
              {!isCurrent && plan.highlight && (
                <span className="absolute -top-3 left-4 rounded-full bg-blue-500 px-3 py-0.5 text-xs font-semibold text-white">
                  おすすめ
                </span>
              )}

              {/* 名前・価格 */}
              <div className="mb-4">
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <div className="mt-1 flex items-baseline gap-1">
                  {plan.price === 0 ? (
                    <span className="text-3xl font-bold">無料</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold">¥{plan.price.toLocaleString()}</span>
                      <span className="text-sm text-muted-foreground">/ 月</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">ボード {maxBoards}</p>
              </div>

              {/* 機能リスト */}
              <ul className="mb-6 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>

              {/* アクションボタン */}
              {isCurrent ? (
                <Button variant="outline" disabled className="w-full">現在のプラン</Button>
              ) : !isPaidUser && plan.id !== "FREE" ? (
                <Button
                  className="w-full"
                  variant={plan.highlight ? "default" : "outline"}
                  onClick={() => handleCheckout(plan.id as "BASIC" | "PREMIUM")}
                  disabled={loading !== null}
                >
                  {loading === plan.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isUpgrade ? "アップグレード" : "ダウングレード"}
                </Button>
              ) : (
                <Button variant="ghost" disabled className="w-full text-muted-foreground">
                  {plan.id === "FREE" ? "—" : isUpgrade ? "ポータルで変更" : "ポータルで変更"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* 機能比較テーブル */}
      <div className="rounded-xl border overflow-hidden">
        <div className="bg-muted/50 px-6 py-3">
          <h3 className="font-semibold text-sm">機能比較</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-3 px-6 text-left font-medium text-muted-foreground">機能</th>
              {PLANS.map((p) => (
                <th key={p.id} className={`py-3 px-4 text-center font-semibold ${p.id === currentPlan ? "text-primary" : ""}`}>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b bg-muted/20">
              <td className="py-3 px-6 text-muted-foreground">作成できるボード数</td>
              {PLANS.map((p) => {
                const max = PLAN_LIMITS[p.id].maxBoards;
                return (
                  <td key={p.id} className="py-3 px-4 text-center font-medium">
                    {max === Infinity ? "無制限" : `${max}枚`}
                  </td>
                );
              })}
            </tr>
            {COMPARISON_ROWS.map((row, i) => (
              <tr key={row.key} className={i % 2 === 0 ? "" : "bg-muted/20"}>
                <td className="py-3 px-6 text-muted-foreground">{row.label}</td>
                {PLANS.map((p) => {
                  const enabled = PLAN_LIMITS[p.id][row.key] as boolean;
                  return (
                    <td key={p.id} className="py-3 px-4 text-center">
                      {enabled ? (
                        <Check className="h-4 w-4 text-primary mx-auto" />
                      ) : (
                        <X className="h-4 w-4 text-muted-foreground mx-auto" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* サブスク管理 (有料ユーザーのみ) */}
      {isPaidUser && (
        <div className="rounded-lg border p-6">
          <h3 className="font-semibold mb-1">サブスクリプションの管理</h3>
          <p className="text-sm text-muted-foreground mb-4">
            プランの変更、キャンセル、お支払い方法の更新は Stripe ポータルから行えます。
          </p>
          <Button variant="outline" onClick={handlePortal} disabled={loading !== null}>
            {loading === "portal" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CreditCard className="mr-2 h-4 w-4" />
            )}
            Stripe ポータルを開く
          </Button>
        </div>
      )}
    </div>
  );
}
