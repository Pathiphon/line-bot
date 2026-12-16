/**
 * Puts text on the clipboard; resolves to true when it worked.
 * navigator.clipboard only exists on https (and localhost), so a plain http address falls back to
 * the older selection copy. `now` takes that path first: it finishes inside the click, before a
 * link opened by the same click moves the focus to another tab.
 */
const copyBySelection = (text) => {
  const back = document.activeElement;
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.appendChild(box);
  box.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (e) {
    ok = false;
  }
  box.remove();
  back?.focus?.({ preventScroll: true });
  return ok;
};

export default async function copyText(text, { now = false } = {}) {
  if (now && copyBySelection(text)) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return copyBySelection(text);
  }
}
