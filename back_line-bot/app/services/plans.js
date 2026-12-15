// Plan lookups and subscription arithmetic shared by every controller and middleware.
const dayjs = require("dayjs");
const { bkkDay } = require("./broadcastRepeat");
const db = require("../models");

// Feature key -> plans column. A limit of 0 means the feature is off for that plan.
const LIMIT_COLUMNS = {
    promotion: "limit_promotion",
    gameTime: "limit_game_time",
    keyword: "limit_keyword",
    broadcast: "limit_broadcast",
};

// Not a feature of its own: how many of the broadcast slots may be daily ones.
const DAILY_COLUMN = "limit_broadcast_daily";

// The promise is cached, not only the result: calls that arrive while the plans are loading
// share that one query.
let cache = null;
let cacheAt = 0;
const CACHE_MS = 30 * 1000;

const loadPlans = () => {
    if (cache && Date.now() - cacheAt < CACHE_MS) return cache;
    const promise = db.plan
        .findAll({ order: [["sort_order", "ASC"], ["id", "ASC"]], raw: true })
        .then((rows) => new Map(rows.map((p) => [p.code, p])));
    cache = promise;
    cacheAt = Date.now();
    promise.catch(() => {
        if (cache === promise) cache = null;
    });
    return promise;
};

const invalidatePlans = () => {
    cache = null;
};

const getPlan = async (code) => (await loadPlans()).get(code) || null;

const listPlans = async () => [...(await loadPlans()).values()];

// Unknown plan codes get no features: safer than guessing a limit.
const getLimit = async (code, feature) => {
    const plan = await getPlan(code);
    const column = LIMIT_COLUMNS[feature];
    if (!plan || !column) return 0;
    return Number(plan[column]) || 0;
};

const getDailyLimit = async (code) => {
    const plan = await getPlan(code);
    return plan ? Number(plan[DAILY_COLUMN]) || 0 : 0;
};

const planAllows = async (code, feature) => (await getLimit(code, feature)) > 0;

// The Thai calendar day, not the server's: on a UTC server dayjs() would still be yesterday until 07:00.
const today = () => dayjs(bkkDay(new Date()));

const daysLeft = (expiresAt) => {
    if (!expiresAt) return -1;
    return dayjs(expiresAt).startOf("day").diff(today(), "day");
};

const isExpired = (expiresAt) => daysLeft(expiresAt) < 0;

// Renewal extends from the current expiry while active, from today once expired.
const extendFrom = (expiresAt) => {
    if (!expiresAt || isExpired(expiresAt)) return today();
    return dayjs(expiresAt).startOf("day");
};

const computeNewExpiry = (expiresAt, days) =>
    extendFrom(expiresAt).add(Number(days) || 0, "day").format("YYYY-MM-DD");

module.exports = {
    LIMIT_COLUMNS,
    DAILY_COLUMN,
    getDailyLimit,
    loadPlans,
    listPlans,
    invalidatePlans,
    getPlan,
    getLimit,
    planAllows,
    daysLeft,
    isExpired,
    extendFrom,
    computeNewExpiry,
};
