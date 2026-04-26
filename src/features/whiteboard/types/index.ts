export type Tool = "pen" | "eraser" | "select" | "rectangle" | "circle" | "line" | "arrow" | "text" | "image" | "hand";

export type Color = string;

export interface Point {
  x: number;
  y: number;
}

export interface DrawingObject {
  id: string;
  type: "path" | "rectangle" | "circle" | "line" | "arrow" | "text" | "image";
  layer: number;
  locked: boolean;
  // レイヤーパネルの「目玉アイコン」で切替える表示/非表示。
  // 旧実装は locked を流用しており意味論が混同していたため独立フィールド化。
  // 既存データとの互換性のため optional（undefined = false = 表示）。
  hidden?: boolean;
  createdBy: string;
  createdAt: number;
  // 最終更新時刻（ミリ秒エポック）。並行編集時の LWW 判定に使う。
  // サーバ server.mjs がブロードキャスト時に自身の時計で上書きするため、
  // 全クライアントが同一時計基準で比較でき、クロックスキューの影響を抑えられる。
  // 既存データ後方互換のため optional（undefined = 0 扱い）。
  updatedAt?: number;
}

export interface PathObject extends DrawingObject {
  type: "path";
  points: Point[];
  color: Color;
  width: number;
}

export interface RectangleObject extends DrawingObject {
  type: "rectangle";
  x: number;
  y: number;
  width: number;
  height: number;
  color: Color;
  fillColor?: Color;
  strokeWidth: number;
}

export interface CircleObject extends DrawingObject {
  type: "circle";
  x: number;
  y: number;
  radius: number;
  color: Color;
  fillColor?: Color;
  strokeWidth: number;
}

export interface LineObject extends DrawingObject {
  type: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: Color;
  width: number;
}

export interface TextObject extends DrawingObject {
  type: "text";
  x: number;
  y: number;
  text: string;
  color: Color;
  fontSize: number;
}

export interface ArrowObject extends DrawingObject {
  type: "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: Color;
  width: number;
}

export interface ImageObject extends DrawingObject {
  type: "image";
  x: number;
  y: number;
  width: number;
  height: number;
  url: string;
}

export type WhiteboardObject =
  | PathObject
  | RectangleObject
  | CircleObject
  | LineObject
  | ArrowObject
  | TextObject
  | ImageObject;

export interface User {
  socketId: string;
  userId: string;
  userName: string;
  cursor: Point | null;
}

export interface ToolSettings {
  color: Color;
  width: number;
  fontSize: number;
}

export interface Comment {
  id: string;
  objectId: string;
  userId: string;
  userName: string;
  text: string;
  x: number;
  y: number;
  createdAt: number;
  resolved: boolean;
}
