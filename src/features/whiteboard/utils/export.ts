export async function exportToPNG(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement("a");
  link.download = `${filename}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export async function exportToJPG(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement("a");
  link.download = `${filename}.jpg`;
  link.href = canvas.toDataURL("image/jpeg", 0.9);
  link.click();
}

export async function exportToSVG(
  objects: any[],
  width: number,
  height: number,
  filename: string
) {
  // オブジェクトデータから直接SVGを生成
  let svgContent = "";

  for (const obj of objects) {
    const transform = `translate(${obj.x}, ${obj.y}) rotate(${obj.rotation || 0})`;

    switch (obj.type) {
      case "pen":
        // ペンストローク
        if (obj.data.points && obj.data.points.length > 0) {
          const pathData = obj.data.points
            .map((point: any, index: number) =>
              index === 0 ? `M ${point.x} ${point.y}` : `L ${point.x} ${point.y}`
            )
            .join(" ");
          svgContent += `<path d="${pathData}" stroke="${obj.data.color || "#000"}" stroke-width="${obj.data.strokeWidth || 2}" fill="none" transform="${transform}" />\n`;
        }
        break;

      case "shape":
        // 図形
        const shapeType = obj.data.shapeType;
        const color = obj.data.color || "#000";
        const strokeWidth = obj.data.strokeWidth || 2;
        const fillColor = obj.data.fillColor || "none";

        if (shapeType === "rectangle") {
          svgContent += `<rect x="0" y="0" width="${obj.width}" height="${obj.height}" stroke="${color}" stroke-width="${strokeWidth}" fill="${fillColor}" transform="${transform}" />\n`;
        } else if (shapeType === "circle") {
          const radius = Math.min(obj.width, obj.height) / 2;
          svgContent += `<circle cx="${radius}" cy="${radius}" r="${radius}" stroke="${color}" stroke-width="${strokeWidth}" fill="${fillColor}" transform="${transform}" />\n`;
        } else if (shapeType === "line") {
          svgContent += `<line x1="0" y1="0" x2="${obj.width}" y2="${obj.height}" stroke="${color}" stroke-width="${strokeWidth}" transform="${transform}" />\n`;
        } else if (shapeType === "arrow") {
          // 矢印
          const arrowPath = `M 0 0 L ${obj.width} ${obj.height}`;
          svgContent += `<defs><marker id="arrowhead-${obj.id}" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><polygon points="0 0, 10 3, 0 6" fill="${color}" /></marker></defs>\n`;
          svgContent += `<path d="${arrowPath}" stroke="${color}" stroke-width="${strokeWidth}" fill="none" marker-end="url(#arrowhead-${obj.id})" transform="${transform}" />\n`;
        }
        break;

      case "text":
        // テキスト
        const text = obj.data.text || "";
        const fontSize = obj.data.fontSize || 16;
        const textColor = obj.data.color || "#000";
        svgContent += `<text x="0" y="${fontSize}" font-size="${fontSize}" fill="${textColor}" transform="${transform}">${text}</text>\n`;
        break;

      case "image":
        // 画像
        if (obj.data.src) {
          svgContent += `<image href="${obj.data.src}" x="0" y="0" width="${obj.width}" height="${obj.height}" transform="${transform}" />\n`;
        }
        break;
    }
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${svgContent}
</svg>`;

  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = `${filename}.svg`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportToPDF(canvas: HTMLCanvasElement, filename: string) {
  // 動的インポートでjsPDFを読み込む
  const { jsPDF } = await import("jspdf");
  
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({
    orientation: canvas.width > canvas.height ? "landscape" : "portrait",
    unit: "px",
    format: [canvas.width, canvas.height],
  });

  pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
  pdf.save(`${filename}.pdf`);
}
