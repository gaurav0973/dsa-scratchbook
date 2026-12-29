import type { CSSProperties, ReactElement } from "react";

const INK = "#3b2f2f";
const BLUSH = "#ff9db5";

const Face = ({ x = 50, y = 52, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={-8} cy={0} r={3} fill={INK} />
    <circle cx={8} cy={0} r={3} fill={INK} />
    <path d="M-5 6 Q0 11 5 6" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <ellipse cx={-14} cy={6} rx={4} ry={2.4} fill={BLUSH} opacity={0.8} />
    <ellipse cx={14} cy={6} rx={4} ry={2.4} fill={BLUSH} opacity={0.8} />
  </g>
);

const sw = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const };

export const STICKERS: Record<string, () => ReactElement> = {
  star: () => (
    <svg viewBox="0 0 100 100">
      <path d="M50 6 L62 36 L94 38 L69 58 L78 91 L50 73 L22 91 L31 58 L6 38 L38 36Z" fill="#ffd84d" {...sw} />
      <Face y={55} s={0.85} />
    </svg>
  ),
  heart: () => (
    <svg viewBox="0 0 100 100">
      <path d="M50 88 C20 66 6 50 6 31 C6 16 18 7 30 7 C40 7 47 13 50 21 C53 13 60 7 70 7 C82 7 94 16 94 31 C94 50 80 66 50 88Z" fill="#ff9fbf" {...sw} />
      <path d="M22 26 Q26 18 34 18" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} />
      <Face y={44} s={0.9} />
    </svg>
  ),
  smiley: () => (
    <svg viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="#ffe14f" {...sw} />
      <ellipse cx={36} cy={40} rx={4.5} ry={7} fill={INK} />
      <ellipse cx={64} cy={40} rx={4.5} ry={7} fill={INK} />
      <path d="M28 58 Q50 80 72 58" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
    </svg>
  ),
  bear: () => (
    <svg viewBox="0 0 100 100">
      <circle cx={22} cy={24} r={14} fill="#c48b5a" {...sw} />
      <circle cx={78} cy={24} r={14} fill="#c48b5a" {...sw} />
      <circle cx={22} cy={24} r={6} fill="#e9b98d" />
      <circle cx={78} cy={24} r={6} fill="#e9b98d" />
      <circle cx={50} cy={56} r={38} fill="#c48b5a" {...sw} />
      <ellipse cx={50} cy={68} rx={15} ry={11} fill="#f1d3b0" />
      <ellipse cx={50} cy={63} rx={5} ry={3.5} fill={INK} />
      <path d="M45 71 Q50 75 55 71" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <circle cx={36} cy={50} r={3.4} fill={INK} />
      <circle cx={64} cy={50} r={3.4} fill={INK} />
      <ellipse cx={28} cy={62} rx={5} ry={3} fill={BLUSH} opacity={0.8} />
      <ellipse cx={72} cy={62} rx={5} ry={3} fill={BLUSH} opacity={0.8} />
    </svg>
  ),
  daisy: () => (
    <svg viewBox="0 0 100 100">
      {Array.from({ length: 10 }).map((_, i) => (
        <ellipse key={i} cx={50} cy={22} rx={10} ry={20} fill="#fffdf6" {...sw} strokeWidth={2.4} transform={`rotate(${i * 36} 50 50)`} />
      ))}
      <circle cx={50} cy={50} r={15} fill="#ffc93c" {...sw} strokeWidth={2.4} />
      <Face y={50} s={0.55} />
    </svg>
  ),
  cloud: () => (
    <svg viewBox="0 0 100 70">
      <path d="M22 60 C8 60 4 46 12 38 C8 24 24 16 34 22 C38 8 60 6 66 20 C78 14 92 24 88 38 C98 44 94 60 80 60Z" fill="#eaf4ff" {...sw} />
      <Face y={42} s={0.8} />
    </svg>
  ),
  sparkle: () => (
    <svg viewBox="0 0 100 100">
      <path d="M50 4 C54 36 64 46 96 50 C64 54 54 64 50 96 C46 64 36 54 4 50 C36 46 46 36 50 4Z" fill="#b9a6ff" {...sw} />
    </svg>
  ),
  cat: () => (
    <svg viewBox="0 0 100 100">
      <path d="M14 40 L18 8 L40 26 Q50 23 60 26 L82 8 L86 40 Q94 84 50 88 Q6 84 14 40Z" fill="#cfc8c2" {...sw} />
      <path d="M22 18 L24 32 L33 26Z" fill="#ffc2cf" />
      <path d="M78 18 L76 32 L67 26Z" fill="#ffc2cf" />
      <Face y={56} s={1} />
      <path d="M6 58 L24 60 M6 68 L24 65 M94 58 L76 60 M94 68 L76 65" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </svg>
  ),
  boba: () => (
    <svg viewBox="0 0 100 100">
      <path d="M58 2 L52 30" stroke="#ff8fb1" strokeWidth={8} strokeLinecap="round" />
      <path d="M22 26 H78 L70 94 H30Z" fill="#f4dcc0" {...sw} />
      <path d="M18 24 H82" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      {[[36, 82], [48, 86], [60, 82], [42, 74], [56, 74], [64, 88]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={4.5} fill="#4a3530" />
      ))}
      <Face y={48} s={0.8} />
    </svg>
  ),
  rainbow: () => (
    <svg viewBox="0 0 100 64">
      {["#ff9fbf", "#ffd166", "#a8e6b8", "#9cc9ff"].map((c, i) => (
        <path key={c} d={`M${8 + i * 8} 58 A${42 - i * 8} ${42 - i * 8} 0 0 1 ${92 - i * 8} 58`} stroke={c} strokeWidth={8} fill="none" />
      ))}
      <path d="M4 58 A46 46 0 0 1 96 58" stroke={INK} strokeWidth={2.5} fill="none" />
      <ellipse cx={14} cy={58} rx={12} ry={6} fill="#fff" {...sw} strokeWidth={2.2} />
      <ellipse cx={86} cy={58} rx={12} ry={6} fill="#fff" {...sw} strokeWidth={2.2} />
    </svg>
  ),
  gotthis: () => (
    <svg viewBox="0 0 100 100">
      <path
        d={Array.from({ length: 24 })
          .map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r = i % 2 ? 41 : 47;
            return `${i ? "L" : "M"}${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
          })
          .join(" ") + "Z"}
        fill="#a8e6b8"
        {...sw}
      />
      <text x={50} y={46} textAnchor="middle" fontSize={17} fontFamily="var(--font-hand), cursive" fontWeight={700} fill={INK}>you got</text>
      <text x={50} y={66} textAnchor="middle" fontSize={21} fontFamily="var(--font-hand), cursive" fontWeight={700} fill={INK}>this!</text>
    </svg>
  ),
  accepted: () => (
    <svg viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={44} fill="#fffef8" stroke="#2f9e62" strokeWidth={4} />
      <circle cx={50} cy={50} r={36} fill="none" stroke="#2f9e62" strokeWidth={2} strokeDasharray="4 3" />
      <text x={50} y={47} textAnchor="middle" fontSize={13} fontFamily="var(--font-mono), monospace" fontWeight={700} fill="#2f9e62">ACCEPTED</text>
      <path d="M36 56 L46 66 L66 50" stroke="#2f9e62" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bunny: () => (
    <svg viewBox="0 0 100 100">
      <ellipse cx={34} cy={24} rx={9} ry={22} fill="#fff" {...sw} />
      <ellipse cx={66} cy={24} rx={9} ry={22} fill="#fff" {...sw} />
      <ellipse cx={34} cy={26} rx={4} ry={14} fill="#ffc2cf" />
      <ellipse cx={66} cy={26} rx={4} ry={14} fill="#ffc2cf" />
      <ellipse cx={50} cy={64} rx={36} ry={30} fill="#fff" {...sw} />
      <Face y={64} s={1} />
    </svg>
  ),
  mushroom: () => (
    <svg viewBox="0 0 100 100">
      <path d="M36 54 H64 L66 88 Q50 94 34 88Z" fill="#fff4e4" {...sw} />
      <path d="M8 56 Q10 12 50 10 Q90 12 92 56Z" fill="#ff7c8f" {...sw} />
      <circle cx={30} cy={34} r={7} fill="#fff" />
      <circle cx={56} cy={24} r={6} fill="#fff" />
      <circle cx={72} cy={42} r={6} fill="#fff" />
      <Face y={72} s={0.6} />
    </svg>
  ),
};

export type StickerName = keyof typeof STICKERS;
export const STICKER_NAMES = Object.keys(STICKERS);

export function Sticker({ name, style, className }: { name: string; style?: CSSProperties; className?: string }) {
  const S = STICKERS[name] ?? STICKERS.star;
  return (
    <span className={`sticker ${className ?? ""}`} style={style} aria-hidden>
      <S />
    </span>
  );
}

/** tiny seeded RNG so every page gets its own — but stable — decoration */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

type Slot = CSSProperties;

export function Scatter({ seed, slots, count = 2, size = [3.2, 4.6] }: { seed: string; slots: Slot[]; count?: number; size?: [number, number] }) {
  const r = rng(seed);
  const pool = [...STICKER_NAMES];
  const free = [...slots];
  const out: ReactElement[] = [];
  for (let i = 0; i < count && free.length; i++) {
    const name = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const slot = free.splice(Math.floor(r() * free.length), 1)[0];
    const s = size[0] + r() * (size[1] - size[0]);
    out.push(
      <Sticker
        key={i}
        name={name}
        style={{ ...slot, width: `${s}em`, height: `${s}em`, transform: `rotate(${(r() * 36 - 18).toFixed(1)}deg)` }}
      />,
    );
  }
  return <>{out}</>;
}

export function Tape({ style, variant = 0 }: { style?: CSSProperties; variant?: number }) {
  return <span className={`tape tape-${variant % 5}`} style={style} aria-hidden />;
}
