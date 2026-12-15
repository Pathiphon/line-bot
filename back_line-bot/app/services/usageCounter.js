// Daily reply counters (the usages table), batched.
// Every LINE reply counts one, so writing each one at once would be one INSERT per message.
// Instead the counts are added up in memory and written every FLUSH_MS in a single statement,
// and once more when the process is stopped (SIGINT / SIGTERM, as pm2 and systemd send).
// The day is fixed when the reply is counted, so a reply at 23:59:59 stays on its own day.
const db = require("../models");
const { bkkDay } = require("./broadcastRepeat");

const COLUMNS = ["num_bonustime", "num_bonustime_game", "num_promotion", "num_keyword"];
const FLUSH_MS = 10 * 1000;

let pending = new Map(); // "ownerId|YYYY-MM-DD" -> { ownerId, date, num_...: n }
let flushing = null;

const add = (column, ownerId) => {
    if (!COLUMNS.includes(column) || !ownerId) return;
    const date = bkkDay(new Date());
    const key = `${ownerId}|${date}`;
    let row = pending.get(key);
    if (!row) {
        row = { ownerId, date };
        for (const c of COLUMNS) row[c] = 0;
        pending.set(key, row);
    }
    row[column] += 1;
};

// Puts counts that could not be written back, so the next flush tries them again.
const restore = (rows) => {
    for (const r of rows) {
        const key = `${r.ownerId}|${r.date}`;
        const row = pending.get(key);
        if (!row) pending.set(key, r);
        else for (const c of COLUMNS) row[c] += r[c];
    }
};

const write = async () => {
    if (!pending.size) return;
    const rows = [...pending.values()];
    pending = new Map();
    const cols = ["ownerId", "date", ...COLUMNS];
    // VALUES(col) works on MySQL 5.7 / 8.x and MariaDB alike.
    const sql =
        `INSERT INTO usages (${cols.map((c) => `\`${c}\``).join(", ")}) VALUES ` +
        rows.map(() => `(${cols.map(() => "?").join(", ")})`).join(", ") +
        ` ON DUPLICATE KEY UPDATE ` +
        COLUMNS.map((c) => `\`${c}\` = \`${c}\` + VALUES(\`${c}\`)`).join(", ");
    try {
        await db.sequelize.query(sql, { replacements: rows.flatMap((r) => cols.map((c) => r[c])) });
    } catch (error) {
        restore(rows);
        console.log("usage counter:", error.message);
    }
};

// One write at a time; a flush asked for during a write waits for it and then writes the rest.
const flush = async () => {
    while (flushing) await flushing;
    flushing = write().finally(() => {
        flushing = null;
    });
    return flushing;
};

const timer = setInterval(flush, FLUSH_MS);
timer.unref(); // never keeps the process alive on its own

let stopping = false;
const stop = (signal) => {
    if (stopping) return;
    stopping = true;
    // Give the last write at most 3 seconds, then exit as the signal asked.
    const done = () => process.exit(signal === "SIGINT" ? 130 : 143);
    setTimeout(done, 3000).unref();
    flush().finally(done);
};
process.once("SIGINT", () => stop("SIGINT"));
process.once("SIGTERM", () => stop("SIGTERM"));

module.exports = { add, flush, COLUMNS, FLUSH_MS };
