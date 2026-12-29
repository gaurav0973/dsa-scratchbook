import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

// Open to everyone, AI search crawlers included.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/problems/_template/" }, sitemap: `${SITE}/sitemap.xml` };
}
