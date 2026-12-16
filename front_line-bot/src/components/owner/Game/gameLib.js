import { useEffect, useState } from "react";
import { bkkNow, DAY, hm, toMin } from "../../../ui/time";

// What the bot answers when a friend taps a provider, worked out the way the server does it
// (back_line-bot/app/controllers/line.controller.js and services/planItems.js):
//   1. the first open set, in the customer's order and within the plan's number, that covers the time;
//   2. otherwise games drawn from the ones the customer chose, or from all of the provider's games.

export const CARDS = 5; // games in one answer
const END_OF_DAY = "23:59:59"; // a set until 23:59 runs to the last second of the day

// The three ranges the bot draws numbers from, with the columns they are saved in.
export const NUMS = [
  { key: "w", col: "winrate", unit: "%", max: 100, label: "gp_win" },
  { key: "s", col: "spin", unit: "%", max: 100, label: "gp_spin" },
  { key: "m", col: "multiply", unit: "x", max: 999999, label: "gp_mul" },
];

export const rangeOf = (row) => Object.fromEntries(NUMS.map(({ key, col }) => [key, [row[`start_${col}`], row[`end_${col}`]]]));
export const rangeBody = (range, keys = NUMS.map((n) => n.key)) => {
  const body = {};
  for (const { key, col } of NUMS) if (keys.includes(key)) [body[`start_${col}`], body[`end_${col}`]] = range[key].map(Number);
  return body;
};

// A range typed by the customer -> the copy key of what is wrong with it, or null.
export const rangeProblem = ([a, b], max, blankOk) => {
  if (a === "" && b === "" && blankOk) return null;
  if (a === "" || b === "") return "gp_err_both";
  if (a < 1 || b > max || a > max) return "gp_err_max";
  if (Number(a) >= Number(b)) return "gp_err_order";
  return null;
};

export const nameOf = (row) => String(row?.game_provider?.provider_name ?? "").toUpperCase();

export const toGame = (g) => ({ id: g.id, name: g.game_name, img: g.img_game, hex: g.hex_color });
// A saved set -> the shape the screens use: a and b are minutes of the day, games in their order.
export const toSet = (row) => ({
  id: row.id,
  name: row.name || "",
  a: toMin(row.start_time) ?? 0,
  b: toMin(row.end_time) ?? 0,
  on: Number(row.status) === 0,
  order: row.order,
  games: [...(row.owner_game_schedules || [])]
    .sort((x, y) => x.order - y.order || x.id - y.id)
    .map((s) => ({ ...toGame(s.game || { id: s.gameId }), w: s.winrate, s: s.spin, m: s.multiply })),
});
export const setBody = (set, providerSettingId) => ({
  gameTimeData: {
    id: set.id ?? null,
    name: set.name.trim(),
    start_time: hm(set.a),
    end_time: set.b === DAY - 1 ? END_OF_DAY : hm(set.b),
    status: set.on ? 0 : 1,
    providerSettingId,
    owner_game_schedules: set.games.map((g, i) => ({ gameId: g.id, winrate: Number(g.w), spin: Number(g.s), multiply: Number(g.m), order: i + 1 })),
  },
});

// The end minute itself is the first one the set no longer covers, except 23:59, the end of the day.
const until = (b) => (b === DAY - 1 ? DAY : b);
export const covers = (s, t) => (s.a <= s.b ? t >= s.a && t < until(s.b) : t >= s.a || t < s.b);
export const usable = (sets, limit) => sets.filter((s) => s.on).slice(0, Math.max(0, limit));
export const setAt = (used, t) => used.find((s) => covers(s, t)) || null;

// The day cut into stretches by what is sent: [{ set or null, a, b }], b not included.
export const spans = (used) => {
  const edges = [...new Set([0, DAY, ...used.flatMap((s) => [s.a, until(s.b)])])].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const set = setAt(used, edges[i]);
    const last = out[out.length - 1];
    if (last && last.set === set) last.b = edges[i + 1];
    else out.push({ set, a: edges[i], b: edges[i + 1] });
  }
  return out;
};

// Two stretches for a set that runs past midnight, one otherwise.
export const pieces = (a, b) => (a <= b ? [[a, until(b)]] : [[a, DAY], [0, b]]);
export const length = (a, b) => (until(b) - a + DAY) % DAY || DAY;

// The first stretch of `set` that an open set above it takes: { a, b, by } or null.
export const overlap = (used, set) => {
  const at = used.indexOf(set);
  for (const by of used.slice(0, Math.max(0, at))) {
    let a = null;
    let n = 0;
    for (let k = 0; k < length(set.a, set.b); k++) {
      if (covers(by, (set.a + k) % DAY)) {
        if (a === null) a = (set.a + k) % DAY;
        n++;
      } else if (a !== null) break;
    }
    if (a !== null) return { a, b: (a + n) % DAY, by };
  }
  return null;
};

// ─── the sample in the phone ───
// Repeatable "random": the same seed draws the same cards, so the preview moves only when asked.
const draw = (seed) => {
  const x = Math.sin(seed * 999.7) * 43758.5;
  return x - Math.floor(x);
};
const pick = (lo, hi, seed) => Math.floor(draw(seed) * (hi - lo + 1)) + lo;
// As the bot draws them: the multiplier in round thousands when the range has one, else hundreds.
export const roll = (range, seed = Math.random() * 999) => {
  const [lo, hi] = range.m.map(Number);
  const step = [1000, 100].find((n) => Math.ceil(lo / n) <= Math.floor(hi / n)) || 1;
  return {
    w: pick(...range.w.map(Number), seed + 0.1),
    s: pick(...range.s.map(Number), seed + 0.2),
    m: pick(Math.ceil(lo / step), Math.floor(hi / step), seed + 0.3) * step,
  };
};
const five = (list, seed) =>
  list.length <= CARDS
    ? list
    : list
        .map((g, i) => [draw(seed * 31 + i + 1), g])
        .sort((a, b) => a[0] - b[0])
        .slice(0, CARDS)
        .map(([, g]) => g);

export const sampleCards = ({ set, pool, range, seed, logo }) =>
  (set ? five(set.games, seed) : five(pool, seed).map((g, i) => ({ ...g, ...roll(range, seed * 10 + i + 1) }))).map((g) => ({
    id: g.id,
    name: g.name,
    img: g.img,
    hex: g.hex,
    logo,
    winrate: g.w,
    spin: g.s,
    multiply: g.m,
  }));

export const moveTo = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

// The current minute in Thailand, kept up to date while the screen is open.
export const useNow = () => {
  const [now, setNow] = useState(bkkNow);
  useEffect(() => {
    const id = setInterval(() => setNow(bkkNow()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
};
