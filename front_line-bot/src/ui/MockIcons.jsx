import React from "react";
import "./forms.css";

// Icons and avatar for the LINE chat preview, drawn to match LINE's own (Material) glyphs.

const SIZES = { small: "1.25rem", medium: "1.5rem", large: "2.1875rem" };

const icon = (paths) =>
  function MockIcon({ fontSize = "medium", className, style }) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        style={{
          width: "1em",
          height: "1em",
          display: "inline-block",
          flexShrink: 0,
          fill: "currentColor",
          userSelect: "none",
          fontSize: SIZES[fontSize] || fontSize,
          ...style,
        }}
      >
        {paths.map(([d, opacity], i) => (
          <path key={i} d={d} opacity={opacity} />
        ))}
      </svg>
    );
  };

export const SparkleIcon = icon([
  ["M9.99 11.01 9 8.83l-.99 2.18-2.18.99 2.18.99.99 2.18.99-2.18 2.18-.99z", ".3"],
  ["m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25zm0 6-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25zm-7.5-5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12zm-1.51 3.49L9 15.17l-.99-2.18L5.83 12l2.18-.99L9 8.83l.99 2.18 2.18.99z"],
]);
export const SearchIcon = icon([
  ["M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"],
]);
export const NotesIcon = icon([
  ["M19 5v14H5V5zm0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2"],
  ["M14 17H7v-2h7zm3-4H7v-2h10zm0-4H7V7h10z"],
]);
export const MoreIcon = icon([
  ["M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2m0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2"],
]);
export const KeyboardHideIcon = icon([
  ["M20 3H4c-1.1 0-1.99.9-1.99 2L2 15c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 12H4V5h16zm-9-9h2v2h-2zm0 3h2v2h-2zM8 6h2v2H8zm0 3h2v2H8zM5 9h2v2H5zm0-3h2v2H5zm3 6h8v2H8zm6-3h2v2h-2zm0-3h2v2h-2zm3 3h2v2h-2zm0-3h2v2h-2zm-5 17 4-4H8z"],
]);
export const CaretUpIcon = icon([["m7 14 5-5 5 5z"]]);

const PersonIcon = icon([
  ["M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"],
]);

// Round profile picture; without a picture it shows a neutral person glyph.
export function MockAvatar({ src, alt = "", className = "", size = 40 }) {
  return (
    <div
      className={`lb-mock-avatar ${className}`}
      style={{ width: size, height: size, background: src ? undefined : "#bdbdbd" }}
    >
      {src ? <img src={src} alt={alt} /> : <PersonIcon style={{ width: "75%", height: "75%", color: "#fff" }} />}
    </div>
  );
}
