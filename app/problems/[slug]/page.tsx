/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookConfig } from "@/book.config";
import { JsonLd } from "@/components/JsonLd";
import { loadBook } from "@/lib/content";
import { complexityLine, problemDescription, problemGraph, problemPath, siteName, solvedOn } from "@/lib/seo";
import type { Img } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadBook().problems.map((p) => ({ slug: p.slug }));
}

const find = (slug: string) => loadBook().problems.find((p) => p.slug === decodeURIComponent(slug));

export async function generateMetadata({ params }: PageProps<"/problems/[slug]">): Promise<Metadata> {
  const p = find((await params).slug);
  if (!p) return {};
  const title = `${p.title}${p.number ? ` (LeetCode ${p.number})` : ""}: solution and notes`;
  const description = problemDescription(p);
  const url = problemPath(p);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, siteName, url, type: "article", publishedTime: solvedOn(p), images: "/opengraph-image.png" },
    twitter: { card: "summary_large_image", title, description, images: "/opengraph-image.png" },
  };
}

function Photos({ imgs, alt }: { imgs: Img[]; alt: string }) {
  return imgs.map((m, i) => (
    <a key={m.src} href={m.src} className="rd-photo">
      <img src={m.src} width={m.w} height={m.h} loading="lazy" alt={imgs.length > 1 ? `${alt}, page ${i + 1} of ${imgs.length}` : alt} />
    </a>
  ));
}

export default async function ProblemPage({ params }: PageProps<"/problems/[slug]">) {
  const p = find((await params).slug);
  if (!p) notFound();
  const date = solvedOn(p);
  const cost = complexityLine(p);
  return (
    <main className="rd">
      <JsonLd graph={problemGraph(p)} />
      <article className="rd-sheet">
        <nav className="rd-crumbs" aria-label="breadcrumb">
          <Link href="/problems">← all problems</Link>
          <a href={`/#${encodeURIComponent(p.slug)}`}>see it in the book</a>
        </nav>
        <h1>{p.title}</h1>
        <p className="rd-meta">
          {[p.difficulty, p.topic, p.number && `LeetCode ${p.number}`].filter(Boolean).join(" · ")}
          {date && (
            <>
              {" · "}solved by {bookConfig.owner} on <time dateTime={date}>{date}</time>
            </>
          )}
        </p>

        {(p.statement || p.question.length > 0) && (
          <section>
            <h2>What is the {p.title} problem?</h2>
            {p.statement?.split(/\n\s*\n/).map((t, i) => <p key={i}>{t}</p>)}
            <Photos imgs={p.question} alt={`${p.title} problem statement`} />
          </section>
        )}

        {(p.idea || p.approach.length > 0) && (
          <section>
            <h2>How do you solve {p.title}?</h2>
            {p.idea && <p className="rd-lead">{p.idea}</p>}
            {p.approach.length > 0 && (
              <ol>
                {p.approach.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
          </section>
        )}

        {cost && (
          <section>
            <h2>What is the time and space complexity?</h2>
            <p>{cost}</p>
          </section>
        )}

        {p.examples.length > 0 && (
          <section>
            <h2>Examples</h2>
            {p.examples.map((e, i) => (
              <pre key={i}>{`Input:  ${e.input}\nOutput: ${e.output}${e.note ? `\n${e.note}` : ""}`}</pre>
            ))}
          </section>
        )}

        {p.constraints.length > 0 && (
          <section>
            <h2>Constraints</h2>
            <ul>
              {p.constraints.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        )}

        {p.notes.length > 0 && (
          <section>
            <h2>Handwritten notes</h2>
            <Photos imgs={p.notes} alt={`Handwritten notes for ${p.title}`} />
          </section>
        )}
        {p.solution.length > 0 && (
          <section>
            <h2>Handwritten solution</h2>
            <Photos imgs={p.solution} alt={`Handwritten solution and dry run for ${p.title}`} />
          </section>
        )}

        {p.mistakes.length > 0 && (
          <section>
            <h2>Mistakes to avoid</h2>
            <ul>
              {p.mistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        )}
        {p.related.length > 0 && (
          <section>
            <h2>Similar problems</h2>
            <ul>
              {p.related.map((r) => (
                <li key={r.title}>{r.url ? <a href={r.url}>{r.title}</a> : r.title}</li>
              ))}
            </ul>
          </section>
        )}
        {p.links.length > 0 && (
          <section>
            <h2>Links</h2>
            <ul>
              {p.links.map((l) => (
                <li key={l.url}>
                  <a href={l.url}>
                    {p.title} on {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </main>
  );
}
