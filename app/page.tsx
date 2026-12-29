import type { Metadata } from "next";
import Book from "@/components/Book";
import { JsonLd } from "@/components/JsonLd";
import { loadBook } from "@/lib/content";
import { homeGraph, siteDescription } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Reads public/problems/* at build time (and on every refresh in `npm run dev`).
export default function Home() {
  const data = loadBook();
  return (
    <main>
      <JsonLd graph={homeGraph()} />
      <Book data={data} intro={siteDescription} />
    </main>
  );
}
