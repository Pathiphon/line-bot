// antd theme for the panel world. Feature screens still built on antd pick this up automatically.
import "./fields.css";

// Fields read as fields: a firm 3:1 edge, a 5.4:1 placeholder, a navy focus edge with the
// panel's green ring. The lift and the right-hand caps live in ./fields.css.
const field = {
  colorBorder: "#8193a8",
  hoverBorderColor: "#3b4d64",
  activeBorderColor: "#0e1a2b",
  colorTextPlaceholder: "#5b6b81",
  activeShadow: "0 0 0 1px #fff, 0 0 0 3px #16c172",
  errorActiveShadow: "0 0 0 1px #fff, 0 0 0 3px rgba(229, 72, 77, 0.55)",
  colorBgContainerDisabled: "#f6f8fa",
  colorTextDisabled: "#8193a8",
};

const theme = {
  token: {
    fontFamily: '"Anuphan", "Noto Sans Thai", system-ui, sans-serif',
    colorPrimary: "#0e1a2b",
    // antd derives these from the primary; from navy they come out dark grey and read as a black wash
    // over selected rows, cells and options. Selection is a light cool tint instead.
    colorPrimaryBg: "#eef3f9",
    colorPrimaryBgHover: "#e4ebf4",
    colorPrimaryBorder: "#c9d3df",
    colorInfo: "#0e1a2b",
    colorSuccess: "#16c172",
    colorWarning: "#ffb020",
    colorError: "#e5484d",
    colorLink: "#0e1a2b",
    colorText: "#0e1a2b",
    colorTextSecondary: "#3b4d64",
    colorTextTertiary: "#5b6b81",
    colorBorder: "#dde3ea",
    colorBorderSecondary: "#edf0f4",
    colorBgLayout: "#eef1f4",
    colorBgContainer: "#ffffff",
    borderRadius: 8,
    borderRadiusLG: 10,
    borderRadiusSM: 6,
    controlHeight: 40,
    controlHeightSM: 32,
    controlHeightLG: 44,
    fontSize: 14,
    motionDurationFast: "0.08s",
    motionDurationMid: "0.12s",
    motionDurationSlow: "0.2s",
    boxShadowSecondary: "0 8px 24px rgba(14, 26, 43, 0.14)",
  },
  components: {
    Button: { primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", fontWeight: 600 },
    Table: {
      headerBg: "#f6f8fa",
      headerColor: "#3b4d64",
      rowHoverBg: "#f6f8fa",
      borderColor: "#edf0f4",
      rowSelectedBg: "#eef3f9",
      rowSelectedHoverBg: "#e4ebf4",
    },
    Checkbox: { colorPrimaryHover: "#2a3b53", borderRadiusSM: 5, colorBorder: "#8193a8" },
    Drawer: { paddingLG: 24 },
    Segmented: { itemSelectedBg: "#0e1a2b", itemSelectedColor: "#ffffff" },
    Tag: { defaultBg: "#f6f8fa" },
    // Derived from the navy primary these come out dark grey; keep option rows light.
    Select: { ...field, optionSelectedBg: "#edf0f4", optionActiveBg: "#f6f8fa", optionSelectedFontWeight: 600 },
    Input: field,
    InputNumber: field,
    DatePicker: field,
  },
};

export default theme;
