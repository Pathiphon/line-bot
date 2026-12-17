const db = require("../models");
const broadcast = db.broadcast;
const broadcast_items = db.broadcast_items;
const line = db.line;
const owners = db.owners;
const { BASE_URL } = require("../config/urlimage.config.js");
const { broadcastMessage } = require("../services/lineApi");
const { checkMessages } = require("../services/lineLimits");
const planItems = require("../services/planItems");
const fsp = require("fs").promises;
const plans = require('../services/plans');
const multer = require("multer");
const { IMAGE_MAX_BYTES, refuseKindly } = require("../services/upload");
const path = require("path");
const fs = require("fs");
const { saveCover } = require("../services/image");
const { Op, where } = require("sequelize");
const { default: PromotionFlex } = require("./function/promotion");
const { default: generateRandomFlex } = require("./function/game.js");
const { default: buildGameSetFlex, withoutFirstCard } = require("./function/game_set.js");
const repeat = require("../services/broadcastRepeat");
const broadcastQuota = require("../services/broadcastQuota");
const keywordCards = require("../services/keywordCards");


const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname.startsWith("img_message")) {
            cb(null, "./app/images/broadcast");
        } else {
            cb(new Error("Unknown fieldname"), null);
        }
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    },
});
const fileFilter = (req, file, cb) => {
    if (
        file.mimetype === "image/png" ||
        file.mimetype === "image/jpg" ||
        file.mimetype === "image/jpeg" ||
        file.mimetype === "image/webp"
    ) {
        cb(null, true);
    } else {
        cb(null, false);
    }
};

var upload_test = multer({
    storage: fileStorage,
    limits: {
        fileSize: IMAGE_MAX_BYTES,
    },
    fileFilter: fileFilter,
}).fields([
    { name: "img_message_0", maxCount: 1 },
    { name: "img_message_1", maxCount: 1 },
    { name: "img_message_2", maxCount: 1 },
]);
exports.uploadimage = refuseKindly(upload_test);

const buildImageUrl = (imgPath, baseUrl) => {
    const normalized = imgPath.replace(/\\/g, '/');
    console.log(`${baseUrl}/${normalized}`);

    return `${baseUrl}/${normalized}`;
};


exports.getAllBraodcastCountOwner = async (req, res) => {
    try {
        const exclude = Number(req.query?.exclude) || null;
        const q = await broadcastQuota.summary(req.id, req.subscriptionStatus, exclude);
        res.status(200).send({ count: q.used, ...q });
    } catch (err) {
        res.status(500).send({ status: 500, message: err.message || "Some error occurred" });
    }
};


// ─── shared by create and edit ──────────────────────────────────────────────

const MESSAGE_TYPES = ["text", "image", "promotion", "gameTime", "gameSet", "keyword"];

// When a broadcast goes out, from the composer's fields. "daily" repeats at the same time every day
// from scheduledAt, until repeatUntil (a Bangkok day) or until stopped.
// Returns { repeatMode, scheduledAt, repeatUntil } or { error }.
const parseWhen = (body) => {
    const { broadcastType } = body;
    let { scheduledAt } = body;
    const repeatMode = body.repeat === "daily" ? "daily" : "once";
    let repeatUntil = null;
    if (repeatMode === "daily") {
        const first = scheduledAt && scheduledAt !== "null" ? new Date(scheduledAt) : null;
        if (broadcastType !== "schedule" || !first || isNaN(first.getTime())) {
            return { error: "A daily broadcast needs a start date and time" };
        }
        // A start time already past today begins tomorrow at that time.
        scheduledAt = repeat.nextRunAfter(first).toISOString();
        const until = body.repeatUntil;
        if (until && until !== "null") {
            if (!repeat.DATE_RE.test(until)) return { error: "Invalid end date" };
            if (repeat.pastUntil(scheduledAt, until)) return { error: "The end date is before the first send" };
            repeatUntil = until;
        }
    }
    return { repeatMode, scheduledAt: scheduledAt === null || scheduledAt === "null" ? null : scheduledAt, repeatUntil };
};

// The message must be a known type, and what it sends must be one of this customer's own.
// Returns { message, code } to refuse it with, or null.
const checkMessage = async (msg, ownerId) => {
    if (!msg || !MESSAGE_TYPES.includes(msg.type)) return { message: `Unsupported message type: ${msg?.type}` };
    if (msg.type === "gameSet") {
        const ownSet = await db.owner_game_set.findOne({ where: { id: msg.gameSetId ?? null, ownerId }, attributes: ["id"] });
        if (!ownSet) return { message: "Unknown game set" };
    }
    if (msg.type === "gameTime") {
        const ownTime = await db.owner_game_time.findOne({ where: { id: msg.gameTimeId ?? null, ownerId }, attributes: ["id"] });
        if (!ownTime) return { message: "Unknown game time" };
    }
    if (msg.type === "keyword") {
        const own = await db.keyword.findOne({ where: { id: msg.keywordId ?? null, ownerId }, attributes: ["id"] });
        if (!own) return { code: keywordCards.GONE, message: "This keyword has been deleted" };
    }
    return null;
};

// One broadcast item from the composer's message. keepImage: the stored image to reuse when an
// edited image message comes without a new file.
const createItem = async (msg, broadcastId, req, { transaction, keepImage = null } = {}) => {
    const base = { type: msg.type, order: 1, broadcastId };
    switch (msg.type) {
        case "text":
            return broadcast_items.create({ ...base, text_message: msg.text }, { transaction });
        case "promotion":
            return broadcast_items.create(base, { transaction });
        case "gameTime":
            return broadcast_items.create({ ...base, gameTimeId: msg.gameTimeId, first_card: msg.firstCard !== false }, { transaction });
        case "gameSet":
            return broadcast_items.create({ ...base, gameSetId: msg.gameSetId, first_card: msg.firstCard !== false }, { transaction });
        case "keyword":
            return broadcast_items.create({ ...base, keywordId: msg.keywordId }, { transaction });
        case "image": {
            const file = req.files?.img_message_0?.[0];
            const img = file ? await saveCover(file, { folder: "broadcast", width: 600, height: 600, noWebp: true }) : keepImage;
            if (!img) throw Object.assign(new Error("An image message needs an image"), { status: 400 });
            return broadcast_items.create({ ...base, img_message: img }, { transaction });
        }
        default:
            throw new Error(`Unsupported message type: ${msg.type}`);
    }
};

// Promotion cards go out as they are at send time; checked on save too, so a card LINE would refuse
// is named while the owner is still in the composer.
const promotionProblems = async (ownerId, planCode, altText) => {
    const [items, OwnerData] = await Promise.all([
        planItems.openPromotions(ownerId, planCode),
        owners.findOne({ where: { id: ownerId } }),
    ]);
    if (!items.length) return ["ยังไม่มีโปรโมชั่นที่เปิดอยู่"];
    return checkMessages([PromotionFlex({ items, OwnerData, data: { altText: altText || "-" }, BASE_URL })]);
};
// A message made from something the plan no longer covers (see services/planItems.js): 400, or null.
const overPlanReply = async (req, res, msg) => {
    if (!(await broadcastQuota.contentCheck(req.id, req.subscriptionStatus))(msg)) return null;
    return res.status(400).send({ status: 400, code: "PLAN_CONTENT", message: "The plan does not cover this content" });
};

// saved: the broadcast was already stored (as a failed send), so the screen should show it there.
const lineLimitReply = (res, problems, saved = false) =>
    res.status(400).send({ status: 400, code: "LINE_LIMIT", message: problems.join(" · "), problems, saved });

const quotaFull = (res, full) =>
    res.status(405).json({ status: 405, code: full.code, message: full.message, used: full.used, limit: full.limit, daily: full.daily, dailyLimit: full.dailyLimit });

exports.createBroadcastOwner = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({ message: "Content can not be empty!" });
        return;
    }
    try {
        const { broadcastType, name } = req.body;
        // The signed-in customer, not the id in the URL.
        const ownerId = req.id;
        const messages = JSON.parse(req.body.messages);
        const LineData = JSON.parse(req.body.selectLine);

        // The LINE account must be one of this customer's own.
        const ownLine = await line.findOne({ where: { id: LineData?.id, ownerId }, attributes: ["id"] });
        if (!ownLine) {
            return res.status(400).send({ status: 400, message: "Unknown LINE account" });
        }

        const msg = messages?.[0]; // one message per broadcast
        const bad = await checkMessage(msg, ownerId);
        if (bad) return res.status(400).send({ status: 400, ...bad });
        if (await overPlanReply(req, res, msg)) return;
        if (msg.type === "promotion") {
            const problems = await promotionProblems(ownerId, req.subscriptionStatus, name);
            if (problems.length) return lineLimitReply(res, problems);
        }

        const when = parseWhen(req.body);
        if (when.error) return res.status(400).send({ status: 400, message: when.error });
        const { repeatMode, scheduledAt, repeatUntil } = when;

        // Every new broadcast needs a free slot; a daily one also needs a free daily slot.
        const full = await broadcastQuota.check({ ownerId, planCode: req.subscriptionStatus, daily: repeatMode === "daily" });
        if (full) return quotaFull(res, full);

        // The record and its message together, so a failed message leaves no empty broadcast behind.
        const broadcastData = await db.sequelize.transaction(async (transaction) => {
            const rec = await broadcast.create(
                {
                    scheduled_at: scheduledAt,
                    status: broadcastType === "now" ? 0 : 1,
                    ownerId: ownerId,
                    name: name,
                    lineId: ownLine.id,
                    repeat_mode: repeatMode,
                    repeat_until: repeatUntil,
                },
                { transaction }
            );
            await createItem(msg, rec.id, req, { transaction });
            return rec;
        });

        const OwnerData = await owners.findOne({
            attributes: ['id', 'img_logo', 'img_icon', 'img_firstcard', 'header_txt', 'contant_txt', 'url_login', 'url_register', 'theme_color', 'language', 'subscription_status', 'subscription_expires_at'],
            where: {
                id: ownerId,
                status: 0
            }, include: [
                {
                    model: db.button,
                    as: 'buttonLogin'
                },
                {
                    model: db.button,
                    as: 'buttonRegis'
                }
            ]
        });

        if (broadcastType === "now") {
            const line_channel_access_token = await line.findOne({
                where: { id: ownLine.id }, attributes: ['id', 'channel_access_token']
            })
            const broadcastItemData = await broadcast_items.findAll({ where: { broadcastId: broadcastData.id }, order: [["order", "ASC"]], });
            let broadcastItemDataToLine = [];
            // await Promise.all(
            //     broadcastItemData.map(async (msg, i) => {
            if (broadcastItemData && broadcastItemData.length > 0) {
                const msg = broadcastItemData[0]; // ดึงมาแค่ตัวแรก
                const i = 0;

                switch (msg.type) {
                    case "text":
                        broadcastItemDataToLine.push(
                            {
                                type: 'text',
                                text: `${msg.text_message}`
                            }
                        )
                        break;
                    case "promotion":
                        const PromotionData = await planItems.openPromotions(ownerId, req.subscriptionStatus);
                        broadcastItemDataToLine.push(
                            PromotionFlex({
                                items: PromotionData,
                                OwnerData: OwnerData,
                                data: { altText: name },
                                BASE_URL: BASE_URL,
                            })
                        )
                        break;
                    case "gameTime":
                        const GameScheduleData = await db.owner_game_schedule.findAll({
                            include: [
                                {
                                    model: db.games,
                                    as: "game",
                                    attributes: ["game_name", "img_game", "hex_color"],
                                    include: [
                                        {
                                            model: db.game_providers,
                                            as: "game_provider",
                                            attributes: ["img_provider", "provider_name"],
                                        },
                                    ]
                                },
                            ], where: { gameTimeId: msg.gameTimeId },
                            order: [["order", "ASC"]],
                        })


                        if (GameScheduleData.length > 0) {
                            const gameFlex =
                                generateRandomFlex({
                                    items: GameScheduleData,
                                    data: {
                                        img_provider: GameScheduleData[0].game.game_provider.img_provider,
                                        // altText: `BONUSTIME_${(GameScheduleData[0].game.game_provider.provider_name ?? "").toUpperCase()}`
                                        altText: name
                                    },
                                    BASE_URL: BASE_URL,
                                    OwnerData: OwnerData
                                });
                            broadcastItemDataToLine.push(msg.first_card === false ? withoutFirstCard(gameFlex) : gameFlex);
                        }
                        break;
                    case "gameSet":
                        broadcastItemDataToLine.push(
                            await buildGameSetFlex({ gameSetId: msg.gameSetId, ownerId, OwnerData, BASE_URL, altText: name, firstCard: msg.first_card !== false })
                        )
                        break;
                    case "keyword":
                        broadcastItemDataToLine.push(await keywordCards.broadcastOf(msg.keywordId, ownerId, name));
                        break;
                    case "image":
                        broadcastItemDataToLine.push(

                            {
                                type: 'flex',
                                altText: name,
                                contents: {
                                    type: 'bubble',
                                    hero: {
                                        type: 'image',
                                        url: buildImageUrl(msg.img_message, BASE_URL),
                                        size: 'full',
                                        aspectRatio: '1:1',
                                        aspectMode: 'cover'
                                    }
                                }
                            }

                        )
                        break;
                    default: throw new Error(`Unsupported message type: ${msg.type}`);
                }
            }
            // }));
            try {
                await broadcastMessage(line_channel_access_token.channel_access_token, broadcastItemDataToLine);

            } catch (err) {
                await broadcast.update({ status: 2, error: `${err.message}`.slice(0, 250) }, { where: { id: broadcastData.id } });
                if (err.code === "LINE_LIMIT") return lineLimitReply(res, err.problems, true);
                return res.status(500).send({ status: 500, message: err.message });
            }
        }


        res.status(200).send({ status: true });
    } catch (err) {
        res.status(err.status || 500).send({ status: err.status || 500, message: err.message });
    }
};

exports.getWebhookKeyAllinOneOwner = async (req, res) => {
    line
        .findAll(
            {
                attributes: ['id', 'ownerId', 'account_name', 'webhook_key'],
                where: { ownerId: req.id }
            },
        )
        .then((data) => {
            res.send(data);
        })
        .catch((err) => {
            res.status(500).send({
                status: 500,
                message: err.message || "Some error occurred while retrieving User.",
            });
        });
};
const removeImage = async (imgPath) => {
    if (!imgPath) return;
    const rel = imgPath.replace(/\\/g, '/');        // app\images\... -> app/images/...
    const abs = path.join(process.cwd(), rel);      // resolve from project root
    try {
        await fsp.unlink(abs);
    } catch (err) {
        if (err.code !== 'ENOENT') throw err;          // ignore "file not found", rethrow real errors
    }
};
// ─── list page: summary, history, daily broadcasts ──────────────────────────

// The game fields the panel shows (list, preview, edit).
const GAME_FIELDS = ["id", "game_name", "img_game", "hex_color", "providerId"];
const ITEM_INCLUDE = [
    {
        model: db.broadcast_items,
        as: "broadcast_items",
        include: [
            {
                model: db.owner_game_time,
                as: "owner_game_time",
                include: [{ model: db.owner_game_schedule, as: "owner_game_schedules", include: [{ model: db.games, as: "game", attributes: GAME_FIELDS }] }],
            },
            { model: db.keyword, attributes: ["id", "keyword", "type", "content", "card"] },
            {
                model: db.owner_game_set,
                attributes: ["id", "name", "value_mode"],
                include: [
                    {
                        model: db.owner_game_set_item,
                        as: "items",
                        attributes: ["id", "order", "gameId"],
                        include: [{ model: db.games, as: "game", attributes: ["id", "game_name", "img_game"], include: [{ model: db.game_providers, as: "game_provider", attributes: ["id", "img_provider", "provider_name"] }] }],
                    },
                ],
            },
        ],
    },
];
const HISTORY_LIMIT = 200;

const fail = (res, err) => res.status(500).send({ status: 500, message: err.message || "Some error occurred" });

// Counts for the list page: tab badges, the daily section and the plan quota (slots in use, see services/broadcastQuota).
exports.getSummary = async (req, res) => {
    try {
        const ownerId = req.id;
        // Two grouped queries instead of one COUNT per number.
        const [byState, runRows, limits] = await Promise.all([
            broadcast.findAll({
                attributes: ["repeat_mode", "status", [db.sequelize.fn("COUNT", db.sequelize.col("id")), "n"]],
                where: { ownerId },
                group: ["repeat_mode", "status"],
                raw: true,
            }),
            db.broadcast_runs.findAll({
                attributes: ["status", [db.sequelize.fn("COUNT", db.sequelize.col("broadcast_runs.id")), "n"]],
                include: [{ model: broadcast, attributes: [], where: { ownerId }, required: true }],
                group: ["broadcast_runs.status"],
                raw: true,
            }),
            broadcastQuota.limits(req.subscriptionStatus),
        ]);
        const n = (rows, match) => rows.filter(match).reduce((sum, r) => sum + Number(r.n), 0);
        const once = (status) => n(byState, (r) => r.repeat_mode === "once" && Number(r.status) === status);
        const runs = (status) => n(runRows, (r) => Number(r.status) === status);
        const quota = {
            used: n(byState, (r) => Number(r.status) === 1),
            daily: n(byState, (r) => r.repeat_mode === "daily" && Number(r.status) === 1),
            ...limits,
        };
        res.send({
            pending: once(1),
            sent: once(0) + runs(0),
            failed: once(2) + runs(2),
            daily: n(byState, (r) => r.repeat_mode === "daily"),
            total: n(byState, () => true),
            quota,
        });
    } catch (err) {
        fail(res, err);
    }
};

// Why a waiting broadcast of this customer would not go out when its time comes (the reasons of
// broadcastQuota.blocked, or PLAN_CONTENT), or null. The list marks it before then.
const blockedTest = async (req) => {
    const [byPlan, overPlan] = await Promise.all([broadcastQuota.blocked([req.id], { ahead: true }), broadcastQuota.contentCheck(req.id, req.subscriptionStatus)]);
    return (b) => (b.status !== 1 ? null : byPlan.get(b.id) || overPlan(b.broadcast_items?.[0]) || null);
};

// One tab of the list. 1 = one-time broadcasts waiting to go out. 0 / 2 = sent / failed, which
// merges one-time broadcasts with the runs of daily ones, newest first.
exports.getHistory = async (req, res) => {
    try {
        const status = Number(req.params.status);
        if (![0, 1, 2].includes(status)) {
            return res.status(400).send({ status: 400, message: "Unknown status" });
        }
        const ownerId = req.id;
        const once = await broadcast.findAll({
            include: ITEM_INCLUDE,
            where: { ownerId, status, repeat_mode: "once" },
            order: status === 1 ? [["scheduled_at", "ASC"]] : [["createdAt", "DESC"]],
            limit: HISTORY_LIMIT,
        });
        const blockedBy = status === 1 ? await blockedTest(req) : () => null;
        let rows = once.map((b) => ({
            key: `b${b.id}`,
            id: b.id,
            name: b.name,
            daily: false,
            at: b.scheduled_at || b.createdAt,
            createdAt: b.createdAt,
            error: status === 2 ? b.error : null,
            blocked: blockedBy(b),
            broadcast_items: b.broadcast_items,
        }));

        if (status !== 1) {
            // The runs alone first (no message content), newest first; then each broadcast's
            // content once, however many runs it has.
            const runs = await db.broadcast_runs.findAll({
                attributes: ["id", "broadcastId", "ran_at", "error"],
                where: { status },
                include: [{ model: broadcast, attributes: [], where: { ownerId }, required: true }],
                order: [["ran_at", "DESC"]],
                limit: HISTORY_LIMIT,
                raw: true,
            });
            const ids = [...new Set(runs.map((r) => r.broadcastId))];
            const parents = ids.length
                ? await broadcast.findAll({ attributes: ["id", "name", "createdAt", "edited_at"], where: { id: ids, ownerId }, include: ITEM_INCLUDE })
                : [];
            const byId = new Map(parents.map((b) => [b.id, b]));
            rows = rows.concat(
                runs.filter((r) => byId.has(r.broadcastId)).map((r) => {
                    const b = byId.get(r.broadcastId);
                    return {
                        key: `r${r.id}`,
                        id: b.id,
                        name: b.name,
                        daily: true,
                        at: r.ran_at,
                        createdAt: b.createdAt,
                        error: r.error,
                        // The message shown is today's; a run before the last edit went out with the earlier one.
                        editedSince: Boolean(b.edited_at && new Date(r.ran_at) < new Date(b.edited_at)),
                        broadcast_items: b.broadcast_items,
                    };
                })
            );
            rows.sort((a, b) => new Date(b.at) - new Date(a.at));
            rows = rows.slice(0, HISTORY_LIMIT);
        }
        res.send(rows);
    } catch (err) {
        fail(res, err);
    }
};

exports.getDaily = async (req, res) => {
    try {
        const rows = await broadcast.findAll({
            include: ITEM_INCLUDE,
            where: { ownerId: req.id, repeat_mode: "daily" },
            order: [["status", "DESC"], ["createdAt", "DESC"]],
        });
        const blockedBy = await blockedTest(req);
        res.send(rows.map((b) => ({ ...b.toJSON(), blocked: blockedBy(b) })));
    } catch (err) {
        fail(res, err);
    }
};

const findOwnDaily = (req) =>
    broadcast.findOne({ where: { id: req.params.id, ownerId: req.id, repeat_mode: "daily" } });

// Pause or resume. Resuming picks up at the next future run of the same time of day.
exports.setDailyPaused = async (req, res) => {
    try {
        const rec = await findOwnDaily(req);
        if (!rec) return res.status(404).send({ status: 404, message: "Broadcast not found" });
        if (rec.status !== 1) return res.status(409).send({ status: 409, message: "This daily broadcast has ended" });

        const paused = req.body?.paused === true || req.body?.paused === "true";
        const patch = { paused };
        if (!paused) {
            const next = repeat.nextRunAfter(rec.scheduled_at);
            patch.scheduled_at = next;
            if (repeat.pastUntil(next, rec.repeat_until)) patch.status = 0;
        }
        await rec.update(patch);
        res.send({ status: true });
    } catch (err) {
        fail(res, err);
    }
};

// Change the time of day and the last day. The next run keeps a start date still in the future,
// otherwise it is the next time of day from now. An ended broadcast with a new later end runs again.
exports.updateDailySchedule = async (req, res) => {
    try {
        const rec = await findOwnDaily(req);
        if (!rec) return res.status(404).send({ status: 404, message: "Broadcast not found" });

        const time = String(req.body?.time || "");
        const until = req.body?.repeatUntil ? String(req.body.repeatUntil) : null;
        if (!repeat.TIME_RE.test(time)) return res.status(400).send({ status: 400, message: "Invalid time" });
        if (until && !repeat.DATE_RE.test(until)) return res.status(400).send({ status: 400, message: "Invalid end date" });

        // An ended one that starts again takes a slot and a daily slot back.
        if (rec.status !== 1) {
            const full = await broadcastQuota.check({ ownerId: req.id, planCode: req.subscriptionStatus, daily: true });
            if (full) return quotaFull(res, full);
        }

        const today = repeat.bkkDay(new Date());
        const planned = repeat.bkkDay(rec.scheduled_at);
        const startDay = rec.status === 1 && planned > today ? planned : today;
        const next = repeat.nextRunAfter(repeat.bkkInstant(startDay, time));
        if (repeat.pastUntil(next, until)) {
            return res.status(400).send({ status: 400, message: "The end date is before the next send" });
        }
        await rec.update({ scheduled_at: next, repeat_until: until, status: 1 });
        res.send({ status: true });
    } catch (err) {
        fail(res, err);
    }
};

exports.deleteBroadcast = async (req, res) => {     // <-- ต้องมี async
    try {
        const id = req.params.id;

        // Only the signed-in customer's own broadcasts.
        const own = await broadcast.findOne({ where: { id, ownerId: req.id }, attributes: ["id"] });
        if (!own) {
            return res.status(404).send({ status: 404, message: "Broadcast not found" });
        }

        const items = await broadcast_items.findAll({
            where: { broadcastId: id, type: 'image' },
        });

        await broadcast.destroy({ where: { id } });

        await Promise.all(items.map((msg) => removeImage(msg.img_message)));

        res.status(200).send({ message: 'Broadcast was deleted successfully!' });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || 'Could not delete Broadcast',
        });
    }
};
// ─── edit ───────────────────────────────────────────────────────────────────
// Only what has not gone out can change: a one-time broadcast still waiting, or a daily one that
// has not ended. Sent and failed ones stay as history (copy them instead). Nothing changes in the
// last minutes before a send, so the scheduler never sends a half-edited broadcast.
const EDIT_LOCK_MS = 2 * 60 * 1000;

// Why this broadcast cannot be edited now, or null.
const editBlock = (rec, now = Date.now()) => {
    if (rec.status !== 1) return { code: "BROADCAST_DONE", message: "This broadcast has already gone out or ended" };
    const due = new Date(rec.scheduled_at).getTime();
    if (!rec.paused && due - now <= EDIT_LOCK_MS) return { code: "BROADCAST_SENDING", message: "This broadcast is about to be sent" };
    return null;
};

exports.getBroadcastForEdit = async (req, res) => {
    try {
        const rec = await broadcast.findOne({ where: { id: req.params.id, ownerId: req.id }, include: ITEM_INCLUDE });
        if (!rec) return res.status(404).send({ status: 404, message: "Broadcast not found" });
        const block = editBlock(rec);
        res.send({ ...rec.toJSON(), editable: !block, block_code: block?.code ?? null });
    } catch (err) {
        fail(res, err);
    }
};

// Same fields as addBroadcastOwner. "now" schedules it for the coming minute, sent by the scheduler.
// An image message without a new file and with keepImage keeps the stored image.
exports.updateBroadcastOwner = async (req, res) => {
    try {
        const ownerId = req.id;
        const id = Number(req.params.id);
        const { broadcastType, name } = req.body ?? {};
        const messages = JSON.parse(req.body?.messages || "[]");
        const LineData = JSON.parse(req.body?.selectLine || "null");

        const ownLine = await line.findOne({ where: { id: LineData?.id ?? null, ownerId }, attributes: ["id"] });
        if (!ownLine) return res.status(400).send({ status: 400, message: "Unknown LINE account" });

        const msg = messages[0];
        const bad = await checkMessage(msg, ownerId);
        if (bad) return res.status(400).send({ status: 400, ...bad });
        if (await overPlanReply(req, res, msg)) return;
        if (msg.type === "promotion") {
            const problems = await promotionProblems(ownerId, req.subscriptionStatus, name);
            if (problems.length) return lineLimitReply(res, problems);
        }

        let when;
        if (broadcastType === "now") {
            when = { repeatMode: "once", scheduledAt: new Date().toISOString(), repeatUntil: null };
        } else {
            when = parseWhen(req.body);
            if (when.error) return res.status(400).send({ status: 400, message: when.error });
            const at = when.scheduledAt ? new Date(when.scheduledAt) : null;
            if (!at || isNaN(at.getTime())) return res.status(400).send({ status: 400, message: "A scheduled broadcast needs a date and time" });
            if (when.repeatMode === "once" && at.getTime() < Date.now() - 60 * 1000) {
                return res.status(400).send({ status: 400, message: "The send time has passed" });
            }
        }

        let removeAfter = [];
        const out = await db.sequelize.transaction(async (transaction) => {
            // The row lock makes the scheduler wait until this edit is saved.
            const rec = await broadcast.findOne({ where: { id, ownerId }, lock: transaction.LOCK.UPDATE, transaction });
            if (!rec) return { status: 404, body: { status: 404, message: "Broadcast not found" } };
            const block = editBlock(rec);
            if (block) return { status: 409, body: { status: 409, ...block } };

            // Turning a one-time broadcast into a daily one needs a free daily slot (it already holds a slot).
            if (when.repeatMode === "daily" && rec.repeat_mode !== "daily") {
                const full = await broadcastQuota.check({ ownerId, planCode: req.subscriptionStatus, daily: true, excludeId: id });
                if (full) return { quota: full };
            }

            const old = await broadcast_items.findAll({ where: { broadcastId: id }, transaction });
            const oldImage = old.find((i) => i.type === "image" && i.img_message)?.img_message ?? null;
            const keep = msg.type === "image" && !req.files?.img_message_0?.[0] && String(msg.keepImage) === "true" ? oldImage : null;

            await broadcast_items.destroy({ where: { broadcastId: id }, transaction });
            await createItem(msg, id, req, { transaction, keepImage: keep });

            const stillDaily = when.repeatMode === "daily" && rec.repeat_mode === "daily";
            await rec.update(
                {
                    name,
                    lineId: ownLine.id,
                    scheduled_at: when.scheduledAt,
                    repeat_mode: when.repeatMode,
                    repeat_until: when.repeatUntil,
                    paused: stillDaily ? rec.paused : false,
                    edited_at: new Date(),
                },
                { transaction }
            );
            removeAfter = old.map((i) => i.img_message).filter((img) => img && img !== keep);
            return { status: 200, body: { status: true } };
        });

        if (out.quota) return quotaFull(res, out.quota);
        // Old images go only once the edit is saved, so a send never points at a missing file.
        if (out.status === 200) {
            await Promise.all(removeAfter.map((img) => removeImage(img).catch(() => {})));
        }
        res.status(out.status).send(out.body);
    } catch (err) {
        res.status(err.status || 500).send({ status: err.status || 500, message: err.message });
    }
};
