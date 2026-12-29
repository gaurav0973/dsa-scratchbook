"use client";
/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import { DAYS_IN_WEEK, POINTS, dayDate, dayNumber, dayState, isOnTime, longDate, openDay, pointsOf, shortDate } from "@/lib/challenge";
import type { PageDesc, Problem } from "@/lib/types";
import { Sticker, Tape } from "./Stickers";
import type { PageCtx } from "./Pages";

const pad = (n: number) => String(n).padStart(2, "0");
const openProblem = (ctx: PageCtx, p: Problem) => ctx.goTo(ctx.data.pages.findIndex((x) => x.kind === "problem" && x.p.slug === p.slug));

/** the takeUforward Commit45 challenge: left page = the 45 days, right page = points and dates */
export function ChallengePage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "challenge" }>; ctx: PageCtx; n: number }) {
  const c = ctx.data.challenge!;
  const solved = ctx.data.problems.filter((p) => p.commit45);
  const days = Array.from({ length: c.days }, (_, i) => i + 1);
  const ofDay = (day: number) => solved.filter((p) => p.commit45!.day === day);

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
                className={`c45-day is-${dayState(c, d, list.length, ctx.today) || "soon"}`}
                onClick={() => ctx.goTo(ctx.data.dayPages[d - 1])}
                style={{ "--w": ctx.data.weeks[Math.floor((d - 1) / DAYS_IN_WEEK)]?.color } as CSSProperties}
                aria-label={`day ${d}: ${list.length} of ${c.perDay} solved`}
              >
                <span className="serif c45-n">{d}</span>
                <span className="c45-dots">
                  {Array.from({ length: c.perDay }, (_, i) => (
                    <i key={i} className={list[i] ? (isOnTime(c, list[i]) ? "ok" : "late") : ""} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="c45-key mono">
          <i className="ok" /> same day <i className="late" /> later <i /> to do · tap a day to open it
        </div>
        <span className="pageno">{n}</span>
      </div>
    );

  const points = solved.reduce((s, p) => s + pointsOf(c, p), 0);
  const shown = openDay(c, ctx.today);
  const list = ofDay(shown);
  const nextDate = c.dates.find((x) => x.date >= ctx.today);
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
        <div>
          <b className="serif">{days.filter((d) => ofDay(d).length >= c.perDay).length}</b>
          <span className="hand">of {c.days} days full</span>
        </div>
      </div>
      <div className="st-label mono">
        day {shown} · {shortDate(dayDate(c, shown))}
      </div>
      <ul className="rb-list">
        {list.map((p) => (
          <li key={p.slug}>
            <button data-noflip onClick={() => openProblem(ctx, p)}>
              <span>{isOnTime(c, p) ? "✓" : "◷"}</span>
              <span className="rb-t">{p.title}</span>
              <span className="leader" />
              <span className="mono small">{pointsOf(c, p)}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="hand dim rb-empty">four fresh problems, zero excuses ✎</li>}
      </ul>
      <div className="st-label mono">dates</div>
      <ul className="c45-dates">
        {c.dates.map((x) => (
          <li key={x.what} className={!ctx.today ? "" : x.date < ctx.today ? "c45-past" : x === nextDate ? "next" : ""}>
            <span className="serif">{shortDate(x.date)}</span>
            <i />
            <span className="hand">{x.what}</span>
          </li>
        ))}
      </ul>
      <Sticker name="sparkle" style={{ right: "7%", bottom: "5%", width: "2.4em", height: "2.4em" }} />
      <span className="pageno">{n}</span>
    </div>
  );
}

/** one challenge day = one spread: the day on the left, its problems on the right */
export function DayPage({ pg, ctx, n }: { pg: Extract<PageDesc, { kind: "day" }>; ctx: PageCtx; n: number }) {
  const c = ctx.data.challenge!;
  const { day, problems } = pg;
  const state = dayState(c, day, problems.length, ctx.today);
  const points = problems.reduce((s, p) => s + pointsOf(c, p), 0);
  const left = c.perDay - problems.length;
  const style = { "--accent": pg.week.color } as CSSProperties;

  if (pg.side === "left") {
    const wait = ctx.today ? day - dayNumber(c, ctx.today) : 0;
    const stamp = { "": "", done: "done ✓", today: "today!", soon: wait === 1 ? "tomorrow" : `in ${wait} days`, behind: "catch up" }[state];
    const hint = {
      "": "",
      done: "all four in. day closed ♡",
      today: `${left} to go before midnight, ${POINTS.onTime} points each`,
      soon: "still wrapped. opens at midnight",
      behind: `${left} still open, ${POINTS.late} points each`,
    }[state];
    return (
      <div className={`pg paper day-l is-${state}`} style={style}>
        <div className="day-week mono small">
          week {pg.week.num} · {pg.week.label}
        </div>
        <div className="day-word serif">day</div>
        <div className="day-num">{pad(day)}</div>
        <div className="day-date serif">
          <em>{longDate(dayDate(c, day))}</em>
        </div>
        {stamp && <div className={`day-stamp mono is-${state}`}>{stamp}</div>}
        <div className="day-line">
          <Tape variant={day % 5} style={{ top: "-0.8em", left: "36%", transform: "rotate(-3deg)" }} />
          <div className="mono small dim">one line about this day</div>
          <div className="hand">{pg.line || <span className="dim">…</span>}</div>
        </div>
        <div className="day-hint hand">{hint}</div>
        <div className="day-ruler" aria-hidden>
          {Array.from({ length: c.days }, (_, i) => (
            <i key={i} className={i + 1 === day ? "here" : i + 1 < day ? "past" : ""} />
          ))}
        </div>
        <span className="pageno">{n}</span>
      </div>
    );
  }

  return (
    <div className="pg paper dots day-r" style={style}>
      <div className="st-head">
        <h2 className="serif title-xl">
          the <em>four</em>
        </h2>
        <span className="mono small dim">
          {problems.length}/{c.perDay} · {points} pts
        </span>
      </div>
      <div className="day-slots">
        {Array.from({ length: Math.max(c.perDay, problems.length) }, (_, i) => {
          const p = problems[i];
          if (!p)
            return (
              <div key={i} className="day-slot empty">
                <b className="serif">{i + 1}</b>
                <span className="hand dim">{state === "soon" ? "soon" : "to solve"}</span>
              </div>
            );
          const photo = p.notes[0] ?? p.solution[0];
          return (
            <button key={p.slug} data-noflip className="day-slot" onClick={() => openProblem(ctx, p)}>
              <Tape variant={(day + i) % 5} style={{ top: "-0.7em", left: "34%", transform: `rotate(${i % 2 ? 4 : -4}deg)` }} />
              <span className="day-photo">{photo ? <img src={photo.src} alt="" draggable={false} /> : <span className="hand dim">no photo yet</span>}</span>
              <span className="day-t serif">{p.title}</span>
              <span className="day-meta mono">
                <span className={`dot dot-${p.difficulty?.toLowerCase() ?? "none"}`} />
                <span className="day-topic">{p.topic.toLowerCase()}</span>
                <b className={isOnTime(c, p) ? "ok" : "late"}>+{pointsOf(c, p)}</b>
              </span>
            </button>
          );
        })}
      </div>
      <span className="pageno">{n}</span>
    </div>
  );
}

/** round badge on the cover: where the challenge stands today */
export function CoverBadge({ ctx }: { ctx: PageCtx }) {
  const c = ctx.data.challenge;
  if (!c || !ctx.today) return null;
  const n = dayNumber(c, ctx.today);
  const [small, big, foot] =
    n < 1 ? ["starts in", String(1 - n), n === 0 ? "day" : "days"] : n > c.days ? ["finished", String(c.days), "days"] : ["day", String(n), `of ${c.days}`];
  return (
    <button className="cv-badge" data-noflip title="open this day" onClick={() => ctx.goTo(ctx.data.dayPages[openDay(c, ctx.today) - 1])}>
      <span className="mono">{small}</span>
      <b>{big}</b>
      <span className="mono">{foot}</span>
    </button>
  );
}

const solvedOn = (ctx: PageCtx, day: number) => ctx.data.problems.filter((p) => p.commit45?.day === day).length;

/** the cover picture: one little face per day, coloured in as the days fill up */
export function CoverDays({ ctx }: { ctx: PageCtx }) {
  const c = ctx.data.challenge!;
  return (
    <svg className="cover-days" viewBox="0 0 140 140" aria-hidden>
      {Array.from({ length: c.days }, (_, i) => {
        const state = dayState(c, i + 1, solvedOn(ctx, i + 1), ctx.today);
        const awake = state === "done" || state === "today";
        const fill = { "": "#fffdf9", soon: "#fffdf9", behind: "#ffe28a", today: "#ffb3c7", done: "#a9e3bf" }[state];
        return (
          <g key={i} transform={`translate(${10 + (i % DAYS_IN_WEEK) * 20} ${10 + Math.floor(i / DAYS_IN_WEEK) * 20})`} stroke="#3b2f2f" fill="none" strokeLinecap="round">
            <circle r={8} fill={fill} strokeWidth={1.2} strokeDasharray={awake || state === "behind" ? undefined : "2 2.2"} />
            {awake ? (
              <>
                <circle cx={-2.6} cy={-1} r={1} fill="#3b2f2f" stroke="none" />
                <circle cx={2.6} cy={-1} r={1} fill="#3b2f2f" stroke="none" />
                <path d="M-2 2 Q0 4 2 2" strokeWidth={1} />
              </>
            ) : (
              <path d="M-4 -0.5 q1.3 1.3 2.6 0 M1.4 -0.5 q1.3 1.3 2.6 0" strokeWidth={0.9} opacity={0.55} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** back cover: the challenge in three numbers, and a barcode with one bar per day */
export function BackBlurb({ ctx }: { ctx: PageCtx }) {
  const c = ctx.data.challenge!;
  const solved = ctx.data.problems.filter((p) => p.commit45);
  const full = Array.from({ length: c.days }, (_, i) => solvedOn(ctx, i + 1) >= c.perDay);
  const stats = [
    [full.filter(Boolean).length, c.days, "days"],
    [solved.length, c.days * c.perDay, "problems"],
    [solved.reduce((s, p) => s + pointsOf(c, p), 0), c.days * c.perDay * POINTS.onTime, "points"],
  ];
  return (
    <>
      <div className="mono small bk-by">{c.name}</div>
      <div className="serif bk-title">
        commit <em>{c.days}</em>
      </div>
      <div className="bk-stats">
        {stats.map(([n, of, what]) => (
          <div key={what}>
            <b className="serif">{n}</b>
            <span className="mono">
              of {of} {what}
            </span>
          </div>
        ))}
      </div>
      <div className="bk-bars" aria-hidden>
        {full.map((f, i) => (
          <i key={i} className={f ? "full" : ""} />
        ))}
      </div>
      <div className="hand bk-tag">{c.hashtag}</div>
    </>
  );
}

/** paper dividers along the top of the open book */
export function WeekTabs({ ctx, current }: { ctx: PageCtx; current: number }) {
  const { weeks, pages, topics } = ctx.data;
  if (!weeks.length) return null;
  const at = current * 2 - 1; // left page of the open spread
  const grid = pages.findIndex((p) => p.kind === "challenge");
  const back = pages.findIndex((p) => p.kind === "topicTitle");
  const tabs = [
    { label: "45 days", page: grid, color: "#fff3d6", title: "all the days" },
    ...weeks.map((w) => ({ label: `week ${w.num}`, page: w.page, color: w.color, title: w.label })),
    ...(topics.length ? [{ label: "topics", page: back, color: "#fff3d6", title: "every problem by topic" }] : []),
  ];
  const active = tabs.findLastIndex((t) => t.page <= at && at >= grid);
  // the numbers sit between the 45 days and week 1, and belong to neither
  const on = active === 0 && at > grid ? -1 : active;
  return (
    <div className="week-tabs">
      {tabs.map((t, i) => (
        <button key={t.label} data-noflip className={i === on ? "on" : ""} style={{ background: t.color }} title={t.title} onClick={() => ctx.goTo(t.page)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
