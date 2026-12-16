import React from "react";

/*
 * Ten demonstration promotions, the same for every customer: most have no pictures of their own yet,
 * and nobody's brand belongs on another customer's page. Drawn like the home page's demo art
 * (components/front/FlexCards.jsx).
 */
const SAMPLES = [
  { th: "สมาชิกใหม่", en: "New member", bg: "#6a2c5b", ink: "#f2c14e", icon: "M32 34h36v20H32zM29 26h42v8H29zM50 26v28M50 26c-5-11-17-9-14-2 1 2 6 2 14 2zM50 26c5-11 17-9 14-2-1 2-6 2-14 2z" },
  { th: "โปรประจำวัน", en: "Daily promo", bg: "#0d3b66", ink: "#faf0ca", icon: "M70 38a20 20 0 1 1-40 0 20 20 0 1 1 40 0zM50 26v12l8 6" },
  { th: "แนะนำเพื่อน", en: "Refer a friend", bg: "#3a1c71", ink: "#ffaf7b", icon: "M50 30a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM69 32a7 7 0 1 1-14 0 7 7 0 1 1 14 0zM25 56q16-16 32 0M56 51q11-6 20 3" },
  { th: "คืนยอดเสีย", en: "Cashback", bg: "#0f4d3c", ink: "#f3e9c6", icon: "M67 31a19 19 0 1 0 2 12M69 21v11H58M56 38a6 6 0 1 1-12 0 6 6 0 1 1 12 0z" },
  { th: "โปรวันเกิด", en: "Birthday", bg: "#7a1f3d", ink: "#ffd9c2", icon: "M30 40h40v16H30zM30 48q5 5 10 0t10 0 10 0 10 0M40 40V29M50 40V29M60 40V29M40 22v1M50 22v1M60 22v1" },
  { th: "กิจกรรมสัปดาห์", en: "Weekly event", bg: "#12343b", ink: "#e1b382", icon: "M34 22h32a3 3 0 0 1 3 3v27a3 3 0 0 1-3 3H34a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3zM31 32h38M41 17v9M59 17v9M43 43l5 5 9-9" },
  { th: "ฝากครั้งแรก", en: "First deposit", bg: "#4a230b", ink: "#ffd96a", icon: "M33 25h34a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H33a4 4 0 0 1-4-4V29a4 4 0 0 1 4-4zM71 34H59a5.5 5.5 0 0 0 0 11h12M34 25l24-8 3 8" },
  { th: "สะสมแต้ม", en: "Points", bg: "#1d3a6b", ink: "#f6d9e1", icon: "M50 18l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" },
  { th: "โปรสุดสัปดาห์", en: "Weekend", bg: "#8c3b0c", ink: "#fff0d0", icon: "M59 38a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM50 18v5M50 53v5M30 38h5M65 38h5M36 24l3 3M61 49l3 3M64 24l-3 3M39 49l-3 3" },
  { th: "สิทธิ์ VIP", en: "VIP", bg: "#4d4335", ink: "#d9c28f", icon: "M30 28l9 8 11-16 11 16 9-8-4 26H34zM35 48h30" },
];

export const SAMPLE_COUNT = SAMPLES.length;

// thumb: the drawing alone, for the small squares where the words would not be readable.
export function SampleArt({ index, lang = "th", thumb = false }) {
  const s = SAMPLES[index];
  return (
    <svg viewBox={thumb ? "20 8 60 60" : "0 0 100 100"} aria-hidden="true">
      <rect width="100" height="100" fill={s.bg} />
      <path d={s.icon} fill="none" stroke={s.ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {!thumb && (
        <text x="50" y="80" textAnchor="middle" fill="#fff" fontFamily="Anuphan, sans-serif" fontWeight="600" fontSize="11">
          {s[lang] || s.th}
        </text>
      )}
    </svg>
  );
}
