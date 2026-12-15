import dayjs from "dayjs";

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "14 ธ.ค. 2026" / "14 Dec 2026". Year shown in CE to match the dates customers already see.
export const fmtDate = (value, lang = "th", { year = true } = {}) => {
  if (!value) return "—";
  const d = dayjs(value);
  if (!d.isValid()) return "—";
  const m = (lang === "en" ? EN_MONTHS : TH_MONTHS)[d.month()];
  return year ? `${d.date()} ${m} ${d.year()}` : `${d.date()} ${m}`;
};

export const fmtDateTime = (value, lang = "th") => {
  if (!value) return "—";
  const d = dayjs(value);
  return `${fmtDate(d, lang)} · ${d.format("HH:mm")}`;
};

export const fmtNum = (n) => (n === null || n === undefined || n === "" ? "—" : Number(n).toLocaleString("en-US"));

export const fmtBaht = (n) => (n === null || n === undefined || n === "" ? "—" : `${Number(n).toLocaleString("en-US")} ฿`);

// Shared severity ramp: under 70% neutral, 70–99% amber, full red, 0 = feature off.
export const limitTone = (used, limit) => {
  if (!limit) return "off";
  const ratio = used / limit;
  if (ratio >= 1) return "red";
  if (ratio >= 0.7) return "amber";
  return "ok";
};

// Days clock colour: plenty, running low, gone.
export const clockTone = (daysLeft, expired) => {
  if (expired) return "red";
  if (daysLeft <= 7) return "amber";
  return "live";
};
