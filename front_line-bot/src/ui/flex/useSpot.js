import { useEffect } from "react";

// Between a form (data-ref on its fields) and the card in the phone (data-r on its parts).

// Scrolls to a field and puts the cursor in it.
export const focusIn = (box, ref) => {
  const all = [...(box?.querySelectorAll("[data-ref]") || [])];
  const hit = all.find((e) => e.dataset.ref === ref) || all.find((e) => e.dataset.ref === `${ref}:label`);
  if (!hit) return;
  const field = hit.matches("input,textarea") ? hit : hit.querySelector("input,textarea") || hit;
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  (hit.offsetParent ? hit : hit.parentElement).scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  field.focus({ preventScroll: true });
};

// Rings the part the field at `spot` writes into, and scrolls the chat to it.
export const useSpot = (chat, spot, drawn) => {
  useEffect(() => {
    const box = chat.current;
    if (!box) return;
    box.querySelectorAll(".is-at").forEach((e) => e.classList.remove("is-at"));
    const ref = spot?.replace(/:(label|val|act)$/, "");
    const el = ref && [...box.querySelectorAll("[data-r]")].find((e) => e.dataset.r === ref);
    if (!el) return;
    el.classList.add("is-at");
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top + 8) box.scrollTop -= b.top + 20 - a.top;
    else if (a.bottom > b.bottom - 8) box.scrollTop += a.bottom - b.bottom + 20;
  }, [chat, spot, drawn]);
};
