import React from "react";
import { Button } from "antd";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import OpenNotification from "../Toast/OpenNotification";
import { useCopy } from "./copy";
import { fitImage } from "./ImageFit";
import { IMAGE_MAX_MB, tooBig } from "./upload";

// One picture of a form. value: { url, file, changed }; url is what to show (null: none yet), file is
// what to upload, changed says it was replaced or removed. Nothing is sent before the form is saved.
export const pictureOf = (url) => ({ url: url || null, file: null, changed: false });

export default function ImagePick({ label, alt, spec, value, onChange, disabled }) {
  const { c } = useCopy();
  const pick = async (e) => {
    const input = e.target;
    if (!input.files[0]) return;
    if (tooBig(input.files[0])) {
      input.value = "";
      OpenNotification({ message: c("sv_image_big", { n: IMAGE_MAX_MB }), type: 3 });
      return;
    }
    // Opens the fit dialog only when the ratio differs from the recommended size.
    const file = await fitImage(input.files[0], spec);
    input.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange({ url: reader.result, file, changed: true });
    reader.readAsDataURL(file);
  };
  return (
    <div className="lb-pick">
      <div className="lb-pick-head">
        <span>
          {label} <small className="num">{`${spec.width}×${spec.height}`}</small>
        </span>
        {value.url && <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={c("ad_image_del")} title={c("ad_image_del")} disabled={disabled} onClick={() => onChange({ url: null, file: null, changed: true })} />}
      </div>
      {value.url ? (
        <img src={value.url} alt={alt} style={{ aspectRatio: `${spec.width} / ${spec.height}` }} />
      ) : (
        <label style={{ aspectRatio: `${spec.width} / ${spec.height}` }}>
          <UploadOutlined aria-hidden="true" />
          <span>{c("ad_image_pick")}</span>
          <input type="file" accept="image/png, image/jpeg, image/webp" className="lb-visually-hidden" disabled={disabled} onChange={pick} />
        </label>
      )}
    </div>
  );
}
