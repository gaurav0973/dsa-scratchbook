import fs from "node:fs";
import path from "node:path";
import { bookConfig } from "@/book.config";
import type {
  BookData,
  Difficulty,
  Example,
  Img,
  IndexEntry,
  LinkItem,
  PageDesc,
  Problem,
  RelatedItem,
  Topic,
  Week,
} from "./types";
import { DAYS_IN_WEEK, dayDate, shortDate } from "./challenge";

const ROOT = path.join(process.cwd(), "public", "problems");
const IMG = /\.(png|jpe?g|webp|gif|avif|svg)$/i;
const natural = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

export const PASTELS = [
  "#f9cfda", // pink
  "#cdebd9", // mint
  "#dcd3f5", // lavender
  "#cfe3f7", // sky
  "#fbe9ae", // butter
  "#fbd3bd", // peach
  "#d9e6c6", // sage
  "#efd0ee", // lilac
];

const LINK_LABELS: Record<string, string> = {
  leetcode: "LeetCode",
  striver: "Striver",
  tuf: "Striver",
  gfg: "GFG",
  geeksforgeeks: "GFG",
  codestudio: "Code360",
  youtube: "Video",
  video: "Video",
};

function normDifficulty(d: unknown): Difficulty | undefined {
  if (typeof d !== "string") return undefined;
  const s = d.trim().toLowerCase();
  if (s.startsWith("e")) return "Easy";
  if (s.startsWith("m")) return "Medium";
  if (s.startsWith("h")) return "Hard";
  return undefined;
}

function normLinks(raw: unknown): LinkItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .filter((l) => l && typeof l.url === "string")
      .map((l) => ({ label: String(l.label ?? guessLabel(l.url)), url: l.url }));
  }
  if (typeof raw === "object") {
    return Object.entries(raw as Record<string, unknown>)
      .filter(([, v]) => typeof v === "string" && v)
      .map(([k, v]) => ({ label: LINK_LABELS[k.toLowerCase()] ?? k, url: v as string }));
  }
  return [];
}

function guessLabel(url: string) {
  if (/leetcode/i.test(url)) return "LeetCode";
  if (/takeuforward/i.test(url)) return "Striver";
  if (/geeksforgeeks/i.test(url)) return "GFG";
  if (/youtu/i.test(url)) return "Video";
  if (/naukri|codingninjas/i.test(url)) return "Code360";
  return "Link";
}

function normRelated(raw: unknown): RelatedItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => (typeof r === "string" ? { title: r } : r))
    .filter((r) => r && typeof r.title === "string")
    .map((r) => ({
      title: r.title,
      url: typeof r.url === "string" ? r.url : undefined,
      done: Boolean(r.done),
      note: typeof r.note === "string" ? r.note : undefined,
      difficulty: normDifficulty(r.difficulty),
    }));
}

/** width/height straight from the file header (png, jpeg incl. EXIF rotation, webp, gif, svg) */
function imageSize(file: string): { w: number; h: number } {
  try {
    const b = fs.readFileSync(file);
    if (b.toString("ascii", 1, 4) === "PNG") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.toString("ascii", 0, 3) === "GIF") return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
      if (kind === "VP8L") {
        const n = b.readUInt32LE(21);
        return { w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) };
      }
      return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      let rotated = false;
      while (i < b.length) {
        const m = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if (m === 0xe1 && b.toString("ascii", i + 4, i + 8) === "Exif") {
          const t = i + 10;
          const le = b.toString("ascii", t, t + 2) === "II";
          const u16 = (o: number) => (le ? b.readUInt16LE(o) : b.readUInt16BE(o));
          const u32 = (o: number) => (le ? b.readUInt32LE(o) : b.readUInt32BE(o));
          const ifd = t + u32(t + 4);
          for (let k = 0; k < u16(ifd); k++) {
            const e = ifd + 2 + k * 12;
            if (u16(e) === 0x0112) rotated = u16(e + 8) >= 5;
          }
        }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          const h = b.readUInt16BE(i + 5);
          const w = b.readUInt16BE(i + 7);
          return rotated ? { w: h, h: w } : { w, h };
        }
        i += 2 + len;
      }
    }
    const txt = b.toString("utf8", 0, Math.min(b.length, 2000));
    if (txt.includes("<svg")) {
      const vb = /viewBox=["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(txt);
      const w = /\swidth=["']([\d.]+)/.exec(txt);
      const h = /\sheight=["']([\d.]+)/.exec(txt);
      if (w && h) return { w: +w[1], h: +h[1] };
      if (vb) return { w: +vb[1], h: +vb[2] };
    }
  } catch {}
  return { w: 4, h: 3 };
}

function normExamples(raw: unknown): Example[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((e) => e && typeof e.input === "string")
    .map((e) => ({ input: e.input, output: String(e.output ?? ""), note: typeof e.note === "string" ? e.note : undefined }));
}

function normCommit45(raw: unknown): Problem["commit45"] {
  const c = raw as { day?: unknown; solved?: unknown } | undefined;
  return c && typeof c.day === "number" && typeof c.solved === "string" ? { day: c.day, solved: c.solved } : undefined;
}

function titleFromSlug(slug: string) {
  return slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function loadProblems(): Omit<Problem, "seq">[] {
  if (!fs.existsSync(ROOT)) return [];
  const dirs = fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_") && !d.name.startsWith("."));

  const out: Omit<Problem, "seq">[] = [];
  for (const dir of dirs) {
    const slug = dir.name;
    const folder = path.join(ROOT, slug);
    let info: Record<string, unknown> = {};
    const infoPath = path.join(folder, "info.json");
    if (fs.existsSync(infoPath)) {
      try {
        info = JSON.parse(fs.readFileSync(infoPath, "utf8"));
      } catch (e) {
        console.warn(`[scratchbook] could not parse ${slug}/info.json:`, (e as Error).message);
      }
    }
    const files = fs.readdirSync(folder).filter((f) => IMG.test(f)).sort(natural);
    const img = (f: string): Img => ({
      src: `/problems/${encodeURIComponent(slug)}/${encodeURIComponent(f)}`,
      ...imageSize(path.join(folder, f)),
    });
    const pick = (prefix: string, explicit: unknown) =>
      Array.isArray(explicit)
        ? explicit.filter((f): f is string => typeof f === "string" && fs.existsSync(path.join(folder, f))).map(img)
        : files.filter((f) => f.toLowerCase().startsWith(prefix)).map(img);

    const complexity =
      info.complexity && typeof info.complexity === "object"
        ? (info.complexity as { time?: string; space?: string })
        : undefined;

    out.push({
      slug,
      title: typeof info.title === "string" ? info.title : titleFromSlug(slug),
      topic: typeof info.topic === "string" ? info.topic : "Misc",
      difficulty: normDifficulty(info.difficulty),
      number: typeof info.number === "number" ? info.number : undefined,
      date: typeof info.date === "string" ? info.date : undefined,
      idea: typeof info.idea === "string" ? info.idea : undefined,
      approach: Array.isArray(info.approach) ? info.approach.map(String) : [],
      statement: typeof info.statement === "string" ? info.statement : undefined,
      examples: normExamples(info.examples),
      constraints: Array.isArray(info.constraints) ? info.constraints.map(String) : [],
      tags: Array.isArray(info.tags) ? info.tags.map(String) : [],
      patterns: Array.isArray(info.patterns) ? info.patterns.map(String) : [],
      mistakes: Array.isArray(info.mistakes) ? info.mistakes.map(String) : [],
      links: normLinks(info.links),
      complexity,
      related: normRelated(info.related),
      question: pick("question", info.question),
      notes: pick("notes", info.notes),
      solution: pick("solution", info.solution),
      order: typeof info.order === "number" ? info.order : undefined,
      commit45: normCommit45(info.commit45),
    });
  }
  return out;
}

/** days.json: { "5": "one line about day 5" } */
function loadDayLines(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "days.json"), "utf8"));
  } catch (e) {
    console.warn("[scratchbook] could not read days.json:", (e as Error).message);
    return {};
  }
}

const INDEX_LINES_PER_PAGE = 15;
const GRID_CELLS_PER_PAGE = 20;

export function loadBook(): BookData {
  const raw = loadProblems();

  // ---- topics, in config order then order of appearance
  const topicNames: string[] = [];
  const colorOf = new Map<string, string>();
  bookConfig.topics.forEach((t) => {
    if (t.color) colorOf.set(t.name, t.color);
  });
  const configOrder = bookConfig.topics.map((t) => t.name);
  const present = new Set(raw.map((p) => p.topic));
  configOrder.forEach((n) => present.has(n) && topicNames.push(n));
  raw.forEach((p) => !topicNames.includes(p.topic) && topicNames.push(p.topic));

  const topics: Topic[] = topicNames.map((name, i) => ({
    name,
    num: i + 1,
    color: colorOf.get(name) ?? PASTELS[i % PASTELS.length],
  }));
  const topicIdx = new Map(topics.map((t, i) => [t.name, i]));

  // challenge problems live under their day; everything else under its topic
  const challenge = bookConfig.challenge;
  const dayOf = (p: Omit<Problem, "seq">) => (challenge && p.commit45 && p.commit45.day >= 1 && p.commit45.day <= challenge.days ? p.commit45.day : undefined);
  raw.sort(
    (a, b) =>
      (dayOf(a) ?? 1e9) - (dayOf(b) ?? 1e9) ||
      (dayOf(a) ? 0 : topicIdx.get(a.topic)! - topicIdx.get(b.topic)!) ||
      (a.order ?? 1e9) - (b.order ?? 1e9) ||
      (a.commit45?.solved ?? a.date ?? "").localeCompare(b.commit45?.solved ?? b.date ?? "") ||
      natural(a.title, b.title),
  );
  const problems: Problem[] = raw.map((p, i) => ({ ...p, seq: i + 1 }));

  // ---- pages
  const weekCount = challenge ? Math.ceil(challenge.days / DAYS_IN_WEEK) : 0;
  const indexLines = weekCount + topics.length + problems.filter((p) => !dayOf(p)).length;
  const indexParts = Math.max(1, Math.ceil(indexLines / INDEX_LINES_PER_PAGE));

  const pages: PageDesc[] = [{ kind: "cover" }, { kind: "insideCover" }];
  const indexSlots: number[] = [];
  for (let i = 0; i < indexParts; i++) {
    indexSlots.push(pages.length);
    pages.push({ kind: "index", entries: [], part: i + 1, parts: indexParts });
  }

  // every spread starts on a left page (odd index)
  let fillerN = 0;
  const startLeft = () => {
    if (pages.length % 2 === 0) pages.push({ kind: "filler", seed: `f${fillerN++}` });
  };

  const entries: IndexEntry[] = [];
  const problemStart = new Map<string, number>();
  const pushProblem = (p: Problem, color: string) => {
    startLeft();
    problemStart.set(p.slug, pages.length);
    // one problem = one spread: problem + notes on the left, all solution pages on the right
    pages.push({ kind: "problem", p, color }, { kind: "solution", p, color });
  };

  startLeft();
  if (challenge) pages.push({ kind: "challenge", part: 1 }, { kind: "challenge", part: 2 });
  pages.push({ kind: "stats", part: 1 }, { kind: "stats", part: 2 });

  const weeks: Week[] = [];
  const dayPages: number[] = [];
  if (challenge) {
    const lines = loadDayLines();
    for (let day = 1; day <= challenge.days; day++) {
      if ((day - 1) % DAYS_IN_WEEK === 0) {
        const num = weeks.length + 1;
        const last = Math.min(challenge.days, day + DAYS_IN_WEEK - 1);
        const label = `${shortDate(dayDate(challenge, day))} to ${shortDate(dayDate(challenge, last))}`;
        weeks.push({ num, color: PASTELS[(num - 1) % PASTELS.length], label, page: pages.length });
        entries.push({ type: "week", label: `days ${day} to ${last}`, page: pages.length, color: weeks[num - 1].color, num });
      }
      const week = weeks[weeks.length - 1];
      const list = problems.filter((p) => dayOf(p) === day);
      dayPages.push(pages.length);
      pages.push({ kind: "day", side: "left", day, week, problems: list, line: lines[day] }, { kind: "day", side: "right", day, week, problems: list });
      list.forEach((p) => pushProblem(p, week.color));
    }
  }

  for (const topic of topics) {
    const list = problems.filter((p) => p.topic === topic.name);
    startLeft();
    entries.push({ type: "topic", label: topic.name, page: pages.length, color: topic.color, num: topic.num });
    pages.push({ kind: "topicTitle", topic, count: list.length });
    const gridPages: Extract<PageDesc, { kind: "topicGrid" }>[] = [];
    for (let i = 0; i < Math.max(1, list.length); i += GRID_CELLS_PER_PAGE) {
      const g = { kind: "topicGrid" as const, topic, problems: list.slice(i, i + GRID_CELLS_PER_PAGE), startPage: [] as number[] };
      gridPages.push(g);
      pages.push(g);
    }

    for (const p of list) {
      if (dayOf(p)) continue; // its pages are under its day
      pushProblem(p, topic.color);
      entries.push({ type: "problem", label: p.title, page: problemStart.get(p.slug)!, difficulty: p.difficulty, seq: p.seq });
    }
    // chapter ends with a "bugs I made" page
    startLeft();
    pages.push({ kind: "mistakes", topic, problems: list });
    gridPages.forEach((g) => (g.startPage = g.problems.map((p) => problemStart.get(p.slug)!)));
  }

  // last leaf: front = backInner (even index), back = backCover (odd index)
  if (pages.length % 2 === 1) pages.push({ kind: "filler", seed: `f${fillerN++}` });
  pages.push({ kind: "backInner" }, { kind: "backCover" });

  indexSlots.forEach((slot, i) => {
    const pg = pages[slot] as Extract<PageDesc, { kind: "index" }>;
    pg.entries = entries.slice(i * INDEX_LINES_PER_PAGE, (i + 1) * INDEX_LINES_PER_PAGE);
  });

  return {
    pages,
    problems,
    topics,
    challenge,
    weeks,
    dayPages,
    owner: bookConfig.owner,
    title: bookConfig.title,
    startedOn: bookConfig.startedOn,
    coverLine: bookConfig.coverLine,
    links: bookConfig.links,
  };
}
