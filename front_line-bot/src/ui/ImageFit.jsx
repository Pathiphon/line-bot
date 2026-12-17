import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Modal, Segmented, Slider } from "antd";
import { useCopy } from "./copy";

// Recommended size per upload slot. The ratios are the ones the LINE Flex builders render at,
// so an image fitted here is shown in LINE without any further cropping.
export const IMAGE_SPECS = {
  icon: { width: 512, height: 512 },
  logo: { width: 1280, height: 720 },
  firstcard: { width: 1280, height: 720 },
  promotion: { width: 1024, height: 1024 },
  broadcast: { width: 1024, height: 1024 },
  game: { width: 1280, height: 720 },
  provider: { width: 512, height: 512 },
};

// An image this close to the recommended ratio is uploaded untouched.
const RATIO_TOLERANCE = 0.01;
const MAX_ZOOM = 4;

let openDialog = null;

const loadImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const ratioLabel = ({ width, height, label }) => {
  if (label) return label;
  const d = gcd(width, height);
  return `${width / d}:${height / d}`;
};

/**
 * Resolves to the file to upload: the original when its ratio already matches the spec,
 * the adjusted file when the user fits it, or null when the user cancels.
 * Falls back to the original whenever the image cannot be inspected.
 * always: open even when the ratio already matches (to move or zoom a picture again).
 * original: false hides "keep original", for places where the size is required.
 */
export async function fitImage(file, spec, { always = false, original = true } = {}) {
  if (!file || !spec || !openDialog || !/^image\/(png|jpeg|webp)$/.test(file.type)) return file;
  const url = URL.createObjectURL(file);
  let img;
  try {
    img = await loadImage(url);
  } catch {
    URL.revokeObjectURL(url);
    return file;
  }
  const want = spec.width / spec.height;
  const have = img.naturalWidth / img.naturalHeight;
  if (!always && Math.abs(have - want) / want <= RATIO_TOLERANCE) {
    URL.revokeObjectURL(url);
    return file;
  }
  return new Promise((resolve) => {
    openDialog({
      file,
      img,
      url,
      spec,
      original,
      done: (result) => {
        URL.revokeObjectURL(url);
        resolve(result);
      },
    });
  });
}

const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

const stageSize = (spec) => {
  const maxW = Math.min(520, (typeof window !== "undefined" ? window.innerWidth : 520) - 72);
  const maxH = 340;
  const k = Math.min(maxW / spec.width, maxH / spec.height);
  return { W: Math.round(spec.width * k), H: Math.round(spec.height * k) };
};

function FitDialog({ job, onClose }) {
  const { c } = useCopy();
  const { file, img, url, spec, original } = job;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const canBeClear = file.type !== "image/jpeg";

  const [mode, setMode] = useState("crop");
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: 0.5, y: 0.5 });
  const [fill, setFill] = useState(canBeClear ? "clear" : "white");
  const [busy, setBusy] = useState(false);
  const [{ W, H }, setStage] = useState(() => stageSize(spec));
  const drag = useRef(null);

  useEffect(() => {
    const onResize = () => setStage(stageSize(spec));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [spec]);

  // Where the image sits inside the stage, in stage pixels.
  const box = useMemo(() => {
    if (mode === "pad") {
      const s = Math.min(W / iw, H / ih);
      const dw = iw * s;
      const dh = ih * s;
      return { left: (W - dw) / 2, top: (H - dh) / 2, dw, dh };
    }
    const s = Math.max(W / iw, H / ih) * zoom;
    const dw = iw * s;
    const dh = ih * s;
    const clamp = (v, half) => Math.min(1 - half, Math.max(half, v));
    const cx = clamp(center.x, W / 2 / dw);
    const cy = clamp(center.y, H / 2 / dh);
    return { left: W / 2 - cx * dw, top: H / 2 - cy * dh, dw, dh };
  }, [mode, zoom, center, W, H, iw, ih]);

  const move = useCallback(
    (dx, dy) => {
      setCenter(() => {
        // Start from the clamped position so the image never "sticks" past an edge.
        const cx = (W / 2 - box.left) / box.dw;
        const cy = (H / 2 - box.top) / box.dh;
        return { x: cx - dx / box.dw, y: cy - dy / box.dh };
      });
    },
    [W, H, box]
  );

  const onPointerDown = (e) => {
    if (mode !== "crop") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    move(e.clientX - drag.current.x, e.clientY - drag.current.y);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e) => {
    if (mode !== "crop") return;
    const step = e.shiftKey ? 24 : 8;
    const by = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!by) return;
    e.preventDefault();
    move(by[0], by[1]);
  };

  const apply = () => {
    setBusy(true);
    const canvas = document.createElement("canvas");
    canvas.width = spec.width;
    canvas.height = spec.height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const padded = mode === "pad";
    // A JPEG cannot hold transparency, so a transparent border switches the output to PNG.
    const type = padded && fill === "clear" ? (file.type === "image/webp" ? "image/webp" : "image/png") : file.type;
    if (padded && fill !== "clear") {
      ctx.fillStyle = fill === "black" ? "#000000" : "#ffffff";
      ctx.fillRect(0, 0, spec.width, spec.height);
    } else if (type === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, spec.width, spec.height);
    }
    const k = spec.width / W;
    ctx.drawImage(img, box.left * k, box.top * k, box.dw * k, box.dh * k);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setBusy(false);
          return;
        }
        const base = file.name.replace(/\.[^.]+$/, "") || "image";
        onClose(new File([blob], `${base}.${EXT[type]}`, { type, lastModified: Date.now() }));
      },
      type,
      0.92
    );
  };

  const fillOptions = [
    { value: "clear", label: c("fit_fill_clear") },
    { value: "white", label: c("fit_fill_white") },
    { value: "black", label: c("fit_fill_black") },
  ];

  return (
    <Modal
      open
      centered
      width={Math.max(W + 48, 360)}
      title={c("fit_title")}
      maskClosable={false}
      onCancel={() => onClose(null)}
      footer={
        <div className="lb-fit-footer">
          <Button onClick={() => onClose(null)}>{c("cancel")}</Button>
          <span className="lb-fit-footer-end">
            {original && <Button onClick={() => onClose(file)}>{c("fit_use_original")}</Button>}
            <Button type="primary" loading={busy} onClick={apply}>
              {c("fit_apply")}
            </Button>
          </span>
        </div>
      }
    >
      <p className="lb-fit-facts">
        {c("fit_selected")} <span className="num">{iw}×{ih}</span>
        <span className="lb-fit-sep" aria-hidden="true">→</span>
        {c("fit_recommended")}{" "}
        <span className="num">
          {spec.width}×{spec.height}
        </span>{" "}
        (<span className="num">{ratioLabel(spec)}</span>)
      </p>

      <div
        className={`lb-fit-stage${mode === "crop" ? " is-crop" : ""}`}
        style={{ width: W, height: H, background: mode === "pad" && fill !== "clear" ? (fill === "black" ? "#000" : "#fff") : undefined }}
        tabIndex={0}
        role="group"
        aria-label={c("fit_stage_label")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <img
          src={url}
          alt=""
          draggable={false}
          style={{ left: box.left, top: box.top, width: box.dw, height: box.dh }}
        />
      </div>

      <div className="lb-fit-controls">
        <Segmented
          block
          value={mode}
          onChange={setMode}
          options={[
            { value: "crop", label: c("fit_mode_crop") },
            { value: "pad", label: c("fit_mode_pad") },
          ]}
        />
        {mode === "crop" ? (
          <label className="lb-fit-row">
            <span>{c("fit_zoom")}</span>
            <Slider
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={setZoom}
              tooltip={{ formatter: (v) => `${Math.round(v * 100)}%` }}
            />
          </label>
        ) : (
          <div className="lb-fit-row">
            <span>{c("fit_fill")}</span>
            <Segmented size="small" value={fill} onChange={setFill} options={fillOptions} />
          </div>
        )}
        <p className="lb-fit-hint">{mode === "crop" ? c("fit_hint_crop") : c("fit_hint_pad")}</p>
      </div>
    </Modal>
  );
}

// Mount once inside the panel's ConfigProvider. fitImage() opens it from any upload handler.
export function ImageFitHost() {
  const [job, setJob] = useState(null);
  useEffect(() => {
    openDialog = setJob;
    return () => {
      openDialog = null;
    };
  }, []);
  if (!job) return null;
  return (
    <FitDialog
      key={job.url}
      job={job}
      onClose={(result) => {
        setJob(null);
        job.done(result);
      }}
    />
  );
}
