// Times of day as minutes from midnight (0 to 1439), and the "HH:mm" text the server and the screens use.
export const DAY = 1440;
export const two = (n) => String(n).padStart(2, "0");
export const hm = (m) => `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
// "HH:mm" or "HH:mm:ss" -> minutes, or null.
export const toMin = (text) => {
  const hit = /^(\d{1,2}):(\d{2})/.exec(text || "");
  return hit ? Number(hit[1]) * 60 + Number(hit[2]) : null;
};
// The minute of the day in Thailand, wherever the browser is: every time in the panel is Thai time.
export const bkkNow = () => Math.floor((Date.now() / 60000 + 7 * 60) % DAY);
