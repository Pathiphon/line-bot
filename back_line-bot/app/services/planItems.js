// Which of a customer's items the plan lets go out. Nothing is ever deleted when a customer moves to
// a smaller plan: the first N *open* items in the customer's own order are used, the rest wait. Moving
// back to a bigger plan brings them all back at once. N is the plan's limit for that feature.
const { Op } = require("sequelize");
const db = require("../models");
const plans = require("./plans");
const replyCache = require("./replyCache");
const { PROMOTION_CARDS } = require("./lineLimits");
const { tidy, hasEmoji } = require("./flexCard");

// The customer's order; the id settles two items with the same number.
const ORDER = [["order", "ASC"], ["id", "ASC"]];

// Promotions that go out now: open, in order, at most the plan's limit and what one LINE message holds.
const promotionLimit = async (planCode) => Math.min(PROMOTION_CARDS, await plans.getLimit(planCode, "promotion"));

const openPromotions = async (ownerId, planCode) => {
    const limit = await promotionLimit(planCode);
    if (limit <= 0) return [];
    return db.promotion.findAll({ where: { ownerId, status: 0 }, order: ORDER, limit });
};

// The same list for the bot, from the reply cache. The cut is made here, not in the cache, so a plan
// change counts at once.
const cachedPromotions = async (ownerId, planCode) => {
    const [limit, rows] = await Promise.all([promotionLimit(planCode), replyCache.promotions(ownerId)]);
    return rows.slice(0, limit);
};

// The answer to a keyword (its whole row), or null when there is none, it is off, or it is past the
// plan's limit. Compared here rather than in SQL, so what a member types counts as the keyword however
// it was typed: capitals, double spaces, letters from a decorative keyboard, เ twice for แ. Most
// messages are not keywords: they cost this one small query.
const findKeyword = async (ownerId, planCode, text) => {
    const limit = await plans.getLimit(planCode, "keyword");
    if (limit <= 0) return null;
    const usable = await db.keyword.findAll({ attributes: ["id", "keyword"], where: { ownerId, status: 0 }, order: ORDER, limit, raw: true });
    const typed = hasEmoji(text) ? null : tidy(text).toLowerCase();
    // Exactly as typed first: a keyword saved before emoji were left out may still hold one.
    const hit = usable.find((k) => k.keyword === text) || (typed && usable.find((k) => tidy(k.keyword).toLowerCase() === typed));
    return hit ? db.keyword.findByPk(hit.id) : null;
};

// Every keyword a Broadcast may send. One the bot does not answer in the chat (switched off) can be
// sent too, but open ones take the plan's places first.
const broadcastKeywordIds = async (ownerId, planCode) => {
    const limit = await plans.getLimit(planCode, "keyword");
    if (limit <= 0) return new Set();
    const rows = await db.keyword.findAll({ attributes: ["id"], where: { ownerId }, order: [["status", "ASC"], ...ORDER], limit, raw: true });
    return new Set(rows.map((k) => k.id));
};

// The open game times of one provider the plan covers (the limit counts per provider), narrowed by `where`.
const findOpenGameTime = async (providerSettingId, planCode, where) => {
    const limit = await plans.getLimit(planCode, "gameTime");
    if (limit <= 0) return null;
    const usable = await db.owner_game_time.findAll({ attributes: ["id"], where: { providerSettingId, status: 0 }, order: ORDER, limit, raw: true });
    if (!usable.length) return null;
    return db.owner_game_time.findOne({ where: { [Op.and]: [{ id: usable.map((g) => g.id) }, where] }, order: ORDER });
};

// Every game time a Broadcast may use. A switched-off one can be broadcast too, as before, but open
// ones take the plan's places first.
const broadcastGameTimeIds = async (ownerId, planCode) => {
    const [limit, rows] = await Promise.all([
        plans.getLimit(planCode, "gameTime"),
        db.owner_game_time.findAll({ attributes: ["id", "providerSettingId"], where: { ownerId }, order: [["status", "ASC"], ...ORDER], raw: true }),
    ]);
    const taken = new Map();
    const ids = new Set();
    for (const g of rows) {
        const n = taken.get(g.providerSettingId) || 0;
        if (n >= limit) continue;
        taken.set(g.providerSettingId, n + 1);
        ids.add(g.id);
    }
    return ids;
};

module.exports = { ORDER, promotionLimit, openPromotions, cachedPromotions, findKeyword, broadcastKeywordIds, findOpenGameTime, broadcastGameTimeIds };
