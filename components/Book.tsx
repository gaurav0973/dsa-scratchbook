"use client";
/* eslint-disable @next/next/no-img-element */
import { BookmarkPop, BookmarkTabs, useBookmarks } from "./Bookmarks";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import type { BookData, PageDesc } from "@/lib/types";
import { PageView, problemOf, type PageCtx } from "./Pages";
import { InkLayer, NotesLayer, dueText, type Tool } from "./Extras";
import { WeekTabs } from "./Challenge";
import { dayNumber, openDay } from "@/lib/challenge";
import { today as todayIs, STAMPS, daysUntil, isDue, pageKey, patternsOf, updateUser, useUser } from "@/lib/userState";
import { rustle } from "@/lib/sound";
import { FlipEngine } from "./flip/FlipEngine";
import { TextureStore } from "./flip/textureStore";
import Sparkles from "./flip/Sparkles";

const MAX_ANIMATED = 6;

type Size = { W: number; H: number; narrow: boolean; vw: number; vh: number };
type Flight = { from: number; to: number; released: boolean; final: number; kind: "auto" | "drag" | "peek"; leaf: number };

function measure(): Size {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const narrow = vw < 760;
  const ratio = 0.72;
  const availH = vh - (narrow ? 150 : 184);
  let W = narrow ? Math.min(vw * 0.9, 520) : Math.min((vw * 0.86) / 2, 580);
  let H = W / ratio;
  if (H > availH) {
    H = availH;
    W = H * ratio;
  }
  return { W: Math.round(W), H: Math.round(H), narrow, vw, vh };
}

const pageToLeaf = (idx: number) => (idx % 2 === 0 ? idx / 2 : (idx + 1) / 2);
const isInteractive = (el: EventTarget | null) => !!(el as HTMLElement | null)?.closest?.("a,button,input,textarea,select,[data-noflip]");
const PENS = ["#2b2a6b", "#d0456f", "#2f7fd0", "#2f9e62"];

/** one page, exactly as it is drawn in the book and in the WebGL texture */
function Face({ idx, pg, ctx, onClick, live = false }: { idx: number; pg: PageDesc; ctx: PageCtx; onClick?: (e: React.MouseEvent) => void; live?: boolean }) {
  const k = pageKey(pg, idx);
  return (
    <div className={`face ${idx % 2 === 0 ? "right" : "left"} ${pg.kind === "cover" || pg.kind === "backCover" ? "hard" : ""}`} onClick={onClick}>
      <PageView pg={pg} n={idx} ctx={ctx} />
      <InkLayer k={k} strokes={ctx.user.ink[k]} ctx={ctx} live={live} />
      <NotesLayer k={k} notes={ctx.user.notes[k]} ctx={ctx} live={live} />
      <div className="gloss" />
    </div>
  );
}

let fontCSS: Promise<string> | null = null;

/** renders queued pages off-screen and snapshots them into textures */
function CaptureHost({ store, pages, ctx, W, H }: { store: TextureStore; pages: PageDesc[]; ctx: PageCtx; W: number; H: number }) {
  const [head, setHead] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sync = () => setHead(store.queue[0] ?? null);
    sync();
    return store.subscribe(sync);
  }, [store]);

  useEffect(() => {
    if (head === null) return;
    let cancelled = false;
    const idx = head;
    const gen = store.gen;
    (async () => {
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const node = ref.current?.firstElementChild as HTMLElement | null;
      if (!node || cancelled) return;
      await Promise.all([...node.querySelectorAll("img")].map((im) => im.decode().catch(() => {})));
      try {
        fontCSS ??= getFontEmbedCSS(document.body).catch(() => "");
        const css = await fontCSS;
        if (cancelled) return;
        const canvas = await toCanvas(node, {
          width: W,
          height: H,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          fontEmbedCSS: css,
          skipAutoScale: true,
          cacheBust: false,
        });
        if (!cancelled) store.resolve(idx, canvas, gen);
      } catch (err) {
        console.warn("[scratchbook] page snapshot failed", idx, err);
        if (!cancelled) store.resolve(idx, null, gen);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [head, store, W, H]);

  return (
    <div className="capture-host" ref={ref} style={{ "--pw": `${W}px`, "--ph": `${H}px`, width: W, height: H } as CSSProperties} aria-hidden>
      {head !== null && pages[head] && <Face key={`${head}-${W}`} idx={head} pg={pages[head]} ctx={ctx} />}
    </div>
  );
}

export default function Book({ data }: { data: BookData }) {
  const { pages } = data;
  const leaves = pages.length / 2;

  const [size, setSize] = useState<Size | null>(null);
  const [today, setToday] = useState("");
  const [current, setCurrent] = useState(0);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [side, setSide] = useState<"left" | "right">("left");
  const [lightbox, setLightbox] = useState<{ imgs: string[]; i: number; title: string; zoom: boolean } | null>(null);
  const [search, setSearch] = useState<string | null>(null);
  const [bmOpen, setBmOpen] = useState(false);
  const [tool, setTool] = useState<Tool | null>(null);
  const [penColor, setPenColor] = useState(PENS[0]);
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const [patternOpen, setPatternOpen] = useState<string | null>(null);
  const [reviseOpen, setReviseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const user = useUser();
  const soundRef = useRef(true);
  const toolRef = useRef<Tool | null>(null);
  const lastInk = useRef<string | null>(null);
  const [store] = useState(() => new TextureStore());

  const curRef = useRef(0);
  const flightRef = useRef<Flight | null>(null);
  const pendingRef = useRef<{ target: number; side: "left" | "right" } | null>(null);
  const engineRef = useRef<FlipEngine | null>(null);
  const sizeRef = useRef<Size | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const putFlight = (f: Flight | null) => {
    flightRef.current = f;
    setFlight(f ? { ...f } : null);
  };

  /* ---------- setup ---------- */

  useEffect(() => {
    soundRef.current = user.prefs.sound;
    toolRef.current = tool;
  }, [user.prefs.sound, tool]);
  const sound = (strength = 1) => soundRef.current && rustle(strength);

  useEffect(() => {
    const on = () => setSize(measure());
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // the date is only known in the browser, and changes at midnight while the book is open
  useEffect(() => {
    const check = () => setToday(todayIs());
    check();
    const id = setInterval(check, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    try {
      const eng = new FlipEngine(canvasRef.current);
      engineRef.current = eng;
      store.setAnisotropy(Math.min(8, eng.maxAnisotropy));
    } catch (e) {
      console.warn("[scratchbook] WebGL unavailable, using simple page turns", e);
    }
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [store]);

  useLayoutEffect(() => {
    sizeRef.current = size;
    const eng = engineRef.current;
    const stage = stageRef.current;
    if (!size || !eng || !stage || !moverRef.current || !sceneRef.current) return;
    eng.attach({ stage, mover: moverRef.current, scene: sceneRef.current });
    eng.setLayout({
      vw: size.vw,
      vh: size.vh,
      W: size.W,
      H: size.H,
      cx: stage.offsetLeft + size.W,
      cy: stage.offsetTop + size.H / 2,
    });
    store.clear();
  }, [size, store]);

  // pre-snapshot the pages the next turn (either way) will need
  useEffect(() => {
    if (flight || !size) return;
    const c = current;
    const want = [2 * c, 2 * c + 1, 2 * c - 1, 2 * c - 2].filter((i) => i >= 0 && i < pages.length);
    const t = setTimeout(() => store.prefetch(want), 60);
    return () => clearTimeout(t);
  }, [current, flight, size, pages.length, store]);

  // your stamps / doodles / notes changed what pages look like: re-snapshot them (once things are still)
  const firstPaint = useRef(true);
  useEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    const go = () => {
      if (flightRef.current) {
        t = setTimeout(go, 300);
        return;
      }
      store.clear();
      const c = curRef.current;
      store.prefetch([2 * c, 2 * c + 1, 2 * c - 1, 2 * c - 2].filter((i) => i >= 0 && i < pages.length));
    };
    t = setTimeout(go, 450);
    return () => clearTimeout(t);
  }, [user, revealed, today, store, pages.length]);

  /* ---------- turning ---------- */

  const land = useCallback(
    (final: number) => {
      curRef.current = final;
      setCurrent(final);
      putFlight(null);
      store.unpinAll();
    },
    [store],
  );

  const flipTo = useCallback(
    async (target: number, nextSide: "left" | "right" = "left") => {
      target = Math.max(0, Math.min(leaves, target));
      const eng = engineRef.current;
      let f = flightRef.current;
      if (f && f.kind === "peek" && !f.released) {
        eng?.remove(f.leaf);
        putFlight(null);
        f = null;
      }
      if (f) {
        pendingRef.current = { target, side: nextSide };
        return;
      }
      const c = curRef.current;
      if (target === c) {
        setSide(nextSide);
        return;
      }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!eng || reduce) {
        curRef.current = target;
        setCurrent(target);
        setSide(nextSide);
        return;
      }
      const forward = target > c;
      const n = Math.abs(target - c);
      const k = Math.min(n, MAX_ANIMATED);
      const anim: number[] = [];
      if (forward) for (let l = target - k; l < target; l++) anim.push(l);
      else for (let l = target + k - 1; l >= target; l--) anim.push(l);

      const first = anim[0];
      const lastLeaf = anim[k - 1];
      const critical = forward ? [2 * first, 2 * lastLeaf + 1] : [2 * first + 1, 2 * lastLeaf];
      const flightObj: Flight = { from: c, to: target, released: true, final: target, kind: "auto", leaf: first };
      flightRef.current = flightObj; // lock while textures load
      store.pin([...critical, ...anim.flatMap((l) => [2 * l, 2 * l + 1])]);
      await Promise.race([Promise.all(critical.map((i) => store.ensure(i, true))), new Promise((r) => setTimeout(r, 2500))]);

      anim.forEach((leaf) => {
        eng.begin(leaf, {
          t: forward ? 0 : 1,
          stiff: leaf === 0 || leaf === leaves - 1,
          front: store.get(2 * leaf),
          back: store.get(2 * leaf + 1),
        });
      });
      putFlight(flightObj);
      setSide(nextSide);
      let remaining = k;
      const stagger = k > 1 ? 150 : 0;
      anim.forEach((_, order) => setTimeout(() => sound(order === 0 ? 1 : 0.6), order * stagger));
      anim.forEach((leaf, order) =>
        eng.animate(leaf, forward ? 1 : 0, {
          delay: order * stagger,
          dur: k > 1 ? 760 : undefined,
          onDone: () => {
            if (--remaining === 0) land(target);
          },
        }),
      );
    },
    [leaves, store, land],
  );

  // after a landing has been painted as HTML, drop the 3D sheets; then run any queued turn
  useEffect(() => {
    if (flight) return;
    engineRef.current?.clear();
    const p = pendingRef.current;
    if (p) {
      pendingRef.current = null;
      flipTo(p.target, p.side);
    }
  }, [flight, flipTo]);

  const goToPage = useCallback((idx: number) => flipTo(pageToLeaf(idx), idx % 2 === 1 ? "left" : "right"), [flipTo]);

  /** where the book will be once the current + queued turns finish (so quick presses add up) */
  const baseLeaf = () => {
    const f = flightRef.current;
    return pendingRef.current?.target ?? (f && f.released ? f.final : curRef.current);
  };

  const next = useCallback(() => {
    const c = baseLeaf();
    const settled = !flightRef.current;
    if (settled && sizeRef.current?.narrow && c > 0 && c < leaves && side === "left") return setSide("right");
    if (c < leaves) flipTo(c + 1, "left");
  }, [flipTo, leaves, side]);

  const prev = useCallback(() => {
    const c = baseLeaf();
    const settled = !flightRef.current;
    if (settled && sizeRef.current?.narrow && c > 0 && c < leaves && side === "right") return setSide("left");
    if (c > 0) flipTo(c - 1, "right");
  }, [flipTo, leaves, side]);

  const toDay = data.challenge ? openDay(data.challenge, today) : 0;
  const goToday = useCallback(() => {
    if (toDay) goToPage(data.dayPages[toDay - 1]);
  }, [toDay, goToPage, data.dayPages]);

  /* ---------- drag / peek / tilt ---------- */

  const drag = useRef<{ x0: number; y0: number; started: boolean; side: "left" | "right"; leaf: number; vx: number; lx: number; lt: number; t: number } | null>(null);
  const suppressClick = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const geom = () => {
    const s = sizeRef.current!;
    const stage = stageRef.current!;
    let shiftNow = 0;
    try {
      const tr = getComputedStyle(moverRef.current!).transform;
      shiftNow = tr && tr !== "none" ? new DOMMatrixReadOnly(tr).m41 : 0;
    } catch {}
    return { spineX: stage.offsetLeft + s.W + shiftNow, top: stage.offsetTop, W: s.W, H: s.H };
  };
  const tFrom = (px: number) => {
    const g = geom();
    return Math.acos(Math.max(-1, Math.min(1, (px - g.spineX) / g.W))) / Math.PI;
  };
  const grabYFrom = (py: number) => {
    const g = geom();
    return Math.max(0, Math.min(1, 1 - (py - g.top) / g.H));
  };

  /** start a hand-controlled turn of `leaf`; needs both textures ready */
  const startManual = (kind: "drag" | "peek", leaf: number, forward: boolean, grabY: number) => {
    const eng = engineRef.current;
    if (!eng || flightRef.current) return false;
    const front = store.get(2 * leaf);
    const back = store.get(2 * leaf + 1);
    if (!front || !back) return false;
    const c = curRef.current;
    const t0 = forward ? 0 : 1;
    store.pin([2 * leaf, 2 * leaf + 1]);
    eng.begin(leaf, { t: t0, stiff: leaf === 0 || leaf === leaves - 1, front, back });
    eng.manual(leaf, t0, grabY);
    putFlight({ from: c, to: forward ? c + 1 : c - 1, released: false, final: c, kind, leaf });
    return true;
  };

  /** let go of a hand-held page: finish the turn or drop it back */
  const release = (complete: boolean, fullSpeed = false) => {
    const f = flightRef.current;
    const eng = engineRef.current;
    if (!f || !eng) return;
    const forward = f.to > f.from;
    const final = complete ? f.to : f.from;
    putFlight({ ...f, released: true, final });
    if (complete) sound(0.9);
    eng.animate(f.leaf, complete === forward ? 1 : 0, { release: !fullSpeed, onDone: () => land(final) });
  };

  const corner = (x: number, y: number) => {
    const g = geom();
    const c = curRef.current;
    if (y < g.top || y > g.top + g.H) return null;
    const inY = y > g.top + g.H * 0.74 || y < g.top + g.H * 0.16;
    if (!inY) return null;
    if (x > g.spineX + g.W * 0.8 && x < g.spineX + g.W && c < leaves) return "right" as const;
    if (x < g.spineX - g.W * 0.8 && x > g.spineX - g.W && c > 0 && c < leaves) return "left" as const;
    return null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const s = sizeRef.current;
    if (!s) return;
    if (toolRef.current) return;
    if (s.narrow || e.pointerType === "touch") swipe.current = { x: e.clientX, y: e.clientY };
    if (s.narrow || isInteractive(e.target) || e.button !== 0) return;
    const f = flightRef.current;
    if (f && f.kind !== "peek") return;
    const g = geom();
    drag.current = { x0: e.clientX, y0: e.clientY, started: false, side: e.clientX < g.spineX ? "left" : "right", leaf: -1, vx: 0, lx: e.clientX, lt: e.timeStamp, t: 0 };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = sizeRef.current;
    if (!s || s.narrow || toolRef.current) return;
    const d = drag.current;
    const eng = engineRef.current;
    if (d && e.buttons & 1) {
      if (!d.started) {
        if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 7) return;
        const c = curRef.current;
        const forward = d.side === "right";
        const leaf = forward ? c : c - 1;
        if (leaf < 0 || leaf >= leaves) {
          drag.current = null;
          return;
        }
        const f = flightRef.current;
        if (f && f.kind === "peek" && !f.released && f.leaf === leaf) {
          putFlight({ ...f, kind: "drag" });
        } else if (!startManual("drag", leaf, forward, grabYFrom(e.clientY))) {
          drag.current = null;
          return;
        }
        d.started = true;
        d.leaf = leaf;
        try {
          stageRef.current?.setPointerCapture(e.pointerId);
        } catch {}
      }
      const t = tFrom(e.clientX);
      const dt = Math.max(1, e.timeStamp - d.lt);
      d.vx = d.vx * 0.6 + ((e.clientX - d.lx) / dt) * 0.4;
      d.lx = e.clientX;
      d.lt = e.timeStamp;
      d.t = t;
      eng?.manual(d.leaf, t, grabYFrom(e.clientY));
      return;
    }
    // hover: lift the corner a little
    if (e.pointerType === "touch" || e.buttons) return;
    const f = flightRef.current;
    const where = corner(e.clientX, e.clientY);
    if (f && f.kind === "peek" && !f.released) {
      const forward = f.to > f.from;
      if ((forward && where === "right") || (!forward && where === "left")) {
        eng?.manual(f.leaf, forward ? 0.075 : 0.925, grabYFrom(e.clientY));
      } else release(false);
    } else if (!f && where) {
      const c = curRef.current;
      const forward = where === "right";
      const leaf = forward ? c : c - 1;
      if (startManual("peek", leaf, forward, grabYFrom(e.clientY))) eng?.manual(leaf, forward ? 0.075 : 0.925, grabYFrom(e.clientY));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const sw = swipe.current;
    swipe.current = null;
    if (sw && (sizeRef.current?.narrow || e.pointerType === "touch")) {
      const dx = e.clientX - sw.x;
      const dy = e.clientY - sw.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        suppressClick.current = true;
        if (dx < 0) next();
        else prev();
        return;
      }
    }
    const d = drag.current;
    drag.current = null;
    const f = flightRef.current;
    if (d?.started && f && !f.released) {
      suppressClick.current = true;
      const forward = f.to > f.from;
      const flick = forward ? d.vx < -0.45 : d.vx > 0.45;
      const back = forward ? d.vx > 0.45 : d.vx < -0.45;
      const complete = !back && (flick || (forward ? d.t > 0.5 : d.t < 0.5));
      release(complete);
    } else if (f && f.kind === "peek" && !f.released && !isInteractive(e.target)) {
      // click on a lifted corner = turn it
      suppressClick.current = true;
      release(true, true);
    }
  };

  const onPointerLeave = () => {
    const f = flightRef.current;
    if (f && f.kind === "peek" && !f.released && !drag.current) release(false);
  };

  const onFaceClick = (e: React.MouseEvent, isLeft: boolean) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (isInteractive(e.target) || toolRef.current) return;
    if (isLeft) prev();
    else next();
  };

  /* ---------- doodles ---------- */

  const undoInk = () => {
    const k = lastInk.current;
    if (!k) return;
    updateUser((s) => {
      s.ink[k] = (s.ink[k] ?? []).slice(0, -1);
    });
  };
  const clearSpreadInk = () => {
    const keys = [2 * current - 1, 2 * current].filter((i) => i >= 0 && i < pages.length).map((i) => pageKey(pages[i], i));
    updateUser((s) => keys.forEach((k) => delete s.ink[k]));
  };

  /* ---------- url, keys ---------- */

  const sized = size !== null;
  useEffect(() => {
    if (!sized) return;
    const slug = decodeURIComponent(location.hash.slice(1));
    if (!slug) return;
    const idx = pages.findIndex((p) => (p.kind === "problem" && p.p.slug === slug) || (p.kind === "day" && `day-${p.day}` === slug));
    if (idx > 0 && curRef.current === 0) {
      const t = setTimeout(() => goToPage(idx), 500);
      return () => clearTimeout(t);
    }
  }, [sized, pages, goToPage]);

  useEffect(() => {
    const visible = [pages[2 * current - 1], pages[2 * current]];
    const p = visible.map((v) => v && problemOf(v)).find(Boolean);
    if (current === 0 && location.hash) return; // keep a deep link until we have jumped
    const day = visible.find((v) => v?.kind === "day");
    const at = p?.slug ?? (day?.kind === "day" ? `day-${day.day}` : "");
    history.replaceState(null, "", at ? `#${encodeURIComponent(at)}` : location.pathname + location.search);
  }, [current, pages]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        if (e.key === "Escape") setSearch(null);
        return;
      }
      if (bmOpen || patternOpen !== null || reviseOpen || settingsOpen) {
        if (e.key === "Escape") {
          setBmOpen(false);
          setPatternOpen(null);
          setReviseOpen(false);
          setSettingsOpen(false);
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) {
        if (tool && e.key.toLowerCase() === "z") {
          e.preventDefault();
          undoInk();
        }
        return;
      }
      if (tool && e.key === "Escape") return setTool(null);
      if (lightbox) {
        if (e.key === "Escape") setLightbox(null);
        if (e.key === "ArrowRight") setLightbox((l) => l && { ...l, i: Math.min(l.imgs.length - 1, l.i + 1), zoom: false });
        if (e.key === "ArrowLeft") setLightbox((l) => l && { ...l, i: Math.max(0, l.i - 1), zoom: false });
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") next();
      else if (e.key === "ArrowLeft" || e.key === "PageUp") prev();
      else if (e.key === "Home") flipTo(0);
      else if (e.key === "Escape") setSearch(null);
      else if (e.key === "t") goToday();
      else if (e.key === "b") setBmOpen(true);
      else if (e.key === "d") setTool((t) => (t ? null : "pen"));
      else if (e.key === "r") setReviseOpen(true);
      else if (e.key === "/") {
        e.preventDefault();
        setSearch("");
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [next, prev, flipTo, goToday, lightbox, bmOpen, patternOpen, reviseOpen, settingsOpen, tool]);

  const ctx: PageCtx = useMemo(
    () => ({
      data,
      goTo: goToPage,
      today,
      openImages: (imgs, i, title) => setLightbox({ imgs, i, title, zoom: false }),
      user,
      revealed,
      reveal: (slug) => setRevealed((r) => new Set(r).add(slug)),
      openPattern: setPatternOpen,
      tool,
      penColor,
      onInk: (k) => (lastInk.current = k),
    }),
    [data, goToPage, today, user, revealed, tool, penColor],
  );

  const results = useMemo(() => {
    if (search === null) return [];
    const q = search.trim().toLowerCase();
    return data.problems
      .filter((p) => !q || [p.title, p.topic, p.commit45 ? `day ${p.commit45.day}` : "", ...p.tags, ...patternsOf(user, p.slug, p.patterns), String(p.number ?? "")].join(" ").toLowerCase().includes(q))
      .slice(0, 30)
      .map((p) => ({ p, page: pages.findIndex((pg) => pg.kind === "problem" && pg.p.slug === p.slug) }));
  }, [search, data.problems, pages, user]);

  /* ---------- what to show ---------- */

  const indexPage = pages.findIndex((p) => p.kind === "index");
  let leftIdx: number | null;
  let rightIdx: number | null;
  if (!flight) {
    leftIdx = current > 0 ? 2 * current - 1 : null;
    rightIdx = current < leaves ? 2 * current : null;
  } else if (flight.to > flight.from) {
    leftIdx = flight.from > 0 ? 2 * flight.from - 1 : null;
    rightIdx = flight.to < leaves ? 2 * flight.to : null;
  } else {
    leftIdx = flight.to > 0 ? 2 * flight.to - 1 : null;
    rightIdx = flight.from < leaves ? 2 * flight.from : null;
  }
  const shown = flight ? (flight.released ? flight.final : flight.from) : current;
  const W = size?.W ?? 420;
  const H = size?.H ?? 580;
  const open = shown > 0 && shown < leaves;
  let shift = 0;
  if (shown === 0) shift = -W / 2;
  else if (shown === leaves) shift = W / 2;
  else if (size?.narrow) shift = side === "left" ? W / 2 : -W / 2;
  const stack = (n: number) => Math.min(14, Math.ceil(n * 0.7));

  const bm = useBookmarks(pages);
  // the page a new bookmark goes on: the visible one in narrow mode, else the left page of the spread
  const bmPage = current === 0 ? 0 : current === leaves ? 2 * current - 1 : size?.narrow && side === "right" ? 2 * current : 2 * current - 1;
  const bmPg = pages[bmPage];
  const bmDefault = bmPg ? (problemOf(bmPg)?.title ?? (bmPg.kind === "topicTitle" ? bmPg.topic.name : "")) : "";
  const marked = bm.marks.some((m) => m.leaf === current);

  const dueList = data.problems
    .filter((p) => user.rev[p.slug]?.due)
    .sort((a, b) => user.rev[a.slug]!.due!.localeCompare(user.rev[b.slug]!.due!));
  const dueNow = dueList.filter((p) => isDue(user.rev[p.slug])).length;
  const problemPage = (slug: string) => pages.findIndex((pg) => pg.kind === "problem" && pg.p.slug === slug);
  const withPattern = (name: string) =>
    data.problems.filter((p) => patternsOf(user, p.slug, p.patterns).some((x) => x.toLowerCase() === name.toLowerCase()));

  const label =
    current === 0
      ? "cover"
      : current === leaves
        ? "back cover"
        : size?.narrow
          ? `p. ${side === "left" ? 2 * current - 1 : 2 * current}`
          : `p. ${2 * current - 1}–${2 * current}`;

  return (
    <div className="scene" ref={sceneRef} data-bg>
      <Sparkles />
      {!size && <div className="booting">opening your scratchbook…</div>}
      <div
        className={`stage ${tool ? `tool-${tool}` : ""}`}
        ref={stageRef}
        style={{ "--pw": `${W}px`, "--ph": `${H}px`, visibility: size ? "visible" : "hidden" } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
      >
        <div className="mover" ref={moverRef} style={{ transform: `translateX(${shift}px)` }}>
          <div className={`book ${open ? "is-open" : ""}`}>
            {open && (
              <div className="edges edges-left" style={{ "--t": `${stack(shown)}px` } as CSSProperties}>
                <i />
                <i />
                <i />
              </div>
            )}
            {open && (
              <div className="edges edges-right" style={{ "--t": `${stack(leaves - shown)}px` } as CSSProperties}>
                <i />
                <i />
                <i />
              </div>
            )}
            {open && !size?.narrow && <WeekTabs ctx={ctx} current={shown} />}
            <div className="slot slot-left">
              {leftIdx !== null && <Face key={leftIdx} idx={leftIdx} pg={pages[leftIdx]} ctx={ctx} live={!flight} onClick={(e) => onFaceClick(e, true)} />}
            </div>
            <div className="slot slot-right">
              {rightIdx !== null && <Face key={rightIdx} idx={rightIdx} pg={pages[rightIdx]} ctx={ctx} live={!flight} onClick={(e) => onFaceClick(e, false)} />}
            </div>
            {leftIdx !== null && rightIdx !== null && <div className="shadow-spread" />}
            <BookmarkTabs marks={bm.marks} current={current} onJump={goToPage} />
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} className="flip-canvas" aria-hidden />
      {size && <CaptureHost store={store} pages={pages} ctx={ctx} W={W} H={H} />}

      <nav className="toplinks" aria-label="my links">
        {data.links.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
            {l.label} ↗
          </a>
        ))}
      </nav>

      <nav className="toolbar">
        <button onClick={prev} disabled={current === 0} aria-label="previous page">
          ←
        </button>
        <button className="tb-label" onClick={() => flipTo(0)} title="close the book">
          {label}
        </button>
        <button onClick={next} disabled={current === leaves} aria-label="next page">
          →
        </button>
        <span className="tb-sep" />
        <button onClick={() => goToPage(indexPage)} aria-label="contents">
          <span className="tb-short">≡</span>
          <span className="tb-text">contents</span>
        </button>
        {data.challenge && (
          <button className="tb-day" onClick={goToday} title={`${today && dayNumber(data.challenge, today) === toDay ? "today's page" : "open this day"} (t)`}>
            day {toDay}
          </button>
        )}
        <button onClick={() => setSearch((s) => (s === null ? "" : null))} aria-label="search">
          <span className="tb-short">⌕</span>
          <span className="tb-text">search</span>
        </button>
        <button className={`tb-bm ${marked ? "on" : ""}`} onClick={() => setBmOpen(true)} title="bookmarks (b)">
          <svg viewBox="0 0 12 16" aria-hidden>
            <path d="M1.5 1h9v14L6 11.2 1.5 15z" />
          </svg>
          <span className="tb-text">bookmark</span>
        </button>
        <button className="tb-rev" onClick={() => setReviseOpen(true)} title="revision reminders (r)">
          ⟳ <span className="tb-text">revise</span>
          {dueNow > 0 && <b className="tb-badge">{dueNow}</b>}
        </button>
        <button className={`tb-draw ${tool ? "on" : ""}`} onClick={() => setTool((t) => (t ? null : "pen"))} title="doodle & sticky notes (d)">
          ✎ <span className="tb-text">draw</span>
        </button>
        <button onClick={() => setSettingsOpen(true)} aria-label="settings" title="settings">
          ⚙
        </button>
      </nav>

      {tool && (
        <div className="drawbar">
          {PENS.map((c) => (
            <button
              key={c}
              className={`pen-dot ${tool === "pen" && penColor === c ? "on" : ""}`}
              style={{ background: c }}
              aria-label="pen"
              onClick={() => {
                setTool("pen");
                setPenColor(c);
              }}
            />
          ))}
          <button className={tool === "hl" ? "on" : ""} onClick={() => setTool("hl")} title="highlighter">
            <span className="hl-ico" /> highlight
          </button>
          <button className={tool === "note" ? "on" : ""} onClick={() => setTool("note")} title="tap a page to stick a note">
            ▭ note
          </button>
          <button className={tool === "erase" ? "on" : ""} onClick={() => setTool("erase")} title="eraser: rub over a line">
            ⌫ erase
          </button>
          <span className="tb-sep" />
          <button onClick={undoInk} title="undo (ctrl+z)">
            ↶
          </button>
          <button onClick={clearSpreadInk} title="clear doodles on these pages">
            clear
          </button>
          <button className="db-done" onClick={() => setTool(null)}>
            done ✓
          </button>
          <span className="db-hint hand">
            {tool === "note" ? "tap anywhere on a page to stick a note" : tool === "erase" ? "rub over a line to erase it" : "draw right on the page"}
          </span>
        </div>
      )}

      {patternOpen !== null && (
        <div className="search-pop" onClick={() => setPatternOpen(null)}>
          <div className="search-card bm-card" onClick={(e) => e.stopPropagation()}>
            <div className="bm-card-head">
              <span className="serif">{patternOpen}</span>
              <span className="mono small dim">pattern</span>
            </div>
            <ul>
              {withPattern(patternOpen).map((p) => {
                const mine = (user.patterns[p.slug] ?? []).find((x) => x.toLowerCase() === patternOpen.toLowerCase());
                return (
                  <li key={p.slug} className="bm-item">
                    <button
                      onClick={() => {
                        setPatternOpen(null);
                        goToPage(problemPage(p.slug));
                      }}
                    >
                      <span className={`dot dot-${p.difficulty?.toLowerCase() ?? "none"}`} />
                      <span className="s-title">{p.title}</span>
                      <span className="s-topic">{p.topic}</span>
                    </button>
                    {mine && (
                      <button
                        className="bm-x"
                        title={`remove this pattern from ${p.title}`}
                        onClick={() =>
                          updateUser((s) => {
                            s.patterns[p.slug] = (s.patterns[p.slug] ?? []).filter((x) => x !== mine);
                          })
                        }
                      >
                        ×
                      </button>
                    )}
                  </li>
                );
              })}
              {withPattern(patternOpen).length === 0 && <li className="s-empty">no problems with this pattern anymore</li>}
            </ul>
          </div>
        </div>
      )}

      {reviseOpen && (
        <div className="search-pop" onClick={() => setReviseOpen(false)}>
          <div className="search-card bm-card" onClick={(e) => e.stopPropagation()}>
            <div className="bm-card-head">
              <span className="serif">
                revise <em>today</em>
              </span>
              <span className="mono small dim">{dueNow} due</span>
            </div>
            <ul>
              {dueList.map((p) => {
                const r = user.rev[p.slug]!;
                const d = daysUntil(r.due!);
                return (
                  <li key={p.slug} className={`bm-item ${d <= 0 ? "is-due" : ""}`}>
                    <button
                      onClick={() => {
                        setReviseOpen(false);
                        goToPage(problemPage(p.slug));
                      }}
                    >
                      <span>{r.stamp ? STAMPS[r.stamp].emoji : "○"}</span>
                      <span className="s-title">{p.title}</span>
                      <span className="s-topic">{dueText(r.due)}</span>
                    </button>
                  </li>
                );
              })}
              {dueList.length === 0 && (
                <li className="s-empty">
                  nothing planned yet ✦ stamp a problem on its solution page (😎 / 🤔 / 😵) and it comes back here when it&apos;s time
                </li>
              )}
            </ul>
            {dueNow > 0 && (
              <div className="rev-quick mono small dim">
                tip: open one, re-solve it, then stamp it again
                <button
                  className="bm-btn ghost"
                  onClick={() => {
                    const first = dueList.find((p) => isDue(user.rev[p.slug]));
                    if (first) {
                      setReviseOpen(false);
                      goToPage(problemPage(first.slug));
                    }
                  }}
                >
                  start →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {settingsOpen && (
        <div className="search-pop" onClick={() => setSettingsOpen(false)}>
          <div className="search-card bm-card settings-card" onClick={(e) => e.stopPropagation()}>
            <div className="bm-card-head">
              <span className="serif">settings</span>
              <span className="mono small dim">saved in this browser</span>
            </div>
            <label className="set-row">
              <span>
                <b>page-turn sound</b>
                <small>a soft paper rustle</small>
              </span>
              <input
                type="checkbox"
                checked={user.prefs.sound}
                onChange={(e) => {
                  const on = e.target.checked;
                  updateUser((s) => (s.prefs.sound = on));
                  if (on) rustle(0.8);
                }}
              />
            </label>
            <label className="set-row">
              <span>
                <b>hide solutions</b>
                <small>solution pages stay folded until you tap them, so you try first</small>
              </span>
              <input
                type="checkbox"
                checked={user.prefs.hide}
                onChange={(e) => {
                  const on = e.target.checked;
                  updateUser((s) => (s.prefs.hide = on));
                  setRevealed(new Set());
                }}
              />
            </label>
          </div>
        </div>
      )}
      {bmOpen && (
        <BookmarkPop
          marks={bm.marks}
          page={bmPage}
          pageLabel={current === 0 ? "the cover" : `p. ${bmPage}`}
          defaultNote={bmDefault}
          onSave={bm.save}
          onRemove={bm.remove}
          onJump={goToPage}
          onClose={() => setBmOpen(false)}
        />
      )}

      {search !== null && (
        <div className="search-pop" onClick={() => setSearch(null)}>
          <div className="search-card" onClick={(e) => e.stopPropagation()}>
            <input autoFocus placeholder="find a problem, topic, tag…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <ul>
              {results.map(({ p, page }) => (
                <li key={p.slug}>
                  <button
                    onClick={() => {
                      setSearch(null);
                      goToPage(page);
                    }}
                  >
                    <span className={`dot dot-${p.difficulty?.toLowerCase() ?? "none"}`} />
                    <span className="s-title">{p.title}</span>
                    <span className="s-topic">{p.topic}</span>
                  </button>
                </li>
              ))}
              {results.length === 0 && <li className="s-empty">nothing found ✦</li>}
            </ul>
          </div>
        </div>
      )}

      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <div className="lb-top" onClick={(e) => e.stopPropagation()}>
            <span>
              {lightbox.title}
              {lightbox.imgs.length > 1 ? ` · ${lightbox.i + 1}/${lightbox.imgs.length}` : ""}
            </span>
            <span className="lb-actions">
              <button onClick={() => setLightbox({ ...lightbox, zoom: !lightbox.zoom })}>{lightbox.zoom ? "fit" : "zoom"}</button>
              <a href={lightbox.imgs[lightbox.i]} target="_blank" rel="noreferrer">
                open
              </a>
              <button onClick={() => setLightbox(null)}>close ✕</button>
            </span>
          </div>
          <div className={`lb-body ${lightbox.zoom ? "zoomed" : ""}`} onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.imgs[lightbox.i]} alt={lightbox.title} onClick={() => setLightbox({ ...lightbox, zoom: !lightbox.zoom })} />
          </div>
          {lightbox.i > 0 && (
            <button
              className="lb-nav lb-prev"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox({ ...lightbox, i: lightbox.i - 1, zoom: false });
              }}
            >
              ←
            </button>
          )}
          {lightbox.i < lightbox.imgs.length - 1 && (
            <button
              className="lb-nav lb-next"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox({ ...lightbox, i: lightbox.i + 1, zoom: false });
              }}
            >
              →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
