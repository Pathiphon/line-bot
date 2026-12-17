// Keyword answers: what the bot sends for one, and the pictures their cards use.
// The card itself (template + what the customer typed) is built by services/flexCard.js.
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const { IMAGE_MAX_BYTES } = require("./upload");
const { Op } = require("sequelize");
const db = require("../models");
const flex = require("./flexCard");
const { saveCardImage, removeStoredImages } = require("./image");
const { checkMessages } = require("./lineLimits");
const { BASE_URL } = require("../config/urlimage.config.js");

const ALT_MAX = 60; // the notification text a customer may write
const imageUrl = (u) => (flex.isStored(u) ? `${BASE_URL}/${u}` : u);

// The Flex message of a card. altText: the notification text to use instead of the card's own.
const flexMessage = (card, altText) => ({
    type: "flex",
    altText: String(altText || "").trim() || flex.autoAlt(card, card.vals) || "…",
    contents: flex.strip(flex.fill(card, card.vals, "send"), imageUrl),
});

// The LINE message that answers a keyword (a keywords row).
const messageOf = (row, altText) =>
    row.type === "card" && row.card
        ? flexMessage(row.card, altText || row.alt_text || flex.autoAlt(row.card, row.card.vals) || row.keyword)
        : { type: "text", text: `${row.content} ` };

// A keyword's answer as a Broadcast, always as it is now. altText: the broadcast's notification text.
const GONE = "KEYWORD_GONE";
const broadcastOf = async (keywordId, ownerId, altText) => {
    const row = keywordId && (await db.keyword.findOne({ where: { id: keywordId, ownerId } }));
    if (!row) throw new Error(GONE);
    return messageOf(row, altText);
};

// ─── uploads ────────────────────────────────────────────────────────────────
// A card form comes as multipart: `data` (JSON) and its new pictures as img_0, img_1 ... which the
// data names as "upload:0", "upload:1" ... where a picture goes.
const MAX_FILES = 24;
const TYPES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];
const uploader = (folder) => {
    const run = multer({
        storage: multer.diskStorage({
            destination: (req, file, cb) => cb(null, `./app/images/${folder}`),
            filename: (req, file, cb) => cb(null, `${Date.now()}_${file.fieldname.replace(/\D/g, "")}${path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "")}`),
        }),
        limits: { fileSize: IMAGE_MAX_BYTES, files: MAX_FILES, fieldSize: 2 * 1024 * 1024 },
        fileFilter: (req, file, cb) => (/^img_\d+$/.test(file.fieldname) && TYPES.includes(file.mimetype) ? cb(null, true) : cb(Object.assign(new Error("Only PNG, JPG and WebP pictures"), { code: "IMAGE_TYPE" }))),
    }).any();
    return (req, res, next) =>
        run(req, res, (err) => {
            if (err) {
                dropUploads(req);
                return res.status(400).send({ status: 400, code: err.code === "LIMIT_FILE_SIZE" ? "IMAGE_TOO_BIG" : err.code === "IMAGE_TYPE" ? "IMAGE_TYPE" : "BAD_UPLOAD", message: err.message });
            }
            try {
                req.form = req.body && typeof req.body.data === "string" ? JSON.parse(req.body.data) : req.body || {};
            } catch (e) {
                dropUploads(req);
                return res.status(400).send({ status: 400, code: "BAD_UPLOAD", message: "Invalid data" });
            }
            return next();
        });
};
const fileOf = (req, ref) => {
    const m = /^upload:(\d+)$/.exec(ref);
    return m ? (req.files || []).find((f) => f.fieldname === `img_${m[1]}`) : null;
};
// Files of a request that was refused.
const dropUploads = (req) => (req.files || []).forEach((f) => fs.unlink(f.path, () => {}));

// Stores the pictures named "upload:n" inside `data` and puts their stored paths there instead.
// Each file is stored once, however often it is named. Throws { code: "IMAGE_BAD" } for one that
// cannot be read. Returns { data, saved }: the paths, to remove if the save that follows fails.
const storeUploads = async (req, data, folder) => {
    const out = new Map();
    const json = JSON.stringify(data);
    for (const f of req.files || []) {
        const n = f.fieldname.replace(/\D/g, "");
        if (!json.includes(`"upload:${n}"`)) {
            fs.unlink(f.path, () => {});
            continue;
        }
        const im = await saveCardImage(f, folder);
        if (!im) {
            await removeStoredImages([...out.values()].map((x) => x.src));
            dropUploads(req);
            throw Object.assign(new Error("The picture cannot be read"), { code: "IMAGE_BAD", status: 400 });
        }
        out.set(`upload:${n}`, im);
    }
    const go = (v) => {
        if (typeof v === "string") return out.has(v) ? out.get(v).src : v;
        if (Array.isArray(v)) return v.map(go);
        if (!v || typeof v !== "object") return v;
        // A customer's picture carries its real size, read from the file.
        if (typeof v.src === "string" && out.has(v.src)) return { ...out.get(v.src) };
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x)]));
    };
    return { data: go(data), saved: [...out.values()].map((x) => x.src) };
};

// Removes pictures no card and no template uses any more. A copied template, and the cards made from
// it, share its pictures, so each is looked up first.
const dropUnusedImages = async (paths) => {
    const unused = [];
    for (const p of new Set(paths.filter(flex.isStored))) {
        const where = { card: { [Op.like]: `%${p.replace(/[\\%_]/g, "\\$&")}%` } };
        const [a, b] = await Promise.all([db.keyword.count({ where }), db.card_template.count({ where })]);
        if (!a && !b) unused.push(p);
    }
    await removeStoredImages(unused);
};

module.exports = { ALT_MAX, imageUrl, flexMessage, messageOf, GONE, broadcastOf, checkMessages, uploader, fileOf, dropUploads, storeUploads, dropUnusedImages };
