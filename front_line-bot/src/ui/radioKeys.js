// Arrow keys for a group of buttons with role="radio": moves to the next or previous one and chooses it.
// Usage: <div role="radiogroup" onKeyDown={radioKeys}>, and tabIndex={radioTab(checked)} on each button.
const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export const radioKeys = (e) => {
  const step = STEP[e.key];
  if (!step) return;
  const all = [...e.currentTarget.querySelectorAll('[role="radio"]:not(:disabled)')];
  const at = all.indexOf(document.activeElement);
  if (at < 0) return;
  e.preventDefault();
  const next = all[(at + step + all.length) % all.length];
  next.focus();
  next.click();
};
export const radioTab = (checked) => (checked ? 0 : -1);
