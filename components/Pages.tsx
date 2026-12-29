/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";
import type { BookData, Difficulty, PageDesc, Problem } from "@/lib/types";
import { Scatter, Sticker, Tape, rng } from "./Stickers";
import { dayDate, shortDate } from "@/lib/challenge";
import { STAMPS, isDue, type UserState } from "@/lib/userState";
import { BackBlurb, ChallengePage, CoverBadge, CoverDays, DayPage } from "./Challenge";
import { FoldCover, MistakesPage, PatternRow, RevisionCard, StampMark, StatsPage, type Tool } from "./Extras";

export interface PageCtx {
  data: BookData;
  goTo: (page: number) => void;
  /** "" until the browser tells us the date */
  today: string;
  openImages: (imgs: string[], i: number, title: string) => void;
  user: UserState;
  /** solutions unfolded in this visit (hide-the-solution mode) */
  revealed: Set<string>;
  reveal: (slug: string) => void;
  openPattern: (name: string) => void;
  tool: Tool | null;
  penColor: string;
  onInk: (pageKey: string) => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

const QUOTES = [
  "TLE today, AC tomorrow.",
  "dry run before you cry run.",
  "edge cases are just plot twists.",
  "it's okay to peek at the hint.",
  "one more problem, then sleep. (lie)",
  "brute force first. then be clever.",
  "draw it. always draw it.",
  "consistency > intensity.",
  "off-by-one errors build character.",
  "if stuck: what's the recursion?",
];

/* ---------- small pieces ---------- */

function PageNo({ n }: { n: number }) {
  return <span className="pageno">{n}</span>;
}

function Polaroid({
  src,
  onOpen,
  caption,
  emptyText,
  tape = 0,
  tilt = 0,
  className = "",
}: {
  src?: string;
  onOpen?: () => void;
  caption?: ReactNode;
  emptyText: ReactNode;
  tape?: number;
  tilt?: number;
  className?: string;
}) {
  return (
    <div className={`polaroid ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      <Tape variant={tape} style={{ top: "-0.8em", left: "50%", transform: "translateX(-50%) rotate(-3deg)" }} />
      {src ? (
        <button className="shot" onClick={onOpen} data-noflip title="tap to zoom">
          <img src={src} alt="" draggable={false} />
          <span className="zoomhint">⤢ zoom</span>
        </button>
      ) : (
        <div className="shot empty">
          <span>{emptyText}</span>
        </div>
      )}
      {caption && <div className="cap">{caption}</div>}
    </div>
  );
}

/* ---------- pages ---------- */

const COVER_DOODLES = [
  { t: "{ }", x: 14, y: 6, r: -12, s: 1.6 },
  { t: "O(n)", x: 70, y: 4, r: 8, s: 1.1 },
  { t: "i++", x: 84, y: 30, r: 14, s: 1 },
  { t: "[0,1,2]", x: 12, y: 40, r: -8, s: 0.9 },
  { t: "→", x: 86, y: 52, r: 0, s: 1.6 },
  { t: "≤", x: 16, y: 64, r: 10, s: 1.4 },
  { t: "dp[i]", x: 78, y: 72, r: -10, s: 1 },
  { t: "★", x: 46, y: 95, r: 0, s: 1 },
  { t: "log n", x: 60, y: 90, r: 6, s: 0.9 },
];

function Cover({ ctx }: { ctx: PageCtx }) {
  const data = ctx.data;
  const c = data.challenge;
  const solved = data.problems.length;
  return (
    <div className="pg cover cover2">
      <div className="cv-doodles" aria-hidden>
        {COVER_DOODLES.map((d, i) => (
          <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, transform: `rotate(${d.r}deg)`, fontSize: `${d.s * 1.3}em` }}>
            {d.t}
          </span>
        ))}
      </div>
      <div className="cv-spiral" aria-hidden>
        {Array.from({ length: 15 }).map((_, i) => (
          <i key={i} />
        ))}
      </div>

      <div className="cv-inner">
        <div className="cv-title">
          <Tape variant={0} style={{ top: "-0.7em", left: "-0.6em", transform: "rotate(-30deg)" }} />
          <Tape variant={3} style={{ top: "-0.6em", right: "-0.7em", transform: "rotate(28deg)" }} />
          <div className="cv-vol mono">{c ? `${c.name} ✦ ${c.start.slice(0, 4)}` : `vol. 01 ✦ since ${data.startedOn}`}</div>
          <h1>
            <span className={`cv-dsa ${c ? "cv-c45" : ""}`}>{c ? `commit ${c.days}` : "DSA"}</span>
            <span className="cv-sb">{c ? "DSA scratchbook" : "scratchbook"}</span>
          </h1>
        </div>

        <div className="cv-polaroid">
          <div className="cv-photo">{c ? <CoverDays ctx={ctx} /> : <CoverTree />}</div>
          <div className="cv-cap hand">{c ? `${shortDate(c.start)} to ${shortDate(dayDate(c, c.days))} ♡` : "my little binary tree ♡"}</div>
          <CoverBadge ctx={ctx} />
        </div>

        <div className="cv-name">
          <div className="cv-line">
            <span className="mono">name</span>
            <span className="hand cv-owner">{data.owner}</span>
          </div>
          <div className="cv-line">
            <span className="mono">motto</span>
            <span className="hand cv-motto">{data.coverLine}</span>
          </div>
        </div>
        <div className="cv-foot mono">
          {c ? `${data.problems.filter((p) => p.commit45).length} of ${c.days * c.perDay} solved` : `${solved} problem${solved === 1 ? "" : "s"} inside`} · drag the corner →
        </div>
      </div>

      <Sticker className="wiggle" name="heart" style={{ top: "3.5%", right: "8%", width: "2.6em", height: "2.6em", transform: "rotate(14deg)" }} />
      <Sticker className="wiggle" name="star" style={{ top: "47%", left: "15%", width: "2.6em", height: "2.6em", transform: "rotate(-14deg)" }} />
      <Sticker className="wiggle" name="bunny" style={{ top: "40%", right: "6%", width: "3em", height: "3em", transform: "rotate(10deg)" }} />
      <Sticker className="wiggle" name="sparkle" style={{ top: "30%", right: "11%", width: "1.7em", height: "1.7em" }} />
    </div>
  );
}

function CoverTree() {
  const nodes = [
    { x: 100, y: 26, c: "#ffb3c7" },
    { x: 56, y: 76, c: "#bfe8cc" },
    { x: 144, y: 76, c: "#ffe28a" },
    { x: 30, y: 126, c: "#cdbdff" },
    { x: 82, y: 126, c: "#ffd1b8" },
    { x: 170, y: 126, c: "#bfe0ff" },
  ];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]];
  return (
    <svg className="cover-tree" viewBox="0 0 200 152" aria-hidden>
      {edges.map(([a, b]) => (
        <line key={`${a}${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke="#fffaf5" strokeWidth={5} strokeLinecap="round" />
      ))}
      {nodes.map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y})`}>
          <circle r={19} fill={n.c} stroke="#6b3f6e" strokeWidth={2.5} />
          <circle cx={-6} cy={-2} r={2.2} fill="#3b2f2f" />
          <circle cx={6} cy={-2} r={2.2} fill="#3b2f2f" />
          <path d="M-4 4 Q0 8 4 4" stroke="#3b2f2f" strokeWidth={2} fill="none" strokeLinecap="round" />
          <ellipse cx={-11} cy={4} rx={3} ry={1.8} fill="#ff8fab" opacity={0.7} />
          <ellipse cx={11} cy={4} rx={3} ry={1.8} fill="#ff8fab" opacity={0.7} />
        </g>
      ))}
    </svg>
  );
}

function InsideCover({ data }: { data: BookData }) {
  const by = (d: Difficulty) => data.problems.filter((p) => p.difficulty === d).length;
  const rows: [Difficulty, number][] = [["Easy", by("Easy")], ["Medium", by("Medium")], ["Hard", by("Hard")]];
  return (
    <div className="pg paper kraft inside-cover">
      <div className="belongs">
        <div className="mono small">this scratchbook belongs to</div>
        <div className="hand owner">{data.owner}</div>
        <div className="rule" />
        <div className="mono small">started · {data.startedOn}</div>
      </div>

      <div className="statcard">
        <Tape variant={2} style={{ top: "-0.7em", left: "12%", transform: "rotate(-6deg)" }} />
        <div className="mono small">progress so far</div>
        <div className="bigstat">
          {data.problems.length}
          <span className="hand"> solved</span>
        </div>
        <div className="ic-chips">
          {rows.map(([d, n]) => (
            <span key={d} className={`ic-chip chip-${d.toLowerCase()}`}>
              <b>{n}</b> {d.toLowerCase()}
            </span>
          ))}
        </div>
        <div className="mono small" style={{ marginTop: ".55em" }}>
          {data.topics.length} chapter{data.topics.length === 1 ? "" : "s"} · charts on p. {data.pages.findIndex((x) => x.kind === "stats")} →
        </div>
      </div>

      <div className="howto hand">
        <b>how to read me:</b>
        <br />→ drag a page corner to turn it
        <br />→ or tap a page / use arrow keys
        <br />→ press t for today&apos;s page
        <br />→ tap any photo to zoom in
        <br />→ press b to tuck in a bookmark
        <br />→ press d to doodle or stick notes
      </div>
      <Sticker name="bear" style={{ bottom: "4%", right: "6%", width: "4.2em", height: "4.2em", transform: "rotate(8deg)" }} />
      <Sticker name="heart" style={{ top: "4%", right: "8%", width: "2.6em", height: "2.6em", transform: "rotate(14deg)" }} />
      <PageNo n={1} />
    </div>
  );
}

function IndexPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "index" }>; ctx: PageCtx; n: number }) {
  return (
    <div className="pg paper lined index-page">
      <div className="pg-head">
        <span className="bignum outline">✦</span>
        <div className="head-meta">
          <span>contents</span>
          <span>{pg.parts > 1 ? `${pg.part}/${pg.parts}` : ""}</span>
        </div>
      </div>
      <h2 className="serif title-xl">
        what&apos;s <em>inside</em>
      </h2>
      {pg.entries.length === 0 && (
        <div className="hand empty-note">
          no problems yet!
          <br />
          add a folder in <code>public/problems/</code> ✎
        </div>
      )}
      <ul className="toc">
        {pg.entries.map((e, i) =>
          e.type !== "problem" ? (
            <li key={i} className="toc-topic">
              <button data-noflip onClick={() => ctx.goTo(e.page)}>
                <span className="chip" style={{ background: e.color }}>
                  {e.type === "week" ? `week ${e.num}` : `ch.${pad(e.num)}`}
                </span>
                <span className="serif">{e.label}</span>
                <span className="leader" />
                <span className="mono">{e.page}</span>
              </button>
            </li>
          ) : (
            <li key={i} className="toc-problem">
              <button data-noflip onClick={() => ctx.goTo(e.page)}>
                <span className={`dot dot-${e.difficulty?.toLowerCase() ?? "none"}`} />
                <span className="mono dim">#{pad(e.seq)}</span>
                <span className="toc-label">{e.label}</span>
                <span className="leader" />
                <span className="mono">{e.page}</span>
              </button>
            </li>
          ),
        )}
      </ul>
      {pg.part === pg.parts && (
        <button className="toc-extra hand" data-noflip onClick={() => ctx.goTo(ctx.data.pages.findIndex((x) => x.kind === "stats"))}>
          ✦ the numbers &amp; revision board →
        </button>
      )}
      {pg.part === pg.parts && ctx.data.challenge && (
        <button className="toc-extra hand" data-noflip onClick={() => ctx.goTo(ctx.data.pages.findIndex((x) => x.kind === "challenge"))}>
          ✦ all 45 days →
        </button>
      )}
      <Scatter seed={`index${pg.part}`} count={1} slots={[{ bottom: "3%", right: "6%" }, { bottom: "4%", left: "40%" }]} />
      <PageNo n={n} />
    </div>
  );
}

function TopicTitle({ pg, n }: { pg: Extract<PageDesc, { kind: "topicTitle" }>; n: number }) {
  return (
    <div className="pg paper topic-title" style={{ background: pg.topic.color }}>
      <div className="mono small chapter-k">chapter</div>
      <div className="chapter-num">{pad(pg.topic.num)}</div>
      <h2 className="serif chapter-name">{pg.topic.name}</h2>
      <div className="hand chapter-count">
        {pg.count} problem{pg.count === 1 ? "" : "s"} in here ♡
      </div>
      <Tape variant={pg.topic.num} style={{ top: "4%", right: "10%", transform: "rotate(18deg)" }} />
      <Scatter
        seed={`topic${pg.topic.name}`}
        count={3}
        size={[3.6, 5.4]}
        slots={[{ bottom: "6%", left: "8%" }, { bottom: "10%", right: "10%" }, { top: "40%", right: "6%" }, { top: "14%", left: "52%" }]}
      />
      <PageNo n={n} />
    </div>
  );
}

function TopicGrid({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "topicGrid" }>; ctx: PageCtx; n: number }) {
  const cells = pg.problems.length;
  return (
    <div className="pg paper cream topic-grid">
      <div className="grid-head">
        <span className="serif">{pg.topic.name}</span>
        <span className="mono small">ch.{pad(pg.topic.num)}</span>
      </div>
      <div className="cal">
        {Array.from({ length: cells }).map((_, i) => {
          const p = pg.problems[i];
          if (!p)
            return (
              <div className="cal-cell blank" key={i}>
                <span className="mono dim">{i + 1}</span>
              </div>
            );
          return (
            <button
              key={i}
              className={`cal-cell ${ctx.user.rev[p.slug]?.stamp ? "stamped" : ""}`}
              data-noflip
              onClick={() => ctx.goTo(pg.startPage[i])}
              style={{ "--accent": pg.topic.color, "--st": ctx.user.rev[p.slug]?.stamp ? STAMPS[ctx.user.rev[p.slug]!.stamp!].color : undefined } as CSSProperties}
            >
              <span className="mono dim">{pad(p.seq)}</span>
              <span className="cal-title">{p.title}</span>
              {ctx.user.rev[p.slug]?.stamp && <span className="cal-stamp">{STAMPS[ctx.user.rev[p.slug]!.stamp!].emoji}</span>}
              {isDue(ctx.user.rev[p.slug]) && <span className="cal-due hand">revise!</span>}
              <span className={`dot dot-${p.difficulty?.toLowerCase() ?? "none"}`} />
            </button>
          );
        })}
      </div>
      <div className="hand grid-foot">tap a box to jump there →</div>
      <PageNo n={n} />
    </div>
  );
}

/* ---------- a problem = one spread ---------- */

/** LEFT page: statement + constraints, short notes photo, similar problems */
function ProblemPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "problem" }>; ctx: PageCtx; n: number }) {
  const p = pg.p;
  const r = rng(p.slug);
  const paras = (p.statement ?? "").split(/\n\s*\n/).filter((x) => x.trim());
  const len =
    (p.statement?.length ?? 0) +
    p.constraints.join(" ").length +
    p.examples.reduce((s, e) => s + e.input.length + e.output.length + 12, 0);
  const fontSize = len < 260 ? 0.8 : len < 400 ? 0.72 : len < 560 ? 0.65 : 0.58;
  const notes = p.notes;
  return (
    <div className="pg paper tinted lp" style={{ "--accent": pg.color } as CSSProperties}>
      <div className="lp-head">
        <span className="bignum">{pad(p.seq)}</span>
        <div className="lp-titlebox">
          <h2 className="serif ptitle">{p.title}</h2>
          <div className="srcline">
            <span className="mono">{p.topic.toLowerCase()}</span>
            {p.number ? <span className="mono">· #{p.number}</span> : null}
            {p.commit45 ? <span className="mono c45-tag">day {p.commit45.day}/45</span> : null}
            {p.links.map((l) => (
              <a key={l.url} className="hand" href={l.url} target="_blank" rel="noreferrer" data-noflip>
                {l.label.toLowerCase()} ↗
              </a>
            ))}
          </div>
          <PatternRow p={p} ctx={ctx} />
        </div>
      </div>

      <section className="stmt" style={{ fontSize: `${fontSize}em`, transform: `rotate(${(r() * 1.2 - 0.6).toFixed(2)}deg)` }}>
        <Tape variant={Math.floor(r() * 5)} style={{ top: "-0.75em", right: "12%", transform: "rotate(4deg)", fontSize: "1.1em" }} />
        <div className="stmt-label">the problem</div>
        {paras.length > 0 ? (
          paras.map((t, i) => (
            <p key={i} className="stmt-text">
              {t}
            </p>
          ))
        ) : p.question[0] ? (
          <button className="stmt-img" data-noflip onClick={() => ctx.openImages(p.question.map((q) => q.src), 0, `${p.title} · question`)}>
            <img src={p.question[0].src} alt="" draggable={false} />
          </button>
        ) : (
          <p className="stmt-text dim">
            write it in <code>&quot;statement&quot;</code> inside info.json ✎
          </p>
        )}
        {p.examples.length > 0 && (
          <div className="examples">
            {p.examples.map((e, i) => (
              <div key={i} className="ex">
                <span className="ex-in">{e.input}</span>
                <span className="ex-arrow">→</span>
                <span className="ex-out">{e.output}</span>
              </div>
            ))}
          </div>
        )}
        {p.constraints.length > 0 && (
          <>
            <div className="stmt-label">constraints</div>
            <ul className="cons">
              {p.constraints.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className="lp-bottom">
        <div className="lp-notes">
          {notes.length > 1 && <div className="stack-behind" />}
          <Polaroid
            className="full"
            src={notes[0]?.src}
            onOpen={() => ctx.openImages(notes.map((x) => x.src), 0, `${p.title} · short notes`)}
            caption={notes.length > 1 ? `short notes (+${notes.length - 1})` : "short notes"}
            emptyText={
              <>
                ✎ your notes photo
                <br />
                <code>notes.jpg</code>
              </>
            }
            tape={Math.floor(r() * 5)}
            tilt={r() * 2.4 - 1.6}
          />
        </div>
        <div className="lp-side">
          <div className="sim-card" style={{ transform: `rotate(${(r() * 2.4 - 0.6).toFixed(2)}deg)` }}>
            <svg className="sim-clip" viewBox="0 0 24 60" aria-hidden>
              <path
                d="M8 54 V14 a6 6 0 0 1 12 0 V46 a9 9 0 0 1 -18 0 V20"
                fill="none"
                stroke="#b9b3c9"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
            <div className="sim-head">
              <span className="serif">
                similar <em>concepts</em>
              </span>
              <span className="mono">
                {p.related.filter((x) => x.done).length}/{p.related.length || 0}
              </span>
            </div>
            <ol className="sim-lines">
              {Array.from({ length: p.related.length }).map((_, i) => {
                const it = p.related[i];
                return (
                  <li key={i} className={it ? (it.done ? "done" : "") : "blank"}>
                    <span className="sim-no">{it?.done ? "✓" : i + 1}</span>
                    {it ? (
                      it.url ? (
                        <a href={it.url} target="_blank" rel="noreferrer" data-noflip>
                          {it.title}
                        </a>
                      ) : (
                        <span className="sim-t">{it.title}</span>
                      )
                    ) : (
                      <span className="sim-dots" />
                    )}
                  </li>
                );
              })}
            </ol>
            {p.related.length === 0 && <div className="hand sim-empty">{SIM_JOKES[Math.floor(r() * SIM_JOKES.length)]}</div>}
            <Sticker name="sparkle" style={{ right: "-0.6em", bottom: "-0.6em", width: "1.9em", height: "1.9em" }} />
          </div>
        </div>
      </div>
      {isDue(ctx.user.rev[p.slug]) ? (
        <div className="revise-me hand">
          revise
          <br />
          me!
        </div>
      ) : (
        <Scatter seed={p.slug + "L"} count={1} size={[2.4, 3]} slots={[{ top: "1.5%", right: "3%" }]} />
      )}
      <PageNo n={n} />
    </div>
  );
}

const SIM_JOKES = [
  "coming soon… they're still stuck in TLE ⏳",
  "404: similar problems not found (yet) 🙈",
  "the cousins of this problem are on vacation 🏖️",
  "loading… please don't refresh, I'm fragile 🥺",
  "reserved seat. cnt = 0 for now 🪑",
  "under construction 🚧 — bring snacks",
];

/* ---- packing any number of photos into one page ---- */

const COLLAGE_RATIO = 1.2; // height / width of the photo area on the right page
const GAP = 0.045;
const MAX_TILES = 9;

type Cell = { x: number; y: number; w: number; h: number; i: number };

/** tries every way to split the photos into rows (in order) and keeps the one that shows them biggest */
export function collage(aspects: number[], ratio = COLLAGE_RATIO): Cell[] {
  const n = aspects.length;
  if (!n) return [];
  let best: { score: number; cells: Cell[] } | null = null;
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    const rows: number[][] = [[]];
    for (let i = 0; i < n; i++) {
      rows[rows.length - 1].push(i);
      if (i < n - 1 && mask & (1 << i)) rows.push([]);
    }
    const hs = rows.map((r) => (1 - GAP * (r.length - 1)) / r.reduce((s, i) => s + aspects[i], 0));
    const total = hs.reduce((a, b) => a + b, 0) + GAP * (rows.length - 1);
    const s = Math.min(1, ratio / total);
    let area = 0;
    let smallest = Infinity;
    rows.forEach((r, k) =>
      r.forEach((i) => {
        const a = (hs[k] * s) ** 2 * aspects[i];
        area += a;
        smallest = Math.min(smallest, a);
      }),
    );
    const score = area + smallest * n * 0.6;
    if (best && score <= best.score) continue;
    const cells: Cell[] = [];
    let y = (ratio - total * s) / 2;
    rows.forEach((r, k) => {
      const h = hs[k] * s;
      let x = (1 - s) / 2;
      r.forEach((i) => {
        const w = h * aspects[i];
        cells.push({ x, y, w, h, i });
        x += w + GAP * s;
      });
      y += h + GAP * s;
    });
    best = { score, cells };
  }
  return best!.cells;
}

/** RIGHT page: every solution photo, laid out to fill the page */
function SolutionPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "solution" }>; ctx: PageCtx; n: number }) {
  const p = pg.p;
  const imgs = p.solution;
  const shown = imgs.length > MAX_TILES ? imgs.slice(0, MAX_TILES - 1) : imgs;
  const extra = imgs.length - shown.length;
  const aspects = shown.map((im) => im.w / im.h);
  if (extra > 0) aspects.push(0.85);
  const cells = collage(aspects);
  const r = rng(p.slug + "R");
  const open = (i: number) => ctx.openImages(imgs.map((x) => x.src), i, `${p.title} · my solution`);
  return (
    <div className="pg paper dots rp" style={{ "--accent": pg.color } as CSSProperties}>
      <div className="img-head">
        <span className="highlight serif" style={{ background: `linear-gradient(transparent 55%, ${pg.color} 55%)` }}>
          my solution
        </span>
        <span className="mono small dim">
          #{pad(p.seq)} {p.title}
          {imgs.length > 1 ? ` · ${imgs.length} pages` : ""}
        </span>
      </div>
      <div className="collage">
        {imgs.length > 0 && ctx.user.prefs.hide && !ctx.revealed.has(p.slug) && <FoldCover onOpen={() => ctx.reveal(p.slug)} />}
        {imgs.length === 0 ? (
          <Polaroid
            className="full"
            emptyText={
              <>
                ✎ your solution pages go here
                <br />
                <code>solution-1.jpg</code>, <code>solution-2.jpg</code> …
              </>
            }
            tape={1}
          />
        ) : (
          cells.map((c) => {
            const isMore = c.i >= shown.length;
            const tilt = (r() * 3 - 1.5) * (cells.length > 1 ? 1 : 0.4);
            const style: CSSProperties = {
              left: `${c.x * 100}%`,
              top: `${(c.y / COLLAGE_RATIO) * 100}%`,
              width: `${c.w * 100}%`,
              height: `${(c.h / COLLAGE_RATIO) * 100}%`,
              transform: `rotate(${tilt.toFixed(2)}deg)`,
              zIndex: 2 + (c.i % 3),
            };
            if (isMore)
              return (
                <button key="more" className="tile more sticky" style={style} data-noflip onClick={() => open(shown.length)}>
                  <span className="hand">+{extra} more pages</span>
                  <span className="mono small">tap to flip through</span>
                </button>
              );
            return (
              <div key={c.i} className="tile" style={style}>
                <Polaroid
                  className="full snug"
                  src={shown[c.i].src}
                  onOpen={() => open(c.i)}
                  emptyText=""
                  tape={Math.floor(r() * 5)}
                />
                {shown.length > 1 && <span className="tile-no hand">{c.i + 1}</span>}
              </div>
            );
          })
        )}
      </div>
      <div className="rp-foot">
        <RevisionCard p={p} ctx={ctx} />
        {p.complexity && (p.complexity.time || p.complexity.space) && (
          <div className="sticky cx-note">
            {p.complexity.time && (
              <div>
                <b>TC</b> {p.complexity.time}
              </div>
            )}
            {p.complexity.space && (
              <div>
                <b>SC</b> {p.complexity.space}
              </div>
            )}
          </div>
        )}
      </div>
      <StampMark stamp={ctx.user.rev[p.slug]?.stamp} date={ctx.user.rev[p.slug]?.last} />
      <PageNo n={n} />
    </div>
  );
}

function Filler({ pg, n }: { pg: Extract<PageDesc, { kind: "filler" }>; n: number }) {
  const r = rng(pg.seed + n);
  const quote = QUOTES[Math.floor(r() * QUOTES.length)];
  const papers = ["pink-p", "mint-p", "lav-p", "butter-p", "sky-p"];
  return (
    <div className={`pg paper ${papers[Math.floor(r() * papers.length)]} filler`}>
      <div className="doodle-label mono small">doodle zone</div>
      <div className="quote-card" style={{ transform: `rotate(${(r() * 6 - 3).toFixed(1)}deg)` }}>
        <Tape variant={Math.floor(r() * 5)} style={{ top: "-0.8em", left: "30%", transform: "rotate(-4deg)" }} />
        <div className="hand">{quote}</div>
      </div>
      <Scatter
        seed={pg.seed + n}
        count={4}
        size={[3.4, 5.2]}
        slots={[{ top: "8%", left: "8%" }, { top: "10%", right: "10%" }, { bottom: "10%", left: "10%" }, { bottom: "8%", right: "8%" }, { top: "68%", left: "42%" }]}
      />
      <PageNo n={n} />
    </div>
  );
}

function BackInner({ data, n }: { data: BookData; n: number }) {
  return (
    <div className="pg paper kraft back-inner">
      <div className="serif title-xl center" style={{ marginTop: "30%" }}>
        to be <em>continued</em>…
      </div>
      <div className="hand center" style={{ fontSize: "1.4em", marginTop: ".6em" }}>
        {data.problems.length} down, many more to go ✦
      </div>
      <Sticker name="gotthis" style={{ bottom: "12%", left: "50%", width: "6em", height: "6em", transform: "translateX(-50%) rotate(-8deg)" }} />
      <PageNo n={n} />
    </div>
  );
}

function BackCover({ ctx }: { ctx: PageCtx }) {
  const data = ctx.data;
  return (
    <div className="pg cover back-cover">
      <div className="cover-blobs">
        <i style={{ top: "5%", left: "30%", width: "70%", background: "#d8ccff" }} />
        <i style={{ top: "65%", left: "-20%", width: "65%", background: "#ffd1e6" }} />
      </div>
      <div className="back-blurb">
        {data.challenge ? (
          <BackBlurb ctx={ctx} />
        ) : (
          <div className="serif" style={{ fontSize: "1.8em" }}>
            <em>see you</em> in the next problem
          </div>
        )}
        {!data.challenge && <div className="barcode" />}
        <div className="mono small">
          {data.title.toUpperCase()} · {data.owner.toUpperCase()}
        </div>
      </div>
      <Sticker className="wiggle" name="cloud" style={{ top: "12%", left: "14%", width: "5em", height: "3.5em" }} />
      <Sticker className="wiggle" name="heart" style={{ top: "30%", right: "16%", width: "2.6em", height: "2.6em" }} />
    </div>
  );
}

export function PageView({ pg, n, ctx }: { pg: PageDesc; n: number; ctx: PageCtx }) {
  switch (pg.kind) {
    case "cover":
      return <Cover ctx={ctx} />;
    case "insideCover":
      return <InsideCover data={ctx.data} />;
    case "index":
      return <IndexPage pg={pg} ctx={ctx} n={n} />;
    case "topicTitle":
      return <TopicTitle pg={pg} n={n} />;
    case "topicGrid":
      return <TopicGrid pg={pg} ctx={ctx} n={n} />;
    case "problem":
      return <ProblemPage pg={pg} ctx={ctx} n={n} />;
    case "solution":
      return <SolutionPage pg={pg} ctx={ctx} n={n} />;
    case "stats":
      return <StatsPage pg={pg} ctx={ctx} n={n} />;
    case "challenge":
      return <ChallengePage pg={pg} ctx={ctx} n={n} />;
    case "day":
      return <DayPage pg={pg} ctx={ctx} n={n} />;
    case "mistakes":
      return <MistakesPage pg={pg} ctx={ctx} n={n} />;
    case "filler":
      return <Filler pg={pg} n={n} />;
    case "backInner":
      return <BackInner data={ctx.data} n={n} />;
    case "backCover":
      return <BackCover ctx={ctx} />;
  }
}

export function problemOf(pg: PageDesc): Problem | undefined {
  return "p" in pg ? pg.p : undefined;
}
