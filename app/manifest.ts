import type { MetadataRoute } from "next";
import { bookConfig } from "@/book.config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${bookConfig.owner}'s ${bookConfig.title}`,
    short_name: bookConfig.title,
    description: "A digital scratchbook of DSA problems, handwritten notes and solutions.",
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
