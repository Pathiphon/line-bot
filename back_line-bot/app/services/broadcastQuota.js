// Broadcast quota: a plan gives a number of slots. A slot is taken by a broadcast that is still
// working: a one-time broadcast waiting to go out, or a daily broadcast that has not ended (paused
// ones too). Both are status 1. Sent and failed history takes no slot. Daily broadcasts also have
// their own, smaller limit (plans.limit_broadcast_daily) inside the same slots.
const { Op } = require("sequelize");
const db = require("../models");
const plans = require("./plans");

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

module.exports = { usage, limits, summary, check };
