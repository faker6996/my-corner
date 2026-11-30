import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "bachtv — Trần Văn Bách",
    short_name: "bachtv",
    description: "Projects, open-source libraries, writing and docs by Trần Văn Bách.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f4ef",
    theme_color: "#141414",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
