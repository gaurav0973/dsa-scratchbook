import type { Challenge, Problem } from "./types";

export const POINTS = { onTime: 20, late: 15 };
export const DAYS_IN_WEEK = 7;

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** the date a challenge day unlocks */
export function dayDate(c: Challenge, day: number) {
  const d = parse(c.start);
  d.setDate(d.getDate() + day - 1);
  return iso(d);
}

/** 1 on the first day, 0 or less before it, more than c.days after the end */
export const dayNumber = (c: Challenge, today: string) => Math.round((parse(today).getTime() - parse(c.start).getTime()) / 86400000) + 1;

/** the day to open the book on */
export const openDay = (c: Challenge, today: string) => (today ? Math.min(c.days, Math.max(1, dayNumber(c, today))) : 1);

export const isOnTime = (c: Challenge, p: Problem) => p.commit45!.solved <= dayDate(c, p.commit45!.day);
export const pointsOf = (c: Challenge, p: Problem) => (isOnTime(c, p) ? POINTS.onTime : POINTS.late);

/** "" until the browser tells us the date */
export type DayState = "" | "done" | "today" | "soon" | "behind";
export function dayState(c: Challenge, day: number, solved: number, today: string): DayState {
  if (solved >= c.perDay) return "done";
  if (!today) return "";
  const n = dayNumber(c, today);
  return day === n ? "today" : day > n ? "soon" : "behind";
}

export const longDate = (s: string) => parse(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
export const shortDate = (s: string) => parse(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
