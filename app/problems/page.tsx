import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { loadBook } from "@/lib/content";
import { listGraph, problemPath, siteDescription, siteName } from "@/lib/seo";

const title = "DSA problems and solutions, with handwritten notes";
const description = `Every problem in ${siteName}, by topic: statement, approach, handwritten solution, and time and space complexity.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/problems" },
  openGraph: { title, description, siteName, url: "/problems", type: "website", images: "/opengraph-image.png" },
  twitter: { card: "summary_large_image", title, description, images: "/opengraph-image.png" },
};

export default function ProblemsPage() {
  const { problems, topics } = loadBook();
  return (
    <main className="rd">
      <JsonLd graph={listGraph(problems)} />
      <article className="rd-sheet">
        <nav className="rd-crumbs" aria-label="breadcrumb">
          <Link href="/">← open the book</Link>
        </nav>
        <h1>DSA problems and solutions</h1>
        <p className="rd-lead">{siteDescription}</p>
        <p>
          {problems.length} problem{problems.length === 1 ? "" : "s"} solved so far.
        </p>
        {topics.map((t) => (
          <section key={t.name}>
            <h2>{t.name}</h2>
            <ul className="rd-list">
              {problems
                .filter((p) => p.topic === t.name)
                .map((p) => (
                  <li key={p.slug}>
                    <Link href={problemPath(p)}>{p.title}</Link>
                    <span>{[p.difficulty, p.number && `LeetCode ${p.number}`, p.complexity?.time && `${p.complexity.time} time`].filter(Boolean).join(" · ")}</span>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </article>
    </main>
  );
}
