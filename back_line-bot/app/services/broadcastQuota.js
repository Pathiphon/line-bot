// Broadcast quota: a plan gives a number of slots. A slot is taken by a broadcast that is still
// working: a one-time broadcast waiting to go out, or a daily broadcast that has not ended (paused
// ones too). Both are status 1. Sent and failed history takes no slot. Daily broadcasts also have
// their own, smaller limit (plans.limit_broadcast_daily) inside the same slots.
const { Op } = require("sequelize");
const db = require("../models");
const plans = require("./plans");
const planItems = require("./planItems");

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

// Which active broadcasts must not go out now: Map of broadcast id -> reason.
//   ACCOUNT_OFF / PLAN_EXPIRED  the customer is switched off or the plan has ended (the bot stops too)
//   PLAN_OFF                    the plan has no Broadcast
//   PLAN_SLOTS / PLAN_DAILY     past the plan's number: the ones made first keep their place, and
//                               paused ones take none, so pausing one lets the next one through
const blocked = async (ownerIds) => {
    const ids = [...new Set(ownerIds)];
    const out = new Map();
    if (!ids.length) return out;
    const [owners, rows] = await Promise.all([
        db.owners.findAll({ attributes: ["id", "status", "subscription_status", "subscription_expires_at"], where: { id: ids }, raw: true }),
        db.broadcast.findAll({
            attributes: ["id", "ownerId", "repeat_mode"],
            where: { ownerId: ids, status: 1, paused: false },
            order: [["id", "ASC"]],
            raw: true,
        }),
    ]);
    const byOwner = new Map(owners.map((o) => [o.id, o]));
    for (const ownerId of ids) {
        const own = rows.filter((r) => r.ownerId === ownerId);
        const owner = byOwner.get(ownerId);
        const { limit, dailyLimit } = await limits(String(owner?.subscription_status || "").trim());
        const all =
            !owner || Number(owner.status) !== 0 ? "ACCOUNT_OFF"
            : plans.isExpired(owner.subscription_expires_at) ? "PLAN_EXPIRED"
            : limit <= 0 ? "PLAN_OFF"
            : null;
        let slots = 0;
        let daily = 0;
        for (const r of own) {
            const isDaily = r.repeat_mode === "daily";
            if (all) out.set(r.id, all);
            else if (isDaily && daily >= dailyLimit) out.set(r.id, "PLAN_DAILY");
            else if (slots >= limit) out.set(r.id, "PLAN_SLOTS");
            else {
                slots += 1;
                if (isDaily) daily += 1;
            }
        }
    }
    return out;
};

// Whether a broadcast's content is past the plan: no promotions in the plan, or a game time past its
// number. items: [{ type, gameTimeId }]. Returns a test, so a whole list needs one query.
const contentCheck = async (ownerId, planCode) => {
    const [promos, gameTimes] = await Promise.all([planItems.promotionLimit(planCode), planItems.broadcastGameTimeIds(ownerId, planCode)]);
    return (item) =>
        (item?.type === "promotion" && promos <= 0) || (item?.type === "gameTime" && item.gameTimeId != null && !gameTimes.has(Number(item.gameTimeId)))
            ? "PLAN_CONTENT"
            : null;
};

module.exports = { usage, limits, summary, check, blocked, contentCheck };
