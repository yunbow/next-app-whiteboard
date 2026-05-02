import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "next-app-whiteboard",
    short_name: "whiteboard",
    description: "next-app-whiteboard application",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0a0a0a",
    icons: [{ src: "/icon", sizes: "any", type: "image/svg+xml" }],
  };
}
