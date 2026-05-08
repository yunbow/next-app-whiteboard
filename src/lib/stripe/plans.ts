import type { Plan } from "@prisma/client";

export type PlanConfig = {
  id: Plan;
  name: string;
  price: number;
  features: string[];
  highlight?: boolean;
};

export const PLANS: PlanConfig[] = [
  {
    id: "FREE",
    name: "Free",
    price: 0,
    features: [
      "ボード 5枚まで",
      "基本描画ツール",
      "グリッド・レイヤー管理",
      "手動保存・自動保存",
    ],
  },
  {
    id: "BASIC",
    name: "Basic",
    price: 980,
    highlight: true,
    features: [
      "ボード 20枚まで",
      "リアルタイムコラボレーション",
      "メンバーと共同編集",
      "コメント機能",
      "テンプレート",
    ],
  },
  {
    id: "PREMIUM",
    name: "Premium",
    price: 1980,
    features: [
      "ボード無制限",
      "チャット",
      "投票・アンケート",
      "エクスポート (PNG / JPG / PDF / SVG)",
      "Google Drive 連携",
      "ミニマップ",
      "優先サポート",
    ],
  },
];

export function getPlanFromPriceId(priceId: string | null | undefined): Plan {
  if (!priceId) return "FREE";
  if (priceId === process.env.STRIPE_PRICE_BASIC) return "BASIC";
  if (priceId === process.env.STRIPE_PRICE_PREMIUM) return "PREMIUM";
  return "FREE";
}
