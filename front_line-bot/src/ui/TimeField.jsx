import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "antd";
import { ClockCircleOutlined } from "@ant-design/icons";
import { useCopy } from "./copy";
import { bkkNow, DAY, hm, toMin, two } from "./time";
import "./timeField.css";

const STEP = 5; // the minute arrows move to the next 5 minutes
const PARTS = [
  { key: "hour", max: 23 },
  { key: "minute", max: 59 },
];
const QUICK = ["06:00", "12:00", "18:00", "20:00"];
const isTouch = () => window.matchMedia?.("(pointer: coarse)").matches;
const isPhone = () => window.innerWidth < 768;
const part = (m, i) => (i ? m % 60 : Math.floor(m / 60));
// The number row by its position: with the Thai layout on, those keys type letters.
const digitKey = (e) => (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ? null : (/^(?:Digit|Numpad)(\d)$/.exec(e.code || "") || [])[1]);

const Arrow = ({ up }) => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={up ? "M3.5 10L8 5.5 12.5 10" : "M3.5 6L8 10.5 12.5 6"} />
  </svg>
);

/* Two large digits: press the arrows, or type over them. A popover under the field on a computer,
   a sheet above the number pad on a phone. */
function TimeSheet({ id, anchor, start, typedFirst, focusFirst, label, quick, onSet, onClose }) {
  const { c } = useCopy();
  const hintId = useId();
  const [min, setMin] = useState(start);
  const now = useRef(start); // the same value for the timers and for keys typed faster than a render
  const [typing, setTyping] = useState(null); // { i, text, was }: the part being typed, and the time before it
  const [bad, setBad] = useState(null);
  const root = useRef(null);
  const box = useRef(null);
  const inputs = [useRef(null), useRef(null)];
  const [hourRef, minuteRef] = inputs;
  const run = useRef(0);

  const put = (m) => {
    now.current = m;
    setMin(m);
    onSet(hm(m));
  };
  const set = (m) => {
    setTyping(null);
    setBad(null);
    put(m);
  };
  const step = (i, dir) => {
    const m = now.current;
    if (!i) return set((m + dir * 60 + DAY) % DAY);
    const M = m % 60;
    const next = dir > 0 ? Math.floor(M / STEP) * STEP + STEP : Math.ceil(M / STEP) * STEP - STEP;
    return set(m - M + ((next + 60) % 60));
  };

  // Two digits fill a part and move on to the next; 3 to 9 can only be a whole hour, so it does not
  // wait for another. A number that cannot be is refused and the time from before it comes back.
  const type = (i, raw) => {
    const text = raw
      .replace(/[๐-๙]/g, (d) => d.charCodeAt(0) - 0xe50)
      .replace(/\D/g, "")
      .slice(0, 2);
    const was = text.length === 2 && typing?.i === i ? typing.was : now.current;
    if (!text) return setTyping({ i, text, was });
    const n = Number(text);
    if (n > PARTS[i].max) {
      put(was);
      setTyping({ i, text, was, reselect: true });
      setBad(i);
      return undefined;
    }
    const m = now.current;
    put(i ? m - (m % 60) + n : n * 60 + (m % 60));
    setBad(null);
    const done = text.length === 2 || (!i && n > 2);
    setTyping(done ? null : { i, text, was });
    if (done && !i) minuteRef.current.focus();
    return undefined;
  };

  useLayoutEffect(() => {
    if (typing?.reselect) inputs[typing.i].current.select();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typing]);

  // A finished minute stays selected, so typing again replaces it.
  useLayoutEffect(() => {
    if (!typing && document.activeElement === minuteRef.current) minuteRef.current.select();
  }, [typing, min, minuteRef]);

  const place = useCallback(() => {
    const el = box.current;
    if (!el || !anchor) return;
    if (isPhone()) {
      const vv = window.visualViewport;
      el.style.left = "";
      el.style.top = "";
      el.style.bottom = `${vv ? Math.max(0, window.innerHeight - vv.offsetTop - vv.height) : 0}px`; // on top of the number pad
      return;
    }
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const below = r.bottom + 6;
    const above = r.top - h - 6;
    el.style.bottom = "";
    el.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px`;
    el.style.top = `${below + h <= window.innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, window.innerHeight - h - 8)}px`;
  }, [anchor]);

  useLayoutEffect(() => {
    place();
    // On a phone the number pad waits until a digit is pressed.
    if (focusFirst || !isTouch()) hourRef.current.focus({ preventScroll: true });
    if (typedFirst) type(0, typedFirst);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const inside = (t) => root.current?.contains(t) || anchor.contains(t);
    const onDown = (e) => {
      if (!inside(e.target)) onClose(false);
    };
    const onScroll = (e) => {
      if (isPhone() || root.current?.contains(e.target)) return;
      const r = anchor.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) onClose(false);
      else place();
    };
    // Not passive: turning the wheel over a part changes it instead of scrolling the page.
    const el = box.current;
    const onWheel = (e) => {
      const col = e.target.closest?.("[data-part]");
      if (!col) return;
      e.preventDefault();
      step(Number(col.dataset.part), -Math.sign(e.deltaY));
    };
    const stop = () => clearTimeout(run.current);
    const vv = window.visualViewport;
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("focusin", onDown);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", place);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    vv?.addEventListener("resize", place);
    vv?.addEventListener("scroll", place);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stop();
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("focusin", onDown);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      vv?.removeEventListener("resize", place);
      vv?.removeEventListener("scroll", place);
      el.removeEventListener("wheel", onWheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor, place]);

  const hold = (i, dir) => (e) => {
    if (e.button) return;
    const again = (wait) => {
      step(i, dir);
      run.current = setTimeout(() => again(85), wait);
    };
    clearTimeout(run.current);
    again(380);
  };

  const done = () => {
    if (bad !== null) return;
    onSet(hm(now.current));
    onClose(true);
  };

  const onKeyDown = (e) => {
    e.stopPropagation(); // Esc and Tab here are for this sheet, not for the drawer or window under it
    if (e.key === "Escape") {
      e.preventDefault();
      onClose(true);
      return;
    }
    if (e.key === "Tab") {
      const all = [...box.current.querySelectorAll("input, button:not([tabindex='-1'])")];
      if (e.target === (e.shiftKey ? all[0] : all[all.length - 1])) {
        e.preventDefault();
        onClose(true);
      }
      return;
    }
    const i = inputs.findIndex((r) => r.current === e.target);
    if (i < 0) return;
    const el = e.target;
    const d = digitKey(e);
    if (d && !/^\d$/.test(e.key)) {
      e.preventDefault();
      type(i, el.value.slice(0, el.selectionStart) + d + el.value.slice(el.selectionEnd));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      step(i, e.key === "ArrowUp" ? 1 : -1);
      requestAnimationFrame(() => el.select());
    } else if (e.key === "Enter") {
      e.preventDefault();
      done();
    } else if (!i && [":", ".", " ", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      minuteRef.current.focus();
    } else if (i && (e.key === "ArrowLeft" || (e.key === "Backspace" && !el.value))) {
      e.preventDefault();
      hourRef.current.focus();
    }
  };

  const hint = bad === null ? c(isTouch() ? "tf_hint_touch" : "tf_hint") : c(bad ? "tf_bad_minute" : "tf_bad_hour");
  const stop = (e) => e.stopPropagation();

  return createPortal(
    // The sheet sits in the page body, but React still passes its events to the form it belongs to.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={root} className="lb-app lb-tp-root" onKeyDown={onKeyDown} onClick={stop} onMouseDown={stop} onPointerDown={stop}>
      <div className="lb-tp-bg" onPointerDown={() => onClose(false)} />
      <div ref={box} id={id} className="lb-tp" role="dialog" aria-label={label} onMouseDown={(e) => e.target.tagName !== "INPUT" && e.preventDefault()}>
        <p className="lb-tp-label">{label}</p>
        <div className="lb-tp-digits">
          {PARTS.map(({ key, max }, i) => (
            <React.Fragment key={key}>
              {i > 0 && <b aria-hidden="true">:</b>}
              <div data-part={i}>
                <button type="button" tabIndex={-1} aria-label={c(`tf_${key}_up`)} onPointerDown={hold(i, 1)} onClick={(e) => e.detail === 0 && step(i, 1)}>
                  <Arrow up />
                </button>
                <input
                  ref={inputs[i]}
                  className={bad === i ? "is-bad" : ""}
                  inputMode="numeric"
                  autoComplete="off"
                  role="spinbutton"
                  aria-label={c(`tf_${key}`)}
                  aria-valuemin={0}
                  aria-valuemax={max}
                  aria-valuenow={part(min, i)}
                  aria-invalid={bad === i}
                  aria-describedby={hintId}
                  value={typing?.i === i ? typing.text : two(part(min, i))}
                  onChange={(e) => type(i, e.target.value)}
                  onFocus={(e) => {
                    const el = e.target;
                    el.select();
                    if (isTouch()) setTimeout(() => el.select(), 60); // the tap that focused it places a cursor after this
                  }}
                  // Pressing a part that already has the cursor: take all of it again, so typing replaces it.
                  onClick={(e) => typing?.i !== i && e.target.select()}
                  onBlur={() => {
                    setTyping((v) => (v?.i === i ? null : v));
                    setBad((v) => (v === i ? null : v));
                  }}
                />
                <button type="button" tabIndex={-1} aria-label={c(`tf_${key}_down`)} onPointerDown={hold(i, -1)} onClick={(e) => e.detail === 0 && step(i, -1)}>
                  <Arrow />
                </button>
              </div>
            </React.Fragment>
          ))}
        </div>
        <p id={hintId} className={`lb-tp-hint${bad === null ? "" : " is-bad"}`} role="status">
          {hint}
        </p>
        <div className="lb-tp-quick">
          {quick.map((q) => (
            <button key={q} type="button" aria-pressed={toMin(q) === min} onClick={() => set(toMin(q))}>
              {q}
            </button>
          ))}
        </div>
        <Button type="primary" block className="lb-tp-ok" onClick={done}>
          {c("tf_use")}
        </Button>
      </div>
    </div>,
    document.body
  );
}

/**
 * A time of day, in Thai time. Every place that asks for a time uses this field.
 *   value     "HH:mm" or null (not set yet)
 *   onChange  ("HH:mm") on every change; opening the sheet and leaving it sets nothing
 *   label     the name of the time, shown on the sheet ("เวลาเริ่ม")
 *   quick     four times to press
 *   suggest   "HH:mm" the sheet starts from while no time is set; the current time otherwise
 */
export default function TimeField({ id, value, onChange, label, quick = QUICK, suggest, disabled, invalid, className = "" }) {
  const { c } = useCopy();
  const field = useRef(null);
  const sheetId = useId();
  const [sheet, setSheet] = useState(null); // { typedFirst, focusFirst } while it is open

  const close = useCallback((back) => {
    setSheet(null);
    if (back) field.current?.focus({ preventScroll: true });
  }, []);
  const open = (how = {}) => {
    if (!disabled && !sheet) setSheet(how);
  };
  const start = () => toMin(value) ?? toMin(suggest) ?? bkkNow() - (bkkNow() % STEP);

  return (
    <span className={`lb-tf ${className}`}>
      <input
        ref={field}
        id={id}
        className={`num${invalid ? " is-bad" : ""}`}
        readOnly
        disabled={disabled}
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={!!sheet}
        aria-controls={sheetId}
        aria-invalid={!!invalid}
        placeholder={c("tf_none")}
        value={value ? hm(toMin(value)) : ""}
        onClick={() => open()}
        onKeyDown={(e) => {
          const d = digitKey(e);
          if (!d && !["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) return;
          e.preventDefault();
          open({ typedFirst: d, focusFirst: true });
        }}
      />
      <span className="lb-tf-cap" aria-hidden="true">
        <ClockCircleOutlined />
      </span>
      {sheet && <TimeSheet {...sheet} id={sheetId} anchor={field.current} start={start()} label={label} quick={quick} onSet={onChange} onClose={close} />}
    </span>
  );
}
