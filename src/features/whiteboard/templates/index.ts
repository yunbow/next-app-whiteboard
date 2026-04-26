import type { WhiteboardObject } from "../types";

type DistributiveOmit<T, K extends keyof any> = T extends any ? Omit<T, K> : never;

export interface Template {
  id: string;
  name: string;
  description: string;
  category: "flowchart" | "mindmap" | "wireframe" | "diagram";
  objects: DistributiveOmit<WhiteboardObject, "id" | "createdBy" | "createdAt">[];
}

export const templates: Template[] = [
  {
    id: "flowchart-basic",
    name: "基本フローチャート",
    description: "開始、処理、判断、終了の基本要素",
    category: "flowchart",
    objects: [
      // 開始
      {
        type: "circle",
        x: 400,
        y: 100,
        radius: 40,
        color: "#22c55e",
        fillColor: "#dcfce7",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 380,
        y: 110,
        text: "開始",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
      // 矢印1
      {
        type: "arrow",
        x1: 400,
        y1: 140,
        x2: 400,
        y2: 200,
        color: "#000000",
        width: 2,
        layer: 0,
        locked: false,
      },
      // 処理1
      {
        type: "rectangle",
        x: 320,
        y: 200,
        width: 160,
        height: 60,
        color: "#3b82f6",
        fillColor: "#dbeafe",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 360,
        y: 240,
        text: "処理",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
      // 矢印2
      {
        type: "arrow",
        x1: 400,
        y1: 260,
        x2: 400,
        y2: 320,
        color: "#000000",
        width: 2,
        layer: 0,
        locked: false,
      },
      // 判断（ダイヤモンド風の四角形）
      {
        type: "rectangle",
        x: 320,
        y: 320,
        width: 160,
        height: 80,
        color: "#f59e0b",
        fillColor: "#fef3c7",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 360,
        y: 370,
        text: "判断",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
      // 矢印3（Yes）
      {
        type: "arrow",
        x1: 400,
        y1: 400,
        x2: 400,
        y2: 460,
        color: "#000000",
        width: 2,
        layer: 0,
        locked: false,
      },
      // 終了
      {
        type: "circle",
        x: 400,
        y: 500,
        radius: 40,
        color: "#ef4444",
        fillColor: "#fee2e2",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 380,
        y: 510,
        text: "終了",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
    ],
  },
  {
    id: "mindmap-basic",
    name: "基本マインドマップ",
    description: "中心トピックと4つのブランチ",
    category: "mindmap",
    objects: [
      // 中心
      {
        type: "circle",
        x: 400,
        y: 300,
        radius: 60,
        color: "#8b5cf6",
        fillColor: "#ede9fe",
        strokeWidth: 3,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 360,
        y: 310,
        text: "メイントピック",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
      // ブランチ1（上）
      {
        type: "line",
        x1: 400,
        y1: 240,
        x2: 400,
        y2: 150,
        color: "#3b82f6",
        width: 3,
        layer: 0,
        locked: false,
      },
      {
        type: "circle",
        x: 400,
        y: 120,
        radius: 40,
        color: "#3b82f6",
        fillColor: "#dbeafe",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 370,
        y: 130,
        text: "アイデア1",
        color: "#000000",
        fontSize: 14,
        layer: 1,
        locked: false,
      },
      // ブランチ2（右）
      {
        type: "line",
        x1: 460,
        y1: 300,
        x2: 550,
        y2: 300,
        color: "#22c55e",
        width: 3,
        layer: 0,
        locked: false,
      },
      {
        type: "circle",
        x: 580,
        y: 300,
        radius: 40,
        color: "#22c55e",
        fillColor: "#dcfce7",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 550,
        y: 310,
        text: "アイデア2",
        color: "#000000",
        fontSize: 14,
        layer: 1,
        locked: false,
      },
      // ブランチ3（下）
      {
        type: "line",
        x1: 400,
        y1: 360,
        x2: 400,
        y2: 450,
        color: "#f59e0b",
        width: 3,
        layer: 0,
        locked: false,
      },
      {
        type: "circle",
        x: 400,
        y: 480,
        radius: 40,
        color: "#f59e0b",
        fillColor: "#fef3c7",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 370,
        y: 490,
        text: "アイデア3",
        color: "#000000",
        fontSize: 14,
        layer: 1,
        locked: false,
      },
      // ブランチ4（左）
      {
        type: "line",
        x1: 340,
        y1: 300,
        x2: 250,
        y2: 300,
        color: "#ec4899",
        width: 3,
        layer: 0,
        locked: false,
      },
      {
        type: "circle",
        x: 220,
        y: 300,
        radius: 40,
        color: "#ec4899",
        fillColor: "#fce7f3",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 190,
        y: 310,
        text: "アイデア4",
        color: "#000000",
        fontSize: 14,
        layer: 1,
        locked: false,
      },
    ],
  },
  {
    id: "wireframe-basic",
    name: "基本ワイヤーフレーム",
    description: "ヘッダー、サイドバー、コンテンツエリア",
    category: "wireframe",
    objects: [
      // ヘッダー
      {
        type: "rectangle",
        x: 100,
        y: 50,
        width: 600,
        height: 60,
        color: "#6b7280",
        fillColor: "#f3f4f6",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 350,
        y: 90,
        text: "ヘッダー",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
      // サイドバー
      {
        type: "rectangle",
        x: 100,
        y: 130,
        width: 150,
        height: 400,
        color: "#6b7280",
        fillColor: "#f9fafb",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 130,
        y: 340,
        text: "サイドバー",
        color: "#000000",
        fontSize: 14,
        layer: 1,
        locked: false,
      },
      // メインコンテンツ
      {
        type: "rectangle",
        x: 270,
        y: 130,
        width: 430,
        height: 400,
        color: "#6b7280",
        fillColor: "#ffffff",
        strokeWidth: 2,
        layer: 0,
        locked: false,
      },
      {
        type: "text",
        x: 420,
        y: 340,
        text: "メインコンテンツ",
        color: "#000000",
        fontSize: 16,
        layer: 1,
        locked: false,
      },
    ],
  },
];

export function getTemplateById(id: string): Template | undefined {
  return templates.find((t) => t.id === id);
}

export function getTemplatesByCategory(category: Template["category"]): Template[] {
  return templates.filter((t) => t.category === category);
}

export function applyTemplate(
  template: Template,
  userId: string
): WhiteboardObject[] {
  return template.objects.map((obj, index) => ({
    ...obj,
    id: `${Date.now()}-${index}`,
    createdBy: userId,
    createdAt: Date.now(),
  })) as WhiteboardObject[];
}
