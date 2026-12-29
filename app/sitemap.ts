import type { MetadataRoute } from "next";
import { loadBook } from "@/lib/content";
import { SITE, problemPath, solvedOn } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const { problems } = loadBook();
  const latest = problems.map(solvedOn).filter(Boolean).sort().at(-1);
  return [
    { url: SITE, lastModified: latest },
    { url: `${SITE}/problems`, lastModified: latest },
    ...problems.map((p) => ({ url: SITE + problemPath(p), lastModified: solvedOn(p), images: [...p.notes, ...p.solution].map((m) => SITE + m.src) })),
  ];
}
