import { loadBook } from "@/lib/content";
import { SITE, problemDescription, problemPath, siteDescription, siteName } from "@/lib/seo";

export const dynamic = "force-static";

/** a plain-text map of the site for AI assistants (llmstxt.org) */
export function GET() {
  const { problems, topics, links } = loadBook();
  const text = [
    `# ${siteName}`,
    `> ${siteDescription}`,
    `- [All problems](${SITE}/problems)`,
    ...topics.map((t) =>
      [`## ${t.name}`, "", ...problems.filter((p) => p.topic === t.name).map((p) => `- [${p.title}](${SITE}${problemPath(p)}): ${problemDescription(p)}`)].join("\n"),
    ),
    ["## Author", "", ...links.map((l) => `- [${l.label}](${l.url})`)].join("\n"),
  ].join("\n\n");
  return new Response(text + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
