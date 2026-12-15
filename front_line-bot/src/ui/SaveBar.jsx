import React, { useEffect, useRef, useState } from "react";
import { Button } from "antd";
import { SaveOutlined, CheckOutlined } from "@ant-design/icons";

const clock = (date) =>
  date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });

// Save bar for a long form. It stays at the bottom of the screen while the form is in view,
// says whether anything is unsaved, saves with Ctrl+S / Cmd+S and warns before the tab closes
// with unsaved changes.
//
// labels: { save, unsaved, clean, saving, saved, shortcut }
export default function SaveBar({ dirty, saving, savedAt, error, disabled, onSave, labels }) {
  const sentinel = useRef(null);
  const [stuck, setStuck] = useState(false);

  const canSave = dirty && !saving && !disabled;
  const latest = useRef({ canSave, onSave });
  latest.current = { canSave, onSave };

  // The bar is "stuck" while its own place in the form is still below the screen.
  // Only then does it get the hairline and the soft upward shadow.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([entry]) => {
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top > 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // e.code, not e.key: with a Thai keyboard layout the S key reports "ห".
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.code !== "KeyS") return;
      e.preventDefault();
      if (latest.current.canSave) latest.current.onSave();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!dirty) return undefined;
    const onLeave = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  let status;
  if (error) {
    status = (
      <span className="lb-savebar-msg is-error" role="alert">
        {error}
      </span>
    );
  } else if (saving) {
    status = <span className="lb-savebar-msg">{labels.saving}</span>;
  } else if (dirty) {
    status = (
      <span className="lb-savebar-msg is-dirty">
        <span className="lb-savebar-dot" aria-hidden="true" />
        {labels.unsaved}
      </span>
    );
  } else if (savedAt) {
    status = (
      <span className="lb-savebar-msg is-saved">
        <CheckOutlined aria-hidden="true" />
        {labels.saved}
        <span className="num">{clock(savedAt)}</span>
      </span>
    );
  } else {
    status = <span className="lb-savebar-msg">{labels.clean}</span>;
  }

  return (
    <>
      <div className={`lb-savebar${stuck ? " is-stuck" : ""}`}>
        <div className="lb-savebar-status" aria-live="polite">
          {status}
        </div>
        <Button
          type={dirty ? "primary" : "default"}
          icon={<SaveOutlined />}
          loading={saving}
          disabled={!canSave && !saving}
          onClick={onSave}
          title={labels.shortcut}
        >
          {labels.save}
        </Button>
      </div>
      <div ref={sentinel} className="lb-savebar-sentinel" aria-hidden="true" />
    </>
  );
}
