// Broadcast quota: a plan gives a number of slots. A slot is taken by a broadcast that is still
// working: a one-time broadcast waiting to go out, or a daily broadcast that has not ended (paused
// ones too). Both are status 1. Sent and failed history takes no slot. Daily broadcasts also have
// their own, smaller limit (plans.limit_broadcast_daily) inside the same slots.
const { Op } = require("sequelize");
const db = require("../models");
const plans = require("./plans");
const planItems = require("./planItems");
const { bkkInstant, bkkTime } = require("./broadcastRepeat");

// Slots in use, and how many of them are daily, optionally leaving one broadcast out (the one being
// edited). One grouped query.
const usage = async (ownerId, excludeId = null) => {
    const rows = await db.broadcast.findAll({
        attributes: ["repeat_mode", [db.sequelize.fn("COUNT", db.sequelize.col("id")), "n"]],
        where: { ownerId, status: 1, ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}) },
        group: ["repeat_mode"],
        raw: true,
    });
    const used = rows.reduce((sum, r) => sum + Number(r.n), 0);
    const daily = Number(rows.find((r) => r.repeat_mode === "daily")?.n || 0);
    return { used, daily };
};

const limits = async (planCode) => {
    const [limit, dailyLimit] = await Promise.all([plans.getLimit(planCode, "broadcast"), plans.getDailyLimit(planCode)]);
    return { limit, dailyLimit };
};

// Everything the composer and the list page show about the quota.
const summary = async (ownerId, planCode, excludeId = null) => ({ ...(await usage(ownerId, excludeId)), ...(await limits(planCode)) });

// Whether one more broadcast fits. takesSlot: false for a broadcast sent right away (it goes straight
// to history), which still needs a free slot to be created, like everything else.
// Returns null when it fits, otherwise { code, message } for a 405 reply.
const check = async ({ ownerId, planCode, daily, excludeId = null }) => {
    const q = await summary(ownerId, planCode, excludeId);
    if (q.used >= q.limit) {
        return { code: "BROADCAST_LIMIT", message: `Broadcast limit reached (${q.limit} active for ${planCode} plan)`, ...q };
    }
    if (daily && q.daily >= q.dailyLimit) {
        return { code: "BROADCAST_DAILY_LIMIT", message: `Daily broadcast limit reached (${q.dailyLimit} for ${planCode} plan)`, ...q };
    }
    return null;
};

// ─── at send time ───────────────────────────────────────────────────────────
// The quota above is checked when a broadcast is made. A customer who then moves to a smaller plan,
// or whose plan ends, may have more waiting than the plan covers. Those stay, but do not go out.

const MINUTE_MS = 60 * 1000;

// The minute the scheduler reaches this instant; one already due is reached in the next minute.
const tickOf = (at, now) => Math.ceil(Math.max(new Date(at).getTime(), now) / MINUTE_MS);

// The minute a broadcast gives its place back: a one-time one when its time comes (sent or failed, it
// is history after that), a daily one after its last run, never when it has no last day.
const freeAfter = (r, now) => {
    const due = new Date(r.scheduled_at).getTime();
    if (r.repeat_mode !== "daily") return tickOf(due, now);
    if (!r.repeat_until) return Infinity;
    return tickOf(Math.max(due, bkkInstant(String(r.repeat_until), bkkTime(due)).getTime()), now);
};

// The broadcasts of one customer that hold a place at the same moment, oldest first -> Map of
// broadcast id -> reason. badContent: the same, for content that cannot be sent: it takes no place.
const overPlaces = (rows, { limit, dailyLimit }, badContent) => {
    const out = new Map();
    let slots = 0;
    let daily = 0;
    for (const r of rows) {
        const isDaily = r.repeat_mode === "daily";
        if (badContent.has(r.id)) out.set(r.id, badContent.get(r.id));
        else if (isDaily && daily >= dailyLimit) out.set(r.id, "PLAN_DAILY");
        else if (slots >= limit) out.set(r.id, "PLAN_SLOTS");
        else {
            slots += 1;
            if (isDaily) daily += 1;
        }
    }
    return out;
};

// The ones among these broadcasts whose content (their first item, the one that is sent) cannot go out,
// each with its reason (contentCheck).
const contentPastPlan = async (ownerId, planCode, rows) => {
    const [test, items] = await Promise.all([
        contentCheck(ownerId, planCode),
        db.broadcast_items.findAll({
            attributes: ["broadcastId", "type", "gameTimeId", "keywordId"],
            where: { broadcastId: rows.map((r) => r.id) },
            order: [["order", "ASC"], ["id", "ASC"]],
            raw: true,
        }),
    ]);
    const first = new Map();
    for (const item of items) if (!first.has(item.broadcastId)) first.set(item.broadcastId, item);
    return new Map(rows.map((r) => [r.id, test(first.get(r.id))]).filter(([, why]) => why));
};

// Which active broadcasts must not go out: Map of broadcast id -> reason.
//   ACCOUNT_OFF / PLAN_EXPIRED  the customer is switched off or the plan has ended (the bot stops too)
//   PLAN_OFF                    the plan has no Broadcast
//   PLAN_SLOTS / PLAN_DAILY     past the plan's number: the ones made first keep their place, and
//                               paused ones take none, so pausing one lets the next one through
//   PLAN_CONTENT                content the plan does not cover. Only looked up for a customer with more
//                               broadcasts than places; contentCheck answers for every broadcast.
//   KEYWORD_GONE                the keyword it sends was deleted; looked up like PLAN_CONTENT
// The scheduler asks about this minute. ahead: for the list page, each broadcast is judged at the time
// of its own next run, when the ones due before it have given their places back.
const blocked = async (ownerIds, { ahead = false, now = new Date() } = {}) => {
    const ids = [...new Set(ownerIds)];
    const out = new Map();
    if (!ids.length) return out;
    const [owners, rows] = await Promise.all([
        db.owners.findAll({ attributes: ["id", "status", "subscription_status", "subscription_expires_at"], where: { id: ids }, raw: true }),
        db.broadcast.findAll({
            attributes: ["id", "ownerId", "repeat_mode", "scheduled_at", "repeat_until"],
            where: { ownerId: ids, status: 1, paused: false },
            order: [["id", "ASC"]],
            raw: true,
        }),
    ]);
    const byOwner = new Map(owners.map((o) => [o.id, o]));
    for (const ownerId of ids) {
        const own = rows.filter((r) => r.ownerId === ownerId);
        const owner = byOwner.get(ownerId);
        const planCode = String(owner?.subscription_status || "").trim();
        const places = await limits(planCode);
        const all =
            !owner || Number(owner.status) !== 0 ? "ACCOUNT_OFF"
            : plans.isExpired(owner.subscription_expires_at) ? "PLAN_EXPIRED"
            : places.limit <= 0 ? "PLAN_OFF"
            : null;
        if (all) {
            own.forEach((r) => out.set(r.id, all));
            continue;
        }
        if (own.length <= places.limit && own.filter((r) => r.repeat_mode === "daily").length <= places.dailyLimit) continue;

        const badContent = await contentPastPlan(ownerId, planCode, own);
        if (!ahead) {
            overPlaces(own, places, badContent).forEach((why, id) => out.set(id, why));
            continue;
        }
        const ends = new Map(own.map((r) => [r.id, freeAfter(r, now.getTime())]));
        for (const r of own) {
            const tick = tickOf(r.scheduled_at, now.getTime());
            const why = overPlaces(own.filter((x) => ends.get(x.id) >= tick), places, badContent).get(r.id);
            if (why) out.set(r.id, why);
        }
    }
    return out;
};

// Why a broadcast's content cannot go out, or null: no promotions in the plan, a game time or a keyword
// past its number (PLAN_CONTENT), or a keyword since deleted (KEYWORD_GONE). Takes the broadcast's item.
// Returns a test, so a whole list needs one query of each kind.
const contentCheck = async (ownerId, planCode) => {
    const [promos, gameTimes, keywords] = await Promise.all([
        planItems.promotionLimit(planCode),
        planItems.broadcastGameTimeIds(ownerId, planCode),
        planItems.broadcastKeywordIds(ownerId, planCode),
    ]);
    return (item) => {
        if (item?.type === "keyword") return !item.keywordId ? "KEYWORD_GONE" : keywords.has(Number(item.keywordId)) ? null : "PLAN_CONTENT";
        return (item?.type === "promotion" && promos <= 0) || (item?.type === "gameTime" && item.gameTimeId != null && !gameTimes.has(Number(item.gameTimeId)))
            ? "PLAN_CONTENT"
            : null;
    };
};

module.exports = { usage, limits, summary, check, blocked, contentCheck };
