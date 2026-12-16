// A customer's own game sets for broadcasts ("ชุดของฉัน"): games picked from any providers.
// Always the signed-in customer's sets (req.id), never an id from the URL.
const db = require("../models");
const catalogCache = require("../services/catalogCache");
const { DEFAULT_RANGE } = require("../services/gameStats");

const MAX_SETS = 30;
const MAX_GAMES = 20;
const MAX_MULTIPLY = 1000000;

const fail = (res, err) => res.status(500).send({ status: 500, message: err.message || "Some error occurred" });
const bad = (res, message) => res.status(400).send({ status: 400, message });

const SET_INCLUDE = [
    {
        model: db.owner_game_set_item,
        as: "items",
        attributes: ["id", "order", "gameId", "winrate", "spin", "multiply"],
        include: [
            {
                model: db.games,
                as: "game",
                attributes: ["id", "game_name", "img_game", "status", "providerId"],
                include: [{ model: db.game_providers, as: "game_provider", attributes: ["id", "provider_name", "img_provider", "status"] }],
            },
        ],
    },
];
const SET_ORDER = [
    ["updatedAt", "DESC"],
    [{ model: db.owner_game_set_item, as: "items" }, "order", "ASC"],
];

const isInt = (v) => Number.isInteger(v);
const inRange = (v, lo, hi) => isInt(v) && v >= lo && v <= hi;

// Checks a set from the request body; returns { error } or { set, items }.
const readSet = async (body) => {
    const name = String(body?.name ?? "").trim();
    if (!name || name.length > 30) return { error: "Name must be 1-30 characters" };

    const value_mode = body?.value_mode === "fixed" ? "fixed" : "random";
    const range_source = body?.range_source === "set" ? "set" : "provider";

    const num = (k, fallback) => (body?.[k] === undefined || body?.[k] === null ? fallback : Number(body[k]));
    const set = {
        name,
        value_mode,
        range_source,
        win_min: num("win_min", 70),
        win_max: num("win_max", 95),
        spin_min: num("spin_min", 60),
        spin_max: num("spin_max", 90),
        mul_min: num("mul_min", 9000),
        mul_max: num("mul_max", 20000),
    };
    if (!inRange(set.win_min, 0, 100) || !inRange(set.win_max, 0, 100) || set.win_min > set.win_max) return { error: "Invalid win rate range" };
    if (!inRange(set.spin_min, 0, 100) || !inRange(set.spin_max, 0, 100) || set.spin_min > set.spin_max) return { error: "Invalid free spin range" };
    if (!inRange(set.mul_min, 1, MAX_MULTIPLY) || !inRange(set.mul_max, 1, MAX_MULTIPLY) || set.mul_min > set.mul_max) return { error: "Invalid multiply range" };

    const raw = Array.isArray(body?.items) ? body.items : [];
    if (raw.length < 1 || raw.length > MAX_GAMES) return { error: `A set needs 1-${MAX_GAMES} games` };

    const items = [];
    const seen = new Set();
    for (const it of raw) {
        const gameId = Number(it?.gameId);
        if (!isInt(gameId) || seen.has(gameId)) return { error: "Invalid game list" };
        seen.add(gameId);
        const row = {
            gameId,
            order: items.length + 1,
            winrate: it?.winrate === undefined ? 80 : Number(it.winrate),
            spin: it?.spin === undefined ? 70 : Number(it.spin),
            multiply: it?.multiply === undefined ? 10000 : Number(it.multiply),
        };
        if (!inRange(row.winrate, 0, 100) || !inRange(row.spin, 0, 100) || !inRange(row.multiply, 1, MAX_MULTIPLY)) {
            return { error: "Invalid card values" };
        }
        items.push(row);
    }

    const found = await db.games.count({
        where: { id: [...seen], status: 0 },
        include: [{ model: db.game_providers, as: "game_provider", where: { status: 0 }, attributes: [] }],
    });
    if (found !== seen.size) return { error: "Some games are not available" };

    return { set, items };
};

// Every active provider with its active games, and the customer's own random range for each provider.
exports.getCatalog = async (req, res) => {
    try {
        const ownerId = req.id;
        const [providers, settings] = await Promise.all([
            catalogCache.get(),
            db.owner_provider_setting.findAll({
                where: { ownerId },
                attributes: ["providerId", "start_winrate", "end_winrate", "start_spin", "end_spin", "start_multiply", "end_multiply"],
            }),
        ]);
        const byProvider = new Map(settings.map((s) => [s.providerId, s]));
        res.send({
            providers: providers.map((p) => {
                const s = byProvider.get(p.id);
                return {
                    ...p,
                    range: s
                        ? { win: [s.start_winrate, s.end_winrate], spin: [s.start_spin, s.end_spin], mul: [s.start_multiply, s.end_multiply] }
                        : DEFAULT_RANGE,
                };
            }),
            limits: { sets: MAX_SETS, games: MAX_GAMES, cardsPerSend: 5 },
        });
    } catch (err) {
        fail(res, err);
    }
};

exports.listSets = async (req, res) => {
    try {
        const sets = await db.owner_game_set.findAll({ where: { ownerId: req.id }, include: SET_INCLUDE, order: SET_ORDER });
        res.send(sets);
    } catch (err) {
        fail(res, err);
    }
};

const findOwnSet = (req) => db.owner_game_set.findOne({ where: { id: Number(req.params.id) || 0, ownerId: req.id } });
const sendSet = async (res, id) => res.send(await db.owner_game_set.findOne({ where: { id }, include: SET_INCLUDE, order: SET_ORDER }));

exports.createSet = async (req, res) => {
    try {
        const ownerId = req.id;
        const { error, set, items } = await readSet(req.body);
        if (error) return bad(res, error);
        if ((await db.owner_game_set.count({ where: { ownerId } })) >= MAX_SETS) {
            return res.status(405).send({ status: 405, message: `Up to ${MAX_SETS} game sets` });
        }
        const created = await db.sequelize.transaction(async (t) => {
            const row = await db.owner_game_set.create({ ...set, ownerId }, { transaction: t });
            await db.owner_game_set_item.bulkCreate(
                items.map((it) => ({ ...it, gameSetId: row.id })),
                { transaction: t }
            );
            return row;
        });
        await sendSet(res, created.id);
    } catch (err) {
        fail(res, err);
    }
};

exports.updateSet = async (req, res) => {
    try {
        const own = await findOwnSet(req);
        if (!own) return res.status(404).send({ status: 404, message: "Game set not found" });
        const { error, set, items } = await readSet(req.body);
        if (error) return bad(res, error);
        await db.sequelize.transaction(async (t) => {
            await own.update(set, { transaction: t });
            await db.owner_game_set_item.destroy({ where: { gameSetId: own.id }, transaction: t });
            await db.owner_game_set_item.bulkCreate(
                items.map((it) => ({ ...it, gameSetId: own.id })),
                { transaction: t }
            );
        });
        // Bump updatedAt even when only the games changed, so the set sorts first.
        own.changed("updatedAt", true);
        await own.save({ silent: false });
        await sendSet(res, own.id);
    } catch (err) {
        fail(res, err);
    }
};

// A set still waiting to be sent (once or daily) cannot be deleted.
exports.deleteSet = async (req, res) => {
    try {
        const own = await findOwnSet(req);
        if (!own) return res.status(404).send({ status: 404, message: "Game set not found" });
        const inUse = await db.broadcast_items.count({
            where: { gameSetId: own.id },
            include: [{ model: db.broadcast, where: { status: 1, ownerId: req.id }, attributes: [], required: true }],
        });
        if (inUse > 0) {
            return res.status(409).send({ status: 409, message: "This set is used by a scheduled broadcast", inUse });
        }
        // Static destroy: the database removes the items and clears gameSetId on old broadcast items.
        await db.owner_game_set.destroy({ where: { id: own.id, ownerId: req.id } });
        res.send({ status: true });
    } catch (err) {
        fail(res, err);
    }
};

exports.MAX_GAMES = MAX_GAMES;

// ─── composer preview (nothing is sent) ─────────────────────────────────────

const { pickGameSetCards } = require("./function/game_set.js");

// What the phone preview needs to draw the first card and the chat header.
exports.getPreviewOwner = async (req, res) => {
    try {
        const o = await db.owners.findOne({
            where: { id: req.id },
            attributes: ["id", "name", "img_icon", "img_logo", "img_firstcard", "header_txt", "contant_txt", "theme_color", "language"],
            include: [
                { model: db.button, as: "buttonLogin", attributes: ["img_button"] },
                { model: db.button, as: "buttonRegis", attributes: ["img_button"] },
            ],
        });
        if (!o) return res.status(404).send({ status: 404, message: "Not found" });
        res.send({
            name: o.name,
            img_icon: o.img_icon,
            img_logo: o.img_logo,
            img_firstcard: o.img_firstcard,
            header_txt: o.header_txt,
            contant_txt: o.contant_txt,
            theme_color: o.theme_color,
            language: o.language,
            btn_login: o.buttonLogin?.img_button ?? null,
            btn_register: o.buttonRegis?.img_button ?? null,
        });
    } catch (err) {
        fail(res, err);
    }
};

// One send's worth of cards from a set, drawn the same way a real send draws them.
exports.sampleSet = async (req, res) => {
    try {
        const own = await findOwnSet(req);
        if (!own) return res.status(404).send({ status: 404, message: "Game set not found" });
        const cards = await pickGameSetCards({ gameSetId: own.id, ownerId: req.id });
        res.send(
            cards.map(({ game, winrate, spin, multiply }) => ({
                id: game.id,
                name: game.game_name,
                img: game.img_game,
                hex: game.hex_color,
                provider: game.game_provider.provider_name,
                logo: game.game_provider.img_provider,
                winrate,
                spin,
                multiply,
            }))
        );
    } catch (err) {
        if (/no active games/.test(err.message)) return res.send([]);
        fail(res, err);
    }
};
