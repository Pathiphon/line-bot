import React, { useId } from "react";

// Flags drawn as SVG so they render the same on every OS (Windows shows no flag emoji).
// code: "TH" | "GB" | "MM". Decorative: the control beside it carries the language name.

const star = (() => {
  // five-point star for Myanmar, centred at (9, 6.35)
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 1.72 : 4.5;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(9 + r * Math.cos(a)).toFixed(2)},${(6.35 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
})();

function UnionJack() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <clipPath id={`${id}s`}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={`${id}t`}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${id}s)`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

export default function Flag({ code, round = false, className = "" }) {
  let art;
  if (code === "GB") art = <UnionJack />;
  else if (code === "MM")
    art = (
      <svg viewBox="0 0 18 12" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <rect width="18" height="4" fill="#FECB00" />
        <rect y="4" width="18" height="4" fill="#34B233" />
        <rect y="8" width="18" height="4" fill="#EA2839" />
        <polygon points={star} fill="#fff" />
      </svg>
    );
  else
    art = (
      <svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <rect width="30" height="20" fill="#A51931" />
        <rect y="3.33" width="30" height="13.34" fill="#F4F5F8" />
        <rect y="6.67" width="30" height="6.66" fill="#2D2A4A" />
      </svg>
    );
  return <span className={`lb-flag ${round ? "is-round" : ""} ${className}`}>{art}</span>;
}
