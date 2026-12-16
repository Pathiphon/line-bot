const db = require("../models");
const { Op } = db.Sequelize;
const { saveOrder } = require("../services/reorder");
const keywords = db.keyword;
const plans = require('../services/plans');
const planItems = require("../services/planItems");
const flex = require("../services/flexCard");
const cards = require("../services/keywordCards");
const { removeStoredImages } = require("../services/image");

// Customer routes only. Every query uses the signed-in customer (req.id, from the token), never an
// ownerId from the URL or the body: those are ignored.

exports.upload = cards.uploader("keyword");

const refuse = (status, code, extra = {}) => Object.assign(new Error(extra.message || code), { status, code, ...extra });
const sendError = (res, err) =>
    err.name === "SequelizeUniqueConstraintError"
        ? res.status(409).send({ status: 409, code: "KEYWORD_TAKEN", message: "Keyword already exists for this owner." })
        : res.status(err.status || 500).send({ status: err.status || 500, code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}), ...(err.problems ? { problems: err.problems } : {}) });

// A keyword from the form, checked and ready to store. old: the row being changed, or null.
// Returns { values, saved }: saved are the pictures just stored, to remove if the save fails.
const readForm = async (req, old) => {
    const f = req.form || {};
    const keyword = flex.tidy(f.keyword).slice(0, 50).trim();
    if (!keyword) throw refuse(400, "KEYWORD_EMPTY", { message: "A keyword needs letters or numbers" });
    if (flex.isReserved(keyword)) throw refuse(400, "KEYWORD_RESERVED", { message: "The bot already answers this word" });
    const others = await keywords.findAll({ attributes: ["id", "keyword"], where: { ownerId: req.id, ...(old ? { id: { [Op.ne]: old.id } } : {}) }, raw: true });
    if (others.some((k) => flex.same(k.keyword, keyword))) throw refuse(409, "KEYWORD_TAKEN", { message: "Keyword already exists for this owner." });
    const base = { keyword, status: Number(f.status) === 1 ? 1 : 0 };

    if (f.type !== "card") {
        const content = flex.noHidden(f.content).trim().slice(0, 500);
        if (!content) throw refuse(400, "CARD_INVALID", { fields: { text: "need_text" }, message: "The answer is empty" });
        return { values: { ...base, type: "text", content, alt_text: null, card: null, cardTemplateId: null }, saved: [] };
    }

    // The card's design comes from the server, never from the form: the keyword's own copy while it
    // stays on the same design, otherwise the template chosen now.
    let design = null;
    let templateId = null;
    if (f.keepCard && old && old.card) {
        design = old.card;
        templateId = old.cardTemplateId;
    } else {
        const t = await db.card_template.findOne({ where: { id: Number(f.templateId) || 0, status: 0 } });
        if (!t) throw refuse(400, "TEMPLATE_GONE", { message: "This card design is no longer offered" });
        design = { name: t.name, ...t.card };
        templateId = t.id;
    }
    const mine = new Set(flex.imagesIn(old && old.card && old.card.vals));
    const typed = flex.cleanVals(design, f.vals, (src) => mine.has(src) || Boolean(cards.fileOf(req, src)));
    const fields = flex.check(design, typed);
    if (Object.keys(fields).length) throw refuse(400, "CARD_INVALID", { fields, message: "Some parts of the card are missing or wrong" });

    const { data: vals, saved } = await cards.storeUploads(req, typed, "keyword");
    const card = { name: design.name, doc: design.doc, marks: design.marks, colors: design.colors, vals };
    const alt = flex.oneLine(f.alt_text).slice(0, cards.ALT_MAX).trim() || null;
    const values = { ...base, type: "card", content: (alt || flex.autoAlt(card, vals) || keyword).slice(0, 500), alt_text: alt, card, cardTemplateId: templateId };
    // Anything LINE would still refuse (a card with nothing in it, one that is too big).
    const empty = flex.vet(flex.fill(card, vals, "send")).some((x) => x.code === "empty_card" || x.code === "no_cards");
    const problems = empty ? ["การ์ดยังว่างอยู่"] : cards.checkMessages([cards.messageOf(values)]);
    if (problems.length) {
        await removeStoredImages(saved);
        throw refuse(400, empty ? "CARD_EMPTY" : "LINE_LIMIT", { problems, message: problems.join(" · ") });
    }
    return { values, saved };
};

exports.createKeyword = async (req, res) => {
    let saved = [];
    try {
        const ownerId = req.id;
        const limit = await plans.getLimit(req.subscriptionStatus, 'keyword');
        const sumCount = await keywords.count({ where: { ownerId } });
        if (sumCount >= limit) throw refuse(405, "KEYWORD_LIMIT", { message: `Keyword limit reached (${limit} items for ${req.subscriptionStatus} plan)` });

        const form = await readForm(req, null);
        saved = form.saved;
        const last = await keywords.max('order', { where: { ownerId } });
        const row = await keywords.create({ ...form.values, order: (last || 0) + 1, ownerId });
        return res.status(200).send({ status: true, id: row.id });
    } catch (err) {
        cards.dropUploads(req);
        await removeStoredImages(saved);
        return sendError(res, err);
    }
};

exports.updateKeyword = async (req, res) => {
    let saved = [];
    try {
        const old = await keywords.findOne({ where: { id: req.params.id, ownerId: req.id } });
        if (!old) throw refuse(404, "KEYWORD_GONE", { message: "Keyword not found." });
        const before = flex.imagesIn(old.card);
        const form = await readForm(req, old);
        saved = form.saved;
        await old.update(form.values);
        saved = [];
        await cards.dropUnusedImages(before);
        return res.status(200).send({ status: true, id: old.id });
    } catch (err) {
        cards.dropUploads(req);
        await removeStoredImages(saved);
        return sendError(res, err);
    }
};

// The customer's keywords in their order, each with the broadcasts still to go out that use it.
exports.getAllKeyword = async (req, res) => {
    try {
        const rows = await keywords.findAll({ where: { ownerId: req.id }, order: planItems.ORDER });
        const used = rows.length
            ? await db.broadcast_items.findAll({
                attributes: ["keywordId"],
                where: { keywordId: rows.map((k) => k.id) },
                include: [{ model: db.broadcast, attributes: ["id", "name", "repeat_mode", "scheduled_at", "paused"], where: { ownerId: req.id, status: 1 }, required: true }],
            })
            : [];
        res.send(rows.map((k) => ({ ...k.toJSON(), broadcasts: used.filter((u) => u.keywordId === k.id).map((u) => u.broadcast) })));
    } catch (err) {
        sendError(res, err);
    }
};

// The designs a customer can start a card from.
exports.getTemplates = async (req, res) => {
    try {
        res.send(await db.card_template.findAll({ attributes: ["id", "name", "detail", "card"], where: { status: 0 }, order: planItems.ORDER }));
    } catch (err) {
        sendError(res, err);
    }
};

exports.deleteKeyword = async (req, res) => {
    try {
        const row = await keywords.findOne({ where: { id: req.params.id, ownerId: req.id } });
        if (!row) return res.status(404).send({ message: "Keyword not found." });
        const images = flex.imagesIn(row.card);
        await row.destroy();
        await cards.dropUnusedImages(images);
        res.status(200).send({ message: "Keyword was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete Keyword" });
    }
};

exports.updateOrderKeyword = async (req, res) => {
    const keyword_data = req.body;
    try {
        await saveOrder(keywords, keyword_data, { ownerId: req.id });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.updateStatusOwnerKeyword = async (req, res) => {
    try {
        const [updated] = await keywords.update(
            { status: Number(req.body.status) === 1 ? 1 : 0 },
            { where: { id: req.params.id, ownerId: req.id } }
        );
        if (!updated) {
            // Same status as before also updates nothing; tell the two apart.
            const own = await keywords.count({ where: { id: req.params.id, ownerId: req.id } });
            if (!own) return res.status(404).send({ message: "Keyword not found." });
        }
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving promotions",
        });
    }

};
