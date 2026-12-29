const INK = "#3b2f2f";

/** what lies on the desk around the book. Only drawn when the window has room for it (see .desk in globals.css). */
export default function Desk() {
  return (
    <div className="desk" aria-hidden>
      {/* index card with a little binary tree */}
      <svg className="desk-card" viewBox="0 0 220 160">
        <rect width="220" height="160" rx="3" fill="#fdf8ea" />
        <path d="M0 30H220" stroke="#e58a9c" strokeWidth="1.4" />
        <path d="M0 52H220M0 74H220M0 96H220M0 118H220M0 140H220" stroke="#9db4cf" strokeWidth=".8" opacity=".6" />
        <text x="74" y="22" fontSize="17" fontWeight="700" fill={INK} fontFamily="var(--font-hand), cursive">
          left, me, right!
        </text>
        <g stroke={INK} strokeWidth="2" strokeLinecap="round">
          <path d="M104 58L68 88M116 58L152 88M62 100L42 126M72 100L92 126M158 100L178 126" />
        </g>
        <g stroke={INK} strokeWidth="2">
          <circle cx="110" cy="52" r="11" fill="#ffc9d6" />
          <circle cx="66" cy="94" r="11" fill="#cdebd9" />
          <circle cx="154" cy="94" r="11" fill="#fbe9ae" />
          <circle cx="40" cy="134" r="10" fill="#dcd3f5" />
          <circle cx="94" cy="134" r="10" fill="#fbd3bd" />
          <circle cx="180" cy="134" r="10" fill="#cfe3f7" />
        </g>
      </svg>

      {/* washi tape roll */}
      <svg className="desk-tape" viewBox="0 0 130 130">
        <defs>
          <radialGradient id="dk-roll">
            <stop offset=".5" stopColor="#c9587a" />
            <stop offset=".62" stopColor="#f0a3b8" />
            <stop offset=".95" stopColor="#e3819c" />
            <stop offset="1" stopColor="#b95672" />
          </radialGradient>
        </defs>
        <path
          fillRule="evenodd"
          fill="url(#dk-roll)"
          d="M65 3a62 62 0 1 0 0 124a62 62 0 1 0 0-124ZM65 31a34 34 0 1 1 0 68a34 34 0 1 1 0-68Z"
        />
        <g fill="none" stroke="#a9486a" opacity=".3">
          <circle cx="65" cy="65" r="57" />
          <circle cx="65" cy="65" r="51" />
          <circle cx="65" cy="65" r="45" />
        </g>
        <circle cx="65" cy="65" r="36" fill="none" stroke="#e9d3ac" strokeWidth="5" />
        <path d="M22 40A50 50 0 0 1 58 14" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".35" />
      </svg>

      {/* chai, seen from above */}
      <svg className="desk-mug" viewBox="0 0 260 260">
        <defs>
          <radialGradient id="dk-saucer">
            <stop offset=".55" stopColor="#d9c8ad" />
            <stop offset=".68" stopColor="#f4eadb" />
            <stop offset=".94" stopColor="#fbf5ea" />
            <stop offset="1" stopColor="#d8c6aa" />
          </radialGradient>
          <radialGradient id="dk-chai" cx=".42" cy=".38">
            <stop offset="0" stopColor="#d59a63" />
            <stop offset=".75" stopColor="#b87642" />
            <stop offset="1" stopColor="#8a5128" />
          </radialGradient>
        </defs>
        <circle cx="130" cy="130" r="124" fill="url(#dk-saucer)" />
        <circle cx="130" cy="130" r="112" fill="none" stroke="#e0607e" strokeWidth="3" opacity=".55" />
        <ellipse cx="138" cy="142" rx="80" ry="78" fill="#6b4a30" opacity=".28" />
        <path d="M62 168L30 190" stroke="#d9c6a8" strokeWidth="24" strokeLinecap="round" />
        <path d="M62 166L31 187" stroke="#fffaf0" strokeWidth="17" strokeLinecap="round" />
        <circle cx="130" cy="130" r="76" fill="#fffaf0" />
        <circle cx="130" cy="130" r="67" fill="#cdb797" />
        <circle cx="131" cy="132" r="64" fill="url(#dk-chai)" />
        <path d="M84 116A50 50 0 0 1 122 82" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".28" />
        <g fill="#edc290" opacity=".6">
          <circle cx="172" cy="150" r="4" />
          <circle cx="164" cy="160" r="2.6" />
          <circle cx="178" cy="139" r="2.2" />
        </g>
      </svg>

      {/* pencil */}
      <svg className="desk-pencil" viewBox="0 0 340 26">
        <path d="M0 6q0-4 5-4h17v22H5q-5 0-5-4z" fill="#ef8fa6" />
        <path d="M22 2h22v22H22z" fill="#c9c3ba" />
        <path d="M27 2v22M33 2v22M39 2v22" stroke="#8f887d" strokeWidth="1.5" />
        <path d="M44 2h242v7H44z" fill="#ffd66b" />
        <path d="M44 9h242v8H44z" fill="#f4b93c" />
        <path d="M44 17h242v7H44z" fill="#d6952a" />
        <path d="M286 2l38 9v4l-38 9q5-4 0-7 5-4 0-8 5-3 0-7z" fill="#f0d3a4" />
        <path d="M322 10.5L338 13l-16 2.5z" fill={INK} />
      </svg>
    </div>
  );
}
