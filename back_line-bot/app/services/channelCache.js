// The LINE channel and its customer, looked up by webhook key.
// Every message a LINE user sends needs both, and they rarely change, so they are kept in
// memory for a short time instead of being read from MySQL twice per message.
const db = require("../models");

const TTL_MS = 30 * 1000;
const OWNER_ATTRIBUTES = [
    "id", "img_logo", "img_icon", "img_firstcard", "header_txt", "contant_txt", "url_login",
    "url_register", "theme_color", "language", "subscription_status", "subscription_expires_at",
];

const entries = new Map(); // webhookKey -> { at, promise }

const load = async (webhookKey) => {
    const line = await db.line.findOne({
        attributes: ["id", "ownerId", "channel_secret", "channel_access_token"],
        where: { webhook_key: webhookKey },
    });
    if (!line) return null;
    // owner is null when the customer is disabled (status != 0).
    const owner = await db.owners.findOne({
        attributes: OWNER_ATTRIBUTES,
        where: { id: line.ownerId, status: 0 },
        include: [
            { model: db.button, as: "buttonLogin" },
            { model: db.button, as: "buttonRegis" },
        ],
    });
    return { line, owner };
};

// Resolves to { line, owner } or null for an unknown key. Unknown keys are not remembered,
// so random keys cannot fill the memory.
const get = (webhookKey) => {
    const key = String(webhookKey || "");
    const hit = entries.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) return hit.promise;

    const promise = load(key).then(
        (value) => {
            if (!value && entries.get(key)?.promise === promise) entries.delete(key);
            return value;
        },
        (error) => {
            if (entries.get(key)?.promise === promise) entries.delete(key);
            throw error;
        }
    );
    entries.set(key, { at: Date.now(), promise });
    return promise;
};

const clear = () => entries.clear();

// Any change to a channel, a customer or a button image empties the cache at once,
// whichever controller made it.
const HOOKS = ["afterCreate", "afterUpdate", "afterDestroy", "afterUpsert", "afterBulkCreate", "afterBulkUpdate", "afterBulkDestroy"];
for (const model of [db.line, db.owners, db.button]) {
    for (const hook of HOOKS) model.addHook(hook, "channelCache", clear);
}

module.exports = { get, clear, TTL_MS };
