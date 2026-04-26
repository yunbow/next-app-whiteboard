import type { WhiteboardObject, Point, PathObject, RectangleObject, CircleObject, LineObject, TextObject, ImageObject, ArrowObject } from "../types";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getBoundingBox(obj: WhiteboardObject): BoundingBox {
  switch (obj.type) {
    case "path": {
      const pathObj = obj as PathObject;
      if (pathObj.points.length === 0) {
        return { x: 0, y: 0, width: 0, height: 0 };
      }
      const xs = pathObj.points.map((p) => p.x);
      const ys = pathObj.points.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
    }
    case "rectangle": {
      const rectObj = obj as RectangleObject;
      return {
        x: rectObj.x,
        y: rectObj.y,
        width: rectObj.width,
        height: rectObj.height,
      };
    }
    case "circle": {
      const circleObj = obj as CircleObject;
      return {
        x: circleObj.x - circleObj.radius,
        y: circleObj.y - circleObj.radius,
        width: circleObj.radius * 2,
        height: circleObj.radius * 2,
      };
    }
    case "line": {
      const lineObj = obj as LineObject;
      const minX = Math.min(lineObj.x1, lineObj.x2);
      const maxX = Math.max(lineObj.x1, lineObj.x2);
      const minY = Math.min(lineObj.y1, lineObj.y2);
      const maxY = Math.max(lineObj.y1, lineObj.y2);
      return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
    }
    case "arrow": {
      const arrowObj = obj as ArrowObject;
      const minX = Math.min(arrowObj.x1, arrowObj.x2);
      const maxX = Math.max(arrowObj.x1, arrowObj.x2);
      const minY = Math.min(arrowObj.y1, arrowObj.y2);
      const maxY = Math.max(arrowObj.y1, arrowObj.y2);
      return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
    }
    case "text": {
      const textObj = obj as TextObject;
      const width = textObj.text.length * textObj.fontSize * 0.6;
      const height = textObj.fontSize * 1.2;
      return {
        x: textObj.x,
        y: textObj.y - height,
        width,
        height,
      };
    }
    case "image": {
      const imgObj = obj as ImageObject;
      return {
        x: imgObj.x,
        y: imgObj.y,
        width: imgObj.width,
        height: imgObj.height,
      };
    }
    default:
      return { x: 0, y: 0, width: 0, height: 0 };
  }
}

export function getMultiSelectionBoundingBox(objects: WhiteboardObject[]): BoundingBox | null {
  if (objects.length === 0) return null;

  const boxes = objects.map(getBoundingBox);
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function isPointInBoundingBox(point: Point, box: BoundingBox, tolerance: number = 0): boolean {
  return (
    point.x >= box.x - tolerance &&
    point.x <= box.x + box.width + tolerance &&
    point.y >= box.y - tolerance &&
    point.y <= box.y + box.height + tolerance
  );
}

export function isPointInSelectionArea(point: Point, start: Point, end: Point): boolean {
  const minX = Math.min(start.x, end.x);
  const maxX = Math.max(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const maxY = Math.max(start.y, end.y);

  return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
}

export function getObjectsInSelectionArea(
  objects: WhiteboardObject[],
  start: Point,
  end: Point
): WhiteboardObject[] {
  const minX = Math.min(start.x, end.x);
  const maxX = Math.max(start.x, end.x);
  const minY = Math.min(start.y, end.y);
  const maxY = Math.max(start.y, end.y);

  return objects.filter((obj) => {
    const box = getBoundingBox(obj);
    return (
      box.x >= minX &&
      box.x + box.width <= maxX &&
      box.y >= minY &&
      box.y + box.height <= maxY
    );
  });
}

export enum ResizeHandle {
  None = "none",
  TopLeft = "tl",
  TopRight = "tr",
  BottomLeft = "bl",
  BottomRight = "br",
  Top = "t",
  Right = "r",
  Bottom = "b",
  Left = "l",
  Rotate = "rotate",
}

export function getResizeHandle(point: Point, box: BoundingBox, handleSize: number = 8): ResizeHandle {
  const handles = [
    { type: ResizeHandle.TopLeft, x: box.x, y: box.y },
    { type: ResizeHandle.TopRight, x: box.x + box.width, y: box.y },
    { type: ResizeHandle.BottomLeft, x: box.x, y: box.y + box.height },
    { type: ResizeHandle.BottomRight, x: box.x + box.width, y: box.y + box.height },
    { type: ResizeHandle.Top, x: box.x + box.width / 2, y: box.y },
    { type: ResizeHandle.Right, x: box.x + box.width, y: box.y + box.height / 2 },
    { type: ResizeHandle.Bottom, x: box.x + box.width / 2, y: box.y + box.height },
    { type: ResizeHandle.Left, x: box.x, y: box.y + box.height / 2 },
  ];

  for (const handle of handles) {
    const distance = Math.sqrt(
      Math.pow(point.x - handle.x, 2) + Math.pow(point.y - handle.y, 2)
    );
    if (distance <= handleSize) {
      return handle.type;
    }
  }

  // 回転ハンドル（上部中央の上）
  const rotateHandleX = box.x + box.width / 2;
  const rotateHandleY = box.y - 30;
  const rotateDistance = Math.sqrt(
    Math.pow(point.x - rotateHandleX, 2) + Math.pow(point.y - rotateHandleY, 2)
  );
  if (rotateDistance <= handleSize) {
    return ResizeHandle.Rotate;
  }

  return ResizeHandle.None;
}
