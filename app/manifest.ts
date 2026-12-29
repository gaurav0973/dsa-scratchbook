import type { MetadataRoute } from "next";
import { bookConfig } from "@/book.config";
import { siteDescription, siteName } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: bookConfig.title,
    description: siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#48342a",
    theme_color: "#48342a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
