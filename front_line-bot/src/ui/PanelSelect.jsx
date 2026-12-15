import React from "react";
import { Select } from "antd";
import "./forms.css";

// Shared pickers for the panel forms, built on antd so the panels need no second UI library.

const LANGUAGES = [
  { value: "TH", flag: "/th_icon.jpg" },
  { value: "EN", flag: "/en_icon.png" },
  { value: "MM", flag: "/mm_icon.png" },
];

const FLAG_STYLE = { width: 24, height: 16, objectFit: "cover", borderRadius: 2 };

// Flex reply language: TH, EN or MM, each with its flag.
export function LanguageSelect({ value, onChange, ...rest }) {
  return (
    <Select
      className="lb-select"
      style={{ width: "100%" }}
      value={value || undefined}
      onChange={onChange}
      options={LANGUAGES.map((l) => ({
        value: l.value,
        label: (
          <span className="lb-select-row">
            <img src={l.flag} alt="" style={FLAG_STYLE} />
            {l.value}
          </span>
        ),
      }))}
      {...rest}
    />
  );
}

/**
 * Picks one item by id and shows it as a picture (Flex buttons, customer icons).
 * `src(item)` gives the picture URL; `showName` adds the item's name beside it.
 * Ids are matched loosely (3 and "3" are the same), as the forms receive both.
 */
export function ImageOptionSelect({ value, onChange, items = [], src, alt = () => "", showName = false, ...rest }) {
  const match = items.find((item) => String(item.id) === String(value));
  const row = (item, width) => (
    <span className="lb-select-row">
      <img src={src(item)} alt={alt(item)} loading="lazy" style={{ width, height: 40, objectFit: "contain" }} />
      {showName && <span>{item.name}</span>}
    </span>
  );
  return (
    <Select
      className="lb-select lb-select-image"
      popupClassName="lb-select-image-pop"
      style={{ width: "100%" }}
      value={match ? match.id : undefined}
      onChange={onChange}
      optionLabelProp="label"
      listItemHeight={52}
      listHeight={364}
      {...rest}
    >
      {items.map((item) => (
        <Select.Option key={item.id} value={item.id} label={row(item, 140)}>
          {row(item, 120)}
        </Select.Option>
      ))}
    </Select>
  );
}
