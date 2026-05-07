import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "next-app-whiteboard",
    short_name: "whiteboard",
    description: "next-app-whiteboard application",
    start_url: "/",
    display: "standalone",
    background_color: "#f5faf7",
    theme_color: "#22c55e",
    icons: [
      { src: "/brand/whiteboard-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/whiteboard-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
