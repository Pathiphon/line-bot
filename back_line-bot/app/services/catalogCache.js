// The game catalogue (active providers with their active games) is the same for every customer and
// changes only when an admin edits it, so the composer's copy is kept in memory for a minute.
// Any change to a game or a provider empties it at once, whichever controller made it.
const db = require("../models");

const TTL_MS = 60 * 1000;
let entry = null; // { at, promise }

const load = () =>
    db.game_providers.findAll({
        where: { status: 0 },
        attributes: ["id", "provider_name", "img_provider", "order"],
        include: [{ model: db.games, attributes: ["id", "game_name", "img_game", "order"], where: { status: 0 }, required: true }],
        order: [
            ["order", "ASC"],
            ["id", "ASC"],
            [db.games, "order", "ASC"],
            [db.games, "id", "ASC"],
        ],
    }).then((providers) =>
        providers.map((p) => ({
            id: p.id,
            name: p.provider_name,
            img: p.img_provider,
            games: p.games.map((g) => ({ id: g.id, name: g.game_name, img: g.img_game })),
        }))
    );

// Resolves to [{ id, name, img, games: [{ id, name, img }] }]. Treat it as read-only: it is shared.
const get = () => {
    if (entry && Date.now() - entry.at < TTL_MS) return entry.promise;
    const promise = load();
    entry = { at: Date.now(), promise };
    promise.catch(() => {
        if (entry?.promise === promise) entry = null;
    });
    return promise;
};

const clear = () => {
    entry = null;
};

const HOOKS = ["afterCreate", "afterUpdate", "afterDestroy", "afterUpsert", "afterBulkCreate", "afterBulkUpdate", "afterBulkDestroy"];
for (const model of [db.games, db.game_providers]) {
    for (const hook of HOOKS) model.addHook(hook, "catalogCache", clear);
}

module.exports = { get, clear, TTL_MS };
