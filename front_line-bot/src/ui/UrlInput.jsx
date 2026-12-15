import React from "react";
import { Input } from "antd";

// "https://" is shown in front of the field and is never part of the value. Anything typed or pasted
// with a scheme ("https://", "http://", "//", even twice) has it removed on the spot. The backend's
// buildFullUrl adds https:// back when it builds the Flex button.
export const stripScheme = (v) =>
  String(v == null ? "" : v)
    .replace(/^\s+/, "")
    .replace(/^(?:(?:https?:)?\/\/)+/i, "");

export default function UrlInput({ value, onChange, placeholder = "example.com/login", ...rest }) {
  return (
    <Input
      {...rest}
      addonBefore="https://"
      value={stripScheme(value)}
      onChange={(e) => onChange && onChange(stripScheme(e.target.value))}
      placeholder={placeholder}
      inputMode="url"
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
    />
  );
}
