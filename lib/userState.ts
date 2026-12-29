"use client";
/**
 * Everything you do *inside* the book (stamps, revision dates, patterns, doodles,
 * sticky notes, mistakes, settings). Saved in this browser's localStorage.
 */
import { useSyncExternalStore } from "react";
import type { PageDesc } from "./types";

export type Stamp = "nailed" | "shaky" | "redo";
export const STAMPS: Record<Stamp, { label: string; emoji: string; color: string; days: number }> = {
  nailed: { label: "nailed it", emoji: "😎", color: "#2f9e62", days: 30 },
  shaky: { label: "shaky", emoji: "🤔", color: "#d08a12", days: 7 },
  redo: { label: "redo", emoji: "😵", color: "#d0456f", days: 3 },
};

export type Rev = { stamp?: Stamp; due?: string; last?: string; log?: { d: string; s: Stamp }[] };
export type Stroke = { c: string; w: number; hl?: boolean; pts: number[] };
export type Note = { id: string; x: number; y: number; text: string; color: string; rot: number };
export type Mistake = { id: string; text: string; slug?: string };

export type UserState = {
  rev: Record<string, Rev>;
  patterns: Record<string, string[]>;
  ink: Record<string, Stroke[]>;
  notes: Record<string, Note[]>;
  mistakes: Record<string, Mistake[]>;
  prefs: { sound: boolean; hide: boolean };
};

const KEY = "scratchbook.user.v1";
export const EMPTY_USER: UserState = { rev: {}, patterns: {}, ink: {}, notes: {}, mistakes: {}, prefs: { sound: true, hide: false } };

let cache: { raw: string | null; val: UserState } = { raw: null, val: EMPTY_USER };
const subs = new Set<() => void>();

function read(): UserState {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let val = EMPTY_USER;
    try {
      const v = raw ? JSON.parse(raw) : {};
      val = { ...EMPTY_USER, ...v, prefs: { ...EMPTY_USER.prefs, ...(v?.prefs ?? {}) } };
    } catch {}
    cache = { raw, val };
  }
  return cache.val;
}
function subscribe(f: () => void) {
  subs.add(f);
  window.addEventListener("storage", f);
  return () => {
    subs.delete(f);
    window.removeEventListener("storage", f);
  };
}

/** change the saved state: `fn` gets a fresh copy to modify */
export function updateUser(fn: (s: UserState) => void) {
  const next = structuredClone(read());
  fn(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    console.warn("[scratchbook] could not save (storage full?)", e);
    return;
  }
  subs.forEach((f) => f());
}

export function useUser(): UserState {
  return useSyncExternalStore(subscribe, read, () => EMPTY_USER);
}

/* ---------- helpers ---------- */

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const addDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const daysUntil = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const a = new Date(y, m - 1, d).getTime();
  const t = new Date();
  const b = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  return Math.round((a - b) / 86400000);
};
export const isDue = (r?: Rev) => !!r?.due && daysUntil(r.due) <= 0;

export const uid = () => Math.random().toString(36).slice(2, 9);

/** a stable name for a page, so doodles and notes stay on it when page numbers shift */
export function pageKey(pg: PageDesc, idx: number): string {
  switch (pg.kind) {
    case "problem":
      return `${pg.p.slug}:L`;
    case "solution":
      return `${pg.p.slug}:R`;
    case "topicTitle":
      return `t:${pg.topic.name}`;
    case "topicGrid":
      return `g:${pg.topic.name}:${pg.problems[0]?.slug ?? ""}`;
    case "mistakes":
      return `m:${pg.topic.name}`;
    case "challenge":
      return `c45:${pg.part}`;
    case "day":
      return `day:${pg.day}:${pg.side}`;
    default:
      return `${pg.kind}:${idx}`;
  }
}

/** patterns written in info.json + the ones you added in the book */
export function patternsOf(user: UserState, slug: string, fromFile: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of [...fromFile, ...(user.patterns[slug] ?? [])]) {
    const k = p.trim().toLowerCase();
    if (k && !seen.has(k)) {
      seen.add(k);
      out.push(p.trim());
    }
  }
  return out;
}
