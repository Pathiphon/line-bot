const { PROMOTION_CARDS } = require("./lineLimits");
// What the LINE webhook replies with, kept in memory for a short time per customer:
// the PROMOTION list, the BONUSTIME provider list and each provider's games.
// LINE users send the same keywords over and over, and these lists change only when the customer
// or an admin edits them; any such change empties the matching list at once (model hooks below,
// and saveOrder in services/reorder.js runs the bulk-update hooks after a drag-and-drop).
// The short TTL only bounds how stale a copy can be when several server processes run.
// Values are shared between replies: treat them as read-only (the flex builders only read them).
const db = require("../models");

const TTL_MS = 30 * 1000;

const makeStore = (load) => {
    const entries = new Map(); // key -> { at, promise }
    const get = (key) => {
        const hit = entries.get(key);
        if (hit && Date.now() - hit.at < TTL_MS) return hit.promise;
        const promise = load(key);
        entries.set(key, { at: Date.now(), promise });
        promise.catch(() => {
            if (entries.get(key)?.promise === promise) entries.delete(key);
        });
        return promise;
    };
    return { get, clear: () => entries.clear() };
};

// The customer's first open promotions, as many as one LINE message holds. The plan's own limit is
// applied by services/planItems.js.
const promotions = makeStore((ownerId) =>
    db.promotion.findAll({
        where: { ownerId, status: 0 },
        order: [["order", "ASC"], ["id", "ASC"]],
        limit: PROMOTION_CARDS,
    })
);

// The customer's active provider settings with their provider, in the customer's order.
// Used for the BONUSTIME menu and to find the setting a postback names.
const providerSettings = makeStore((ownerId) =>
    db.owner_provider_setting.findAll({
        include: [
            {
                model: db.game_providers,
                as: "game_provider",
                attributes: ["id", "img_provider", "provider_name"],
            },
        ],
        where: { status: 0, ownerId },
        order: [["order", "ASC"], ["id", "ASC"]], // as the customer's list page orders them
    })
);

// Every game of a provider (picked from at random when the customer set no games).
const providerGames = makeStore((providerId) =>
    db.games.findAll({
        attributes: ["game_name", "img_game", "hex_color"],
        where: { providerId },
    })
);

const HOOKS = ["afterCreate", "afterUpdate", "afterDestroy", "afterUpsert", "afterBulkCreate", "afterBulkUpdate", "afterBulkDestroy"];
const watch = (model, ...stores) => {
    for (const hook of HOOKS) model.addHook(hook, "replyCache", () => stores.forEach((s) => s.clear()));
};
watch(db.promotion, promotions);
watch(db.owner_provider_setting, providerSettings);
watch(db.game_providers, providerSettings, providerGames);
watch(db.games, providerGames);

const clear = () => [promotions, providerSettings, providerGames].forEach((s) => s.clear());

module.exports = {
    promotions: (ownerId) => promotions.get(Number(ownerId)),
    providerSettings: (ownerId) => providerSettings.get(Number(ownerId)),
    providerGames: (providerId) => providerGames.get(Number(providerId)),
    clear,
    TTL_MS,
};
