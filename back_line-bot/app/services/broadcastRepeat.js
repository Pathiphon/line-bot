// Timing rules for daily broadcasts. Thailand has no daylight saving, so a day is always 24 hours
// and a Bangkok calendar day is UTC shifted by +7 hours.
const DAY_MS = 24 * 60 * 60 * 1000;
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;

// A run more than this late (the server was down at the time) is skipped instead of sent late.
const LATE_LIMIT_MS = 30 * 60 * 1000;

// Stored in broadcast_runs.error for a skipped run; the panel shows its own wording for it.
const MISSED = "MISSED";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

// "YYYY-MM-DD" of the Bangkok day this instant falls on.
const bkkDay = (date) => new Date(new Date(date).getTime() + BKK_OFFSET_MS).toISOString().slice(0, 10);

// The first run of the same time of day that is strictly after `now`.
const nextRunAfter = (from, now = new Date()) => {
    let t = new Date(from).getTime();
    const limit = now.getTime();
    if (t > limit) return new Date(t);
    t += Math.ceil((limit - t + 1) / DAY_MS) * DAY_MS;
    return new Date(t);
};

// The run that follows `due`, skipping any that are already in the past.
const runAfterDue = (due, now = new Date()) => nextRunAfter(new Date(new Date(due).getTime() + DAY_MS), now);

// Bangkok day + "HH:mm" -> the instant.
const bkkInstant = (day, time) => {
    const [y, m, d] = day.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    return new Date(Date.UTC(y, m - 1, d, hh, mm) - BKK_OFFSET_MS);
};

// "HH:mm" of the Bangkok time of day.
const bkkTime = (date) => new Date(new Date(date).getTime() + BKK_OFFSET_MS).toISOString().slice(11, 16);

// "HH:mm:ss" of the Bangkok time of day, whatever time zone the server runs in.
const bkkClock = (date = new Date()) => new Date(new Date(date).getTime() + BKK_OFFSET_MS).toISOString().slice(11, 19);

// True when a run on this instant would fall after the last allowed day.
const pastUntil = (when, repeatUntil) => Boolean(repeatUntil) && bkkDay(when) > String(repeatUntil);

module.exports = {
    DAY_MS,
    LATE_LIMIT_MS,
    MISSED,
    DATE_RE,
    TIME_RE,
    bkkDay,
    bkkTime,
    bkkClock,
    bkkInstant,
    nextRunAfter,
    runAfterDue,
    pastUntil,
};
