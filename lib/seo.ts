import { bookConfig } from "@/book.config";
import type { Problem } from "./types";

export const SITE = "https://dsa-scratchbook.vercel.app";
export const siteName = `${bookConfig.owner}'s ${bookConfig.title}`;

const c = bookConfig.challenge;
export const siteDescription =
  `${siteName} is a flip-through notebook of data structures and algorithms problems, with handwritten notes, solutions and time and space complexity` +
  (c ? `, kept through ${c.name.replace(/ challenge$/i, "")}'s ${c.days}-day Commit${c.days} challenge.` : ".");

export const problemPath = (p: Problem) => `/problems/${encodeURIComponent(p.slug)}`;
export const solvedOn = (p: Problem) => p.commit45?.solved ?? p.date;

/** one sentence, only from what info.json says */
export function complexityLine(p: Problem) {
  const { time, space } = p.complexity ?? {};
  if (time && space) return `This solution to ${p.title} runs in ${time} time and uses ${space} extra space.`;
  if (time) return `This solution to ${p.title} runs in ${time} time.`;
  if (space) return `This solution to ${p.title} uses ${space} extra space.`;
  return "";
}

export function problemDescription(p: Problem) {
  const kind = [p.difficulty?.toLowerCase(), p.topic].filter(Boolean).join(" ");
  const { time, space } = p.complexity ?? {};
  const cost = [time && `${time} time`, space && `${space} space`].filter(Boolean).join(", ");
  const has = [(p.idea || p.approach.length) && "approach", p.examples.length && "examples", p.notes.length && "handwritten notes", p.solution.length && "handwritten solution"].filter(Boolean);
  return `${p.title}${p.number ? ` (LeetCode ${p.number})` : ""}, ${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind} problem${has.length ? `, with ${has.join(", ")}` : ""}${cost ? `. ${cost}` : ""}.`;
}

/* ---------- structured data ---------- */

const PERSON = { "@type": "Person", "@id": `${SITE}/#author`, name: bookConfig.owner, url: SITE, sameAs: bookConfig.links.map((l) => l.url) };
const WEBSITE = { "@type": "WebSite", "@id": `${SITE}/#website`, name: siteName, url: SITE, description: siteDescription, inLanguage: "en", publisher: { "@id": PERSON["@id"] } };

const crumbs = (...items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
});

export const homeGraph = () => [WEBSITE, PERSON];

export const listGraph = (problems: Problem[]) => [
  WEBSITE,
  PERSON,
  {
    "@type": "CollectionPage",
    name: "DSA problems and solutions",
    url: `${SITE}/problems`,
    isPartOf: { "@id": WEBSITE["@id"] },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: problems.length,
      itemListElement: problems.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: SITE + problemPath(p) })),
    },
  },
  crumbs([siteName, "/"], ["Problems", "/problems"]),
];

export const problemGraph = (p: Problem) => [
  WEBSITE,
  PERSON,
  {
    "@type": ["TechArticle", "LearningResource"],
    headline: `${p.title}: solution and notes`,
    description: problemDescription(p),
    url: SITE + problemPath(p),
    mainEntityOfPage: SITE + problemPath(p),
    image: [...p.notes, ...p.solution].map((m) => SITE + m.src),
    datePublished: solvedOn(p),
    author: { "@id": PERSON["@id"] },
    isPartOf: { "@id": WEBSITE["@id"] },
    inLanguage: "en",
    learningResourceType: "worked solution",
    educationalLevel: p.difficulty,
    about: [p.topic, ...p.patterns, ...p.tags],
    citation: p.links.map((l) => l.url),
  },
  crumbs([siteName, "/"], ["Problems", "/problems"], [p.title, problemPath(p)]),
];
