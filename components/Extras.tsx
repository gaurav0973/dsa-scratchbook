"use client";
import { useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import type { PageDesc, Problem } from "@/lib/types";
import {
  STAMPS,
  addDays,
  daysUntil,
  isDue,
  patternsOf,
  today,
  uid,
  updateUser,
  type Note,
  type Stamp,
  type Stroke,
  type UserState,
} from "@/lib/userState";
import { Sticker, Tape, rng } from "./Stickers";
import type { PageCtx } from "./Pages";

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/* ================= pattern tags ================= */

export function allPatterns(user: UserState, problems: Problem[]) {
  const seen = new Map<string, string>();
  problems.forEach((p) => patternsOf(user, p.slug, p.patterns).forEach((x) => seen.has(x.toLowerCase()) || seen.set(x.toLowerCase(), x)));
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function PatternRow({ p, ctx }: { p: Problem; ctx: PageCtx }) {
  const list = patternsOf(ctx.user, p.slug, p.patterns);
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState("");
  const r = rng(p.slug + "pat");
  const add = () => {
    const name = v.trim().replace(/\s+/g, " ");
    setAdding(false);
    setV("");
    if (!name || list.some((x) => x.toLowerCase() === name.toLowerCase())) return;
    updateUser((s) => {
      (s.patterns[p.slug] ??= []).push(name);
    });
  };
  const known = allPatterns(ctx.user, ctx.data.problems).filter((x) => !list.some((y) => y.toLowerCase() === x.toLowerCase()));
  return (
    <div className="patterns">
      <span className="mono pat-k">patterns</span>
      {list.map((name, i) => (
        <button
          key={name}
          className="pat hand"
          data-noflip
          title="see every problem with this pattern"
          onClick={() => ctx.openPattern(name)}
          style={{ "--r": `${(r() * 4 - 2).toFixed(1)}deg`, "--c": PAT_COLORS[i % PAT_COLORS.length] } as CSSProperties}
        >
          {name}
        </button>
      ))}
      {adding ? (
        <>
          <input
            className="pat-input hand"
            autoFocus
            list={`pat-${p.slug}`}
            value={v}
            maxLength={32}
            placeholder="pattern name…"
            onChange={(e) => setV(e.target.value)}
            onBlur={add}
            onKeyDown={(e) => {
              if (e.key === "Enter") add();
              if (e.key === "Escape") {
                setV("");
                setAdding(false);
              }
            }}
          />
          <datalist id={`pat-${p.slug}`}>
            {known.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
        </>
      ) : (
        <button className="pat add mono" data-noflip onClick={() => setAdding(true)}>
          + pattern
        </button>
      )}
    </div>
  );
}
const PAT_COLORS = ["#ffe08a", "#c9f0dd", "#d9d0ff", "#ffd1e3", "#cfe8ff"];

/* ================= revision: stamps + reminders ================= */

export function stampIt(slug: string, k: Stamp) {
  updateUser((s) => {
    const x = (s.rev[slug] ??= {});
    x.stamp = k;
    x.last = today();
    x.due = addDays(STAMPS[k].days);
    (x.log ??= []).push({ d: today(), s: k });
  });
}

export function dueText(due?: string) {
  if (!due) return "no revision planned";
  const n = daysUntil(due);
  if (n < 0) return `overdue by ${-n} day${n === -1 ? "" : "s"}!`;
  if (n === 0) return "revise today!";
  return `revise in ${n} day${n === 1 ? "" : "s"} · ${fmtDate(due)}`;
}

export function RevisionCard({ p, ctx }: { p: Problem; ctx: PageCtx }) {
  const r = ctx.user.rev[p.slug];
  const setDue = (d: number | null) =>
    updateUser((s) => {
      const x = (s.rev[p.slug] ??= {});
      if (d === null) delete x.due;
      else x.due = addDays(d);
    });
  const n = r?.due ? daysUntil(r.due) : null;
  return (
    <div className={`rev-card ${isDue(r) ? "due" : ""}`}>
      <Tape variant={3} style={{ top: "-0.7em", left: "40%", transform: "rotate(-3deg)", fontSize: "0.8em" }} />
      <div className="rev-row">
        <span className="mono rev-k">how did it go?</span>
        {(Object.keys(STAMPS) as Stamp[]).map((k) => (
          <button
            key={k}
            data-noflip
            className={`rev-stamp ${r?.stamp === k ? "on" : ""}`}
            style={{ "--c": STAMPS[k].color } as CSSProperties}
            title={`${STAMPS[k].label} → revise in ${STAMPS[k].days} days`}
            onClick={() => stampIt(p.slug, k)}
          >
            <span>{STAMPS[k].emoji}</span>
            <small>{STAMPS[k].label}</small>
          </button>
        ))}
      </div>
      <div className="rev-row">
        <span className="mono rev-k">revise in</span>
        {[3, 7, 30].map((d) => (
          <button key={d} data-noflip className={`rev-day mono ${n === d ? "on" : ""}`} onClick={() => setDue(d)}>
            {d}d
          </button>
        ))}
        {r?.due && (
          <button data-noflip className="rev-day mono x" title="no reminder" onClick={() => setDue(null)}>
            ×
          </button>
        )}
      </div>
      <div className="hand rev-when">{dueText(r?.due)}</div>
    </div>
  );
}

/** the rubber-stamp mark on a solution page */
export function StampMark({ stamp, date }: { stamp?: Stamp; date?: string }) {
  if (!stamp) return null;
  const s = STAMPS[stamp];
  return (
    <div className="stamp-mark" style={{ "--c": s.color } as CSSProperties} aria-label={s.label}>
      <span className="sm-emoji">{s.emoji}</span>
      <span className="sm-label">{s.label}</span>
      {date && <span className="sm-date mono">{fmtDate(date)}</span>}
    </div>
  );
}

/* ================= hide-the-solution ================= */

export function FoldCover({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  return (
    <button
      className={`fold ${opening ? "opening" : ""}`}
      data-noflip
      onClick={() => {
        if (opening) return;
        setOpening(true);
        setTimeout(onOpen, 650);
      }}
    >
      <span className="fold-flap" />
      <span className="fold-body">
        <span className="fold-emoji">🙈</span>
        <span className="hand fold-t">try it yourself first!</span>
        <span className="mono small fold-s">tap to unfold the solution</span>
      </span>
    </button>
  );
}

/* ================= stats (hand-sketched) ================= */

function sketchRect(x: number, y: number, w: number, h: number, seed: string) {
  const r = rng(seed);
  const j = (a = 1.6) => (r() - 0.5) * a;
  const one = () =>
    `M${x + j()},${y + h + j()} L${x + j()},${y + j()} L${x + w + j()},${y + j()} L${x + w + j()},${y + h + j()}`;
  return `${one()} ${one()}`;
}

function weekStart(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

function Hatch({ id, color }: { id: string; color: string }) {
  return (
    <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
      <rect width="5" height="5" fill={color} opacity="0.45" />
      <line x1="0" y1="0" x2="0" y2="5" stroke={color} strokeWidth="2.2" />
    </pattern>
  );
}

const DIFF = [
  { k: "Easy", c: "#58c08a" },
  { k: "Medium", c: "#f0a63a" },
  { k: "Hard", c: "#e0607e" },
] as const;

export function StatsPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "stats" }>; ctx: PageCtx; n: number }) {
  return pg.part === 1 ? <StatsCharts ctx={ctx} n={n} /> : <RevisionBoard ctx={ctx} n={n} />;
}

function StatsCharts({ ctx, n }: { ctx: PageCtx; n: number }) {
  const ps = ctx.data.problems;
  const byDiff = DIFF.map((d) => ({ ...d, v: ps.filter((p) => p.difficulty === d.k).length }));
  const maxD = Math.max(1, ...byDiff.map((d) => d.v));

  // last 8 weeks
  const now = weekStart(new Date());
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const s = new Date(now);
    s.setDate(s.getDate() - (7 - i) * 7);
    return s;
  });
  const perWeek = weeks.map((w) => {
    const end = new Date(w);
    end.setDate(end.getDate() + 7);
    return ps.filter((p) => {
      if (!p.date) return false;
      const [y, m, d] = p.date.split("-").map(Number);
      const t = new Date(y, m - 1, d);
      return t >= w && t < end;
    }).length;
  });
  const maxW = Math.max(1, ...perWeek);

  const byTopic = ctx.data.topics
    .map((t) => ({ t, v: ps.filter((p) => p.topic === t.name).length }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 6);
  const maxT = Math.max(1, ...byTopic.map((x) => x.v));

  return (
    <div className="pg paper dots stats-page">
      <div className="st-head">
        <h2 className="serif title-xl">
          the <em>numbers</em>
        </h2>
        <span className="hand dim">how it&apos;s going ✦</span>
      </div>

      <div className="st-row">
        <div className="st-big">
          <span className="serif st-num">{ps.length}</span>
          <span className="hand">solved</span>
        </div>
        <svg className="st-svg diff" viewBox="0 0 160 72" aria-label="by difficulty">
          <defs>
            {byDiff.map((d) => (
              <Hatch key={d.k} id={`h-${d.k}`} color={d.c} />
            ))}
          </defs>
          {byDiff.map((d, i) => {
            const h = (d.v / maxD) * 46;
            const x = 14 + i * 50;
            return (
              <g key={d.k}>
                <path d={`M${x - 2},${55 - h} h28 v${h} h-28z`} fill={`url(#h-${d.k})`} />
                <path d={sketchRect(x - 2, 55 - h, 28, h, d.k)} fill="none" stroke="#3b2f2f" strokeWidth="1" />
                <text x={x + 12} y={52 - h} textAnchor="middle" className="st-t">
                  {d.v}
                </text>
                <text x={x + 12} y={67} textAnchor="middle" className="st-t small">
                  {d.k.toLowerCase()}
                </text>
              </g>
            );
          })}
          <path d="M2,55.5 Q80,54 158,56" stroke="#3b2f2f" strokeWidth="1.2" fill="none" />
        </svg>
      </div>

      <div className="st-label mono">solved per week</div>
      <svg className="st-svg wide" viewBox="0 0 300 92" aria-label="solved per week">
        <defs>
          <Hatch id="h-week" color="#c9a8ff" />
        </defs>
        {perWeek.map((v, i) => {
          const h = (v / maxW) * 58;
          const x = 10 + i * 36;
          return (
            <g key={i}>
              {v > 0 && <path d={`M${x},${72 - h} h24 v${h} h-24z`} fill="url(#h-week)" />}
              {v > 0 && <path d={sketchRect(x, 72 - h, 24, h, "w" + i)} fill="none" stroke="#3b2f2f" strokeWidth="1" />}
              <text x={x + 12} y={v > 0 ? 68 - h : 68} textAnchor="middle" className="st-t">
                {v || ""}
              </text>
              <text x={x + 12} y={86} textAnchor="middle" className="st-t small">
                {weeks[i].getDate()}/{weeks[i].getMonth() + 1}
              </text>
            </g>
          );
        })}
        <path d="M2,72.5 Q150,71 298,73" stroke="#3b2f2f" strokeWidth="1.2" fill="none" />
        {perWeek[7] > 0 && (
          <text x={262} y={10} textAnchor="end" className="st-t small">
            this week →
          </text>
        )}
      </svg>

      <div className="st-label mono">by chapter</div>
      <div className="st-topics">
        {byTopic.map(({ t, v }) => (
          <div key={t.name} className="st-topic">
            <span className="st-tn">{t.name}</span>
            <span className="st-bar" style={{ width: `${(v / maxT) * 62}%`, background: t.color }} />
            <span className="mono st-tv">{v}</span>
          </div>
        ))}
        {byTopic.length === 0 && <div className="hand dim">nothing yet!</div>}
      </div>
      <span className="pageno">{n}</span>
    </div>
  );
}

function RevisionBoard({ ctx, n }: { ctx: PageCtx; n: number }) {
  const ps = ctx.data.problems;
  const rev = ctx.user.rev;
  const counts = (Object.keys(STAMPS) as Stamp[]).map((k) => ({ k, v: ps.filter((p) => rev[p.slug]?.stamp === k).length }));
  const scheduled = ps.filter((p) => rev[p.slug]?.due).sort((a, b) => rev[a.slug]!.due!.localeCompare(rev[b.slug]!.due!));
  const due = scheduled.filter((p) => isDue(rev[p.slug]));
  const soon = scheduled.filter((p) => !isDue(rev[p.slug])).slice(0, 5);
  const never = ps.filter((p) => !rev[p.slug]?.stamp);
  const pageOf = (p: Problem) => ctx.data.pages.findIndex((pg) => pg.kind === "problem" && pg.p.slug === p.slug);
  const row = (p: Problem, extra: string) => (
    <li key={p.slug}>
      <button data-noflip onClick={() => ctx.goTo(pageOf(p))}>
        <span>{rev[p.slug]?.stamp ? STAMPS[rev[p.slug]!.stamp!].emoji : "○"}</span>
        <span className="rb-t">
          #{pad(p.seq)} {p.title}
        </span>
        <span className="leader" />
        <span className="mono small">{extra}</span>
      </button>
    </li>
  );
  return (
    <div className="pg paper lined revboard">
      <div className="st-head">
        <h2 className="serif title-xl">
          revision <em>board</em>
        </h2>
      </div>
      <div className="rb-stamps">
        {counts.map(({ k, v }) => (
          <div key={k} className="rb-stamp" style={{ "--c": STAMPS[k].color } as CSSProperties}>
            <span className="rb-e">{STAMPS[k].emoji}</span>
            <span className="serif rb-n">{v}</span>
            <span className="mono small">{STAMPS[k].label}</span>
          </div>
        ))}
      </div>

      <div className="rb-sec">
        <div className="st-label mono">due now {due.length > 0 && <b className="rb-badge">{due.length}</b>}</div>
        <ul className="rb-list">
          {due.map((p) => row(p, daysUntil(rev[p.slug]!.due!) < 0 ? `${-daysUntil(rev[p.slug]!.due!)}d late` : "today"))}
          {due.length === 0 && <li className="hand dim rb-empty">nothing due, go solve something new ✿</li>}
        </ul>
      </div>
      <div className="rb-sec">
        <div className="st-label mono">coming up</div>
        <ul className="rb-list">
          {soon.map((p) => row(p, fmtDate(rev[p.slug]!.due!)))}
          {soon.length === 0 && <li className="hand dim rb-empty">stamp a problem to plan its revision</li>}
        </ul>
      </div>
      {never.length > 0 && (
        <div className="hand rb-never">
          {never.length} problem{never.length === 1 ? "" : "s"} never revised yet 👀
        </div>
      )}
      <Sticker name="sparkle" style={{ right: "7%", bottom: "6%", width: "2.6em", height: "2.6em" }} />
      <span className="pageno">{n}</span>
    </div>
  );
}

/* ================= "bugs I made" ================= */

export function MistakesPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "mistakes" }>; ctx: PageCtx; n: number }) {
  const topic = pg.topic.name;
  const mine = ctx.user.mistakes[topic] ?? [];
  const fromFiles = pg.problems.flatMap((p) => p.mistakes.map((text, i) => ({ id: `${p.slug}-${i}`, text, p })));
  const [text, setText] = useState("");
  const [slug, setSlug] = useState("");
  const add = () => {
    const t = text.trim();
    if (!t) return;
    updateUser((s) => {
      (s.mistakes[topic] ??= []).push({ id: uid(), text: t, slug: slug || undefined });
    });
    setText("");
  };
  const titleOf = (s?: string) => pg.problems.find((p) => p.slug === s)?.title;
  const empty = mine.length === 0 && fromFiles.length === 0;
  return (
    <div className="pg paper lined mistakes-page" style={{ "--accent": pg.topic.color } as CSSProperties}>
      <div className="st-head">
        <h2 className="serif title-xl">
          bugs I <em>made</em>
        </h2>
        <span className="mono small dim">ch.{pad(pg.topic.num)} · {topic.toLowerCase()}</span>
      </div>
      <ul className="bugs">
        {fromFiles.map((m) => (
          <li key={m.id}>
            <span className="bug-x">✗</span>
            <span className="bug-t">{m.text}</span>
            <span className="mono bug-p">{m.p.title}</span>
          </li>
        ))}
        {mine.map((m) => (
          <li key={m.id}>
            <span className="bug-x">✗</span>
            <span className="bug-t">{m.text}</span>
            {titleOf(m.slug) && <span className="mono bug-p">{titleOf(m.slug)}</span>}
            <button
              className="bug-del"
              data-noflip
              aria-label="delete"
              onClick={() =>
                updateUser((s) => {
                  s.mistakes[topic] = (s.mistakes[topic] ?? []).filter((x) => x.id !== m.id);
                })
              }
            >
              ×
            </button>
          </li>
        ))}
        {empty && <li className="hand dim bug-empty">no bugs yet. suspicious… 🐛</li>}
      </ul>
      <div className="bug-add" data-noflip>
        <input
          className="hand"
          value={text}
          maxLength={90}
          placeholder="+ write a bug… e.g. forgot the empty array"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        {pg.problems.length > 0 && (
          <select className="mono" value={slug} onChange={(e) => setSlug(e.target.value)} aria-label="which problem">
            <option value="">any problem</option>
            {pg.problems.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        )}
        <button className="mono" onClick={add}>
          add
        </button>
      </div>
      <Sticker name="mushroom" style={{ right: "8%", bottom: "17%", width: "2.8em", height: "2.8em", transform: "rotate(10deg)" }} />
      <span className="pageno">{n}</span>
    </div>
  );
}

/* ================= doodles ================= */

export type Tool = "pen" | "hl" | "erase" | "note";
export const VB_W = 1000;
export const VB_H = Math.round(1000 / 0.72);

function pathOf(pts: number[]) {
  if (pts.length < 4) return pts.length === 2 ? `M${pts[0]},${pts[1]} l0.1,0` : "";
  let d = `M${pts[0]},${pts[1]}`;
  for (let i = 2; i < pts.length - 2; i += 2) {
    const mx = (pts[i] + pts[i + 2]) / 2;
    const my = (pts[i + 1] + pts[i + 3]) / 2;
    d += ` Q${pts[i]},${pts[i + 1]} ${mx},${my}`;
  }
  d += ` L${pts[pts.length - 2]},${pts[pts.length - 1]}`;
  return d;
}

export function InkLayer({ k, strokes, ctx, live }: { k: string; strokes?: Stroke[]; ctx: PageCtx; live: boolean }) {
  const [cur, setCur] = useState<Stroke | null>(null);
  const curRef = useRef<Stroke | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tool = live ? ctx.tool : null;
  const drawing = tool === "pen" || tool === "hl" || tool === "erase";

  const at = (e: RPointerEvent) => {
    const b = svgRef.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - b.left) / b.width) * VB_W), Math.round(((e.clientY - b.top) / b.height) * VB_H)];
  };
  const eraseAt = (x: number, y: number) => {
    const list = strokes ?? [];
    const hit = list.findIndex((s) => {
      for (let i = 0; i < s.pts.length; i += 2) if (Math.hypot(s.pts[i] - x, s.pts[i + 1] - y) < 18 + s.w / 2) return true;
      return false;
    });
    if (hit >= 0)
      updateUser((s) => {
        s.ink[k] = (s.ink[k] ?? []).filter((_, i) => i !== hit);
      });
  };

  const down = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drawing || e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    if (tool === "erase") return eraseAt(x, y);
    const s: Stroke = tool === "hl" ? { c: "#ffe066", w: 26, hl: true, pts: [x, y] } : { c: ctx.penColor, w: 4.5, pts: [x, y] };
    curRef.current = s;
    setCur(s);
  };
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drawing || !(e.buttons & 1)) return;
    const [x, y] = at(e);
    if (tool === "erase") return eraseAt(x, y);
    const s = curRef.current;
    if (!s) return;
    const lx = s.pts[s.pts.length - 2];
    const ly = s.pts[s.pts.length - 1];
    if (Math.hypot(x - lx, y - ly) < 3) return;
    const next = { ...s, pts: [...s.pts, x, y] };
    curRef.current = next;
    setCur(next);
  };
  const up = () => {
    const s = curRef.current;
    curRef.current = null;
    setCur(null);
    if (!s) return;
    updateUser((st) => {
      (st.ink[k] ??= []).push(s);
    });
    ctx.onInk(k);
  };

  const all = cur ? [...(strokes ?? []), cur] : strokes ?? [];
  if (!drawing && all.length === 0) return null;
  return (
    <svg
      ref={svgRef}
      className={`ink ${drawing ? "active" : ""} ${tool === "erase" ? "erasing" : ""}`}
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="none"
      data-noflip={drawing ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => drawing && e.stopPropagation()}
    >
      {all.map((s, i) => (
        <path
          key={i}
          d={pathOf(s.pts)}
          fill="none"
          stroke={s.c}
          strokeWidth={s.w}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={s.hl ? 0.45 : 0.92}
          style={s.hl ? { mixBlendMode: "multiply" } : undefined}
        />
      ))}
    </svg>
  );
}

/* ================= sticky notes anywhere ================= */

const NOTE_COLORS = ["#fff3a6", "#ffd1e3", "#c9f0dd", "#d9e6ff"];

export function NotesLayer({ k, notes, ctx, live }: { k: string; notes?: Note[]; ctx: PageCtx; live: boolean }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const placing = live && ctx.tool === "note";
  const list = notes ?? [];
  if (!placing && list.length === 0) return null;

  const frac = (cx: number, cy: number) => {
    const b = layer.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(0.82, (cx - b.left) / b.width)), y: Math.max(0, Math.min(0.9, (cy - b.top) / b.height)) };
  };
  const patch = (id: string, fn: (n: Note) => void) =>
    updateUser((s) => {
      const n = (s.notes[k] ?? []).find((x) => x.id === id);
      if (n) fn(n);
    });
  const remove = (id: string) =>
    updateUser((s) => {
      s.notes[k] = (s.notes[k] ?? []).filter((x) => x.id !== id);
    });

  return (
    <div
      ref={layer}
      className={`notes-layer ${placing ? "placing" : ""}`}
      data-noflip={placing ? "" : undefined}
      onClick={(e) => {
        if (!placing || e.target !== layer.current) return;
        e.stopPropagation();
        const { x, y } = frac(e.clientX, e.clientY);
        const id = uid();
        const r = rng(id)();
        updateUser((s) => {
          (s.notes[k] ??= []).push({ id, x, y, text: "", color: NOTE_COLORS[(s.notes[k]?.length ?? 0) % NOTE_COLORS.length], rot: Math.round((r * 8 - 4) * 10) / 10 });
        });
        setEditing(id);
      }}
    >
      {list.map((n) => {
        const pos = dragPos?.id === n.id ? dragPos : n;
        return (
          <div
            key={n.id}
            className={`pnote ${editing === n.id ? "editing" : ""}`}
            data-noflip
            style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, background: n.color, transform: `rotate(${n.rot}deg)` }}
            onClick={(e) => e.stopPropagation()}
          >
            {live && (
              <span
                className="pnote-grip"
                title="drag to move"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const b = layer.current!.getBoundingClientRect();
                  dragRef.current = { id: n.id, dx: e.clientX - (b.left + n.x * b.width), dy: e.clientY - (b.top + n.y * b.height) };
                }}
                onPointerMove={(e) => {
                  const d = dragRef.current;
                  if (!d) return;
                  setDragPos({ id: d.id, ...frac(e.clientX - d.dx, e.clientY - d.dy) });
                }}
                onPointerUp={(e) => {
                  const d = dragRef.current;
                  dragRef.current = null;
                  if (!d) return;
                  const p = frac(e.clientX - d.dx, e.clientY - d.dy);
                  patch(d.id, (x) => {
                    x.x = p.x;
                    x.y = p.y;
                  });
                  setDragPos(null);
                }}
              />
            )}
            {editing === n.id ? (
              <textarea
                autoFocus
                className="hand"
                defaultValue={n.text}
                maxLength={140}
                placeholder="edge case: empty array!"
                onBlur={(e) => {
                  const t = e.target.value.trim();
                  setEditing(null);
                  if (!t) remove(n.id);
                  else patch(n.id, (x) => (x.text = t));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) (e.target as HTMLTextAreaElement).blur();
                }}
              />
            ) : (
              <div className="hand pnote-t" onClick={() => live && setEditing(n.id)}>
                {n.text}
              </div>
            )}
            {live && (
              <button className="pnote-x" aria-label="remove note" onClick={() => remove(n.id)}>
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
