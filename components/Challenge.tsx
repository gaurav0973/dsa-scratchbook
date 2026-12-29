"use client";
import { useEffect, useState } from "react";
import type { PageDesc, Problem } from "@/lib/types";
import { today } from "@/lib/userState";
import { Sticker } from "./Stickers";
import type { PageCtx } from "./Pages";

const POINTS = { onTime: 20, late: 15 };

const dayDate = (start: string, day: number) => {
  const [y, m, d] = start.split("-").map(Number);
  const x = new Date(y, m - 1, d + day - 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const short = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

/** the takeUforward Commit45 challenge: left page = the 45 days, right page = points and dates */
export function ChallengePage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "challenge" }>; ctx: PageCtx; n: number }) {
  const c = ctx.data.challenge!;
  // the date is only known in the browser: the page itself may have been built on another day
  const [now, setNow] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setNow(today()));
    return () => clearTimeout(id);
  }, []);

  const onTime = (p: Problem) => p.commit45!.solved <= dayDate(c.start, p.commit45!.day);
  const solved = ctx.data.problems.filter((p) => p.commit45);
  const points = solved.reduce((s, p) => s + (onTime(p) ? POINTS.onTime : POINTS.late), 0);
  const days = Array.from({ length: c.days }, (_, i) => i + 1);
  const ofDay = (day: number) => solved.filter((p) => p.commit45!.day === day);
  const current = now ? days.findLast((d) => dayDate(c.start, d) <= now) : undefined;
  const open = (p: Problem) => ctx.goTo(ctx.data.pages.findIndex((x) => x.kind === "problem" && x.p.slug === p.slug));

  if (pg.part === 1)
    return (
      <div className="pg paper dots c45">
        <div className="st-head">
          <h2 className="serif title-xl">
            commit <em>45</em>
          </h2>
          <span className="hand dim">
            {c.days} days, {c.perDay} a day ✦
          </span>
        </div>
        <div className="c45-grid">
          {days.map((d) => {
            const list = ofDay(d);
            return (
              <button
                key={d}
                data-noflip
                disabled={!list.length}
                className={`c45-day ${d === current ? "now" : ""} ${list.length >= c.perDay ? "full" : ""}`}
                onClick={() => open(list[0])}
                aria-label={`day ${d}: ${list.length} of ${c.perDay} solved`}
              >
                <span className="mono">{d}</span>
                <span className="c45-dots">
                  {Array.from({ length: c.perDay }, (_, i) => (
                    <i key={i} className={list[i] ? (onTime(list[i]) ? "ok" : "late") : ""} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="c45-key mono">
          <i className="ok" /> same day <i className="late" /> later <i /> to do
        </div>
        <span className="pageno">{n}</span>
      </div>
    );

  const shown = current ?? 1;
  const list = ofDay(shown);
  return (
    <div className="pg paper lined c45">
      <div className="st-head">
        <h2 className="serif title-xl">
          the <em>score</em>
        </h2>
        <span className="hand dim">my own count</span>
      </div>
      <div className="c45-score">
        <div>
          <b className="serif">{points}</b>
          <span className="hand">of {c.days * c.perDay * POINTS.onTime} points</span>
        </div>
        <div>
          <b className="serif">{solved.length}</b>
          <span className="hand">of {c.days * c.perDay} solved</span>
        </div>
      </div>
      <div className="st-label mono">
        day {shown} · {short(dayDate(c.start, shown))}
      </div>
      <ul className="rb-list">
        {list.map((p) => (
          <li key={p.slug}>
            <button data-noflip onClick={() => open(p)}>
              <span>{onTime(p) ? "✓" : "◷"}</span>
              <span className="rb-t">{p.title}</span>
              <span className="leader" />
              <span className="mono small">{onTime(p) ? POINTS.onTime : POINTS.late}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="hand dim rb-empty">four fresh problems, zero excuses ✎</li>}
      </ul>
      <div className="st-label mono">dates</div>
      <ul className="rb-list">
        {c.dates.map((x) => (
          <li key={x.what} className={now && x.date < now ? "c45-past" : ""}>
            <span className="rb-t">{x.what}</span>
            <span className="leader" />
            <span className="mono small">{short(x.date)}</span>
          </li>
        ))}
      </ul>
      <Sticker name="sparkle" style={{ right: "7%", bottom: "5%", width: "2.4em", height: "2.4em" }} />
      <span className="pageno">{n}</span>
    </div>
  );
}
