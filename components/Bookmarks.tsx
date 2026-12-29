"use client";

import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { PageDesc } from "@/lib/types";
import { pageKey } from "@/lib/userState";

/* ---------- storage (this browser only) ---------- */

type Saved = { id: string; page: number; key?: string; slug?: string; side?: "problem" | "solution"; note: string; color: string };
export type Mark = Saved & { at: number; leaf: number };

const KEY = "scratchbook.bookmarks.v1";
const EMPTY: Saved[] = [];
let cache: { raw: string | null; val: Saved[] } = { raw: null, val: EMPTY };
const subs = new Set<() => void>();

function read(): Saved[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let val: Saved[] = EMPTY;
    try {
      const v = raw ? JSON.parse(raw) : [];
      if (Array.isArray(v)) val = v;
    } catch {}
    cache = { raw, val };
  }
  return cache.val;
}
function write(v: Saved[]) {
  localStorage.setItem(KEY, JSON.stringify(v));
  subs.forEach((f) => f());
}
function subscribe(f: () => void) {
  subs.add(f);
  window.addEventListener("storage", f);
  return () => {
    subs.delete(f);
    window.removeEventListener("storage", f);
  };
}

export const BM_COLORS = ["#ff9ec4", "#ffd36e", "#8fd9b6", "#a9b8ff", "#c9a8ff", "#ffb38a"];

const leafOf = (idx: number) => (idx % 2 === 0 ? idx / 2 : (idx + 1) / 2);

/** a bookmark follows its problem, day or topic even when new problems shift the page numbers */
export function useBookmarks(pages: PageDesc[]) {
  const saved = useSyncExternalStore(subscribe, read, () => EMPTY);
  const marks = useMemo(() => {
    const out: Mark[] = [];
    for (const s of saved) {
      let at = s.page;
      if (s.slug) {
        const f = pages.findIndex((pg) => (pg.kind === "problem" || pg.kind === "solution") && pg.kind === (s.side ?? "problem") && pg.p.slug === s.slug);
        if (f >= 0) at = f;
      } else if (s.key) {
        const f = pages.findIndex((pg, i) => pageKey(pg, i) === s.key);
        if (f >= 0) at = f;
      }
      if (at >= 0 && at < pages.length) out.push({ ...s, at, leaf: leafOf(at) });
    }
    return out.sort((a, b) => a.at - b.at);
  }, [saved, pages]);

  const save = (page: number, note: string, color: string) => {
    const pg = pages[page];
    const p = pg && (pg.kind === "problem" || pg.kind === "solution") ? pg : null;
    const rest = read().filter((s) => s.id !== String(page) && !(p && s.slug === p.p.slug && (s.side ?? "problem") === p.kind));
    write([...rest, { id: String(page), page, slug: p?.p.slug, side: p?.kind, key: pg && pageKey(pg, page), note: note.trim(), color }]);
  };
  const remove = (id: string) => write(read().filter((s) => s.id !== id));
  return { marks, save, remove };
}

/* ---------- paper tabs sticking out of the book ---------- */

export function BookmarkTabs({ marks, current, onJump }: { marks: Mark[]; current: number; onJump: (page: number) => void }) {
  const step = Math.min(11, 84 / Math.max(1, marks.length));
  return (
    <>
      {marks.map((m, i) => {
        const where = m.leaf === current ? (m.at % 2 === 1 ? "ribbon-l" : "ribbon-r") : m.leaf < current ? "side-l" : "side-r";
        const style = { "--c": m.color, top: where.startsWith("side") ? `${6 + i * step}%` : undefined } as CSSProperties;
        return (
          <button
            key={m.id}
            className={`bm-tab ${where}`}
            style={style}
            data-noflip
            onClick={() => onJump(m.at)}
            title={m.note ? `${m.note} · p. ${m.at}` : `p. ${m.at}`}
          >
            {where.startsWith("side") ? (
              <>
                <span className="bm-no">{m.at}</span>
                {m.note && <span className="bm-note">{m.note}</span>}
              </>
            ) : (
              m.note && <span className="bm-note">{m.note}</span>
            )}
          </button>
        );
      })}
    </>
  );
}

/* ---------- the little "bookmarks" card ---------- */

export function BookmarkPop({
  marks,
  page,
  pageLabel,
  defaultNote,
  onSave,
  onRemove,
  onJump,
  onClose,
}: {
  marks: Mark[];
  page: number | null;
  pageLabel: string;
  defaultNote: string;
  onSave: (page: number, note: string, color: string) => void;
  onRemove: (id: string) => void;
  onJump: (page: number) => void;
  onClose: () => void;
}) {
  const here = page === null ? undefined : marks.find((m) => m.at === page);
  const [note, setNote] = useState(here?.note ?? defaultNote);
  const [color, setColor] = useState(here?.color ?? BM_COLORS[marks.length % BM_COLORS.length]);
  const save = () => {
    if (page === null) return;
    onSave(page, note, color);
    onClose();
  };

  return (
    <div className="search-pop" onClick={onClose}>
      <div className="search-card bm-card" onClick={(e) => e.stopPropagation()}>
        <div className="bm-card-head">
          <span className="serif">
            book<em>marks</em>
          </span>
          <span className="mono small dim">saved in this browser</span>
        </div>

        {page !== null ? (
          <div className="bm-new">
            <div className="mono small dim">{here ? "edit the bookmark on" : "bookmark"} {pageLabel}</div>
            <input
              autoFocus
              value={note}
              maxLength={60}
              placeholder="a little note… e.g. revise before interview!"
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") save();
                if (e.key === "Escape") onClose();
              }}
            />
            <div className="bm-row">
              <div className="bm-colors">
                {BM_COLORS.map((c) => (
                  <button
                    key={c}
                    aria-label="bookmark color"
                    className={c === color ? "on" : ""}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
              {here && (
                <button className="bm-btn ghost" onClick={() => (onRemove(here.id), onClose())}>
                  remove
                </button>
              )}
              <button className="bm-btn" onClick={save}>
                {here ? "update" : "save"} ✦
              </button>
            </div>
          </div>
        ) : (
          <div className="bm-new mono small dim">open the book to bookmark a page</div>
        )}

        <ul>
          {marks.length === 0 && <li className="empty hand">no bookmarks yet, tuck one in ↑</li>}
          {marks.map((m) => (
            <li key={m.id} className="bm-item">
              <button
                onClick={() => {
                  onJump(m.at);
                  onClose();
                }}
              >
                <span className="bm-chip" style={{ background: m.color }} />
                <span className="bm-item-note">{m.note || <i className="dim">no note</i>}</span>
                <span className="mono dim">p. {m.at}</span>
              </button>
              <button className="bm-x" aria-label="remove bookmark" onClick={() => onRemove(m.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
