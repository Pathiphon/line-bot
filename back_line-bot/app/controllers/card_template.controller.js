// The card designs customers choose from for their keywords (back office: แบบการ์ด).
const db = require("../models");
const { saveOrder } = require("../services/reorder");
const { removeStoredImages } = require("../services/image");
const planItems = require("../services/planItems");
const flex = require("../services/flexCard");
const cards = require("../services/keywordCards");

const templates = db.card_template;
exports.upload = cards.uploader("card_template");

const refuse = (status, code, extra = {}) => Object.assign(new Error(extra.message || code), { status, code, ...extra });
const sendError = (res, err) => res.status(err.status || 500).send({ status: err.status || 500, code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}), ...(err.problems ? { problems: err.problems } : {}) });

// Every template, with how many customer cards were made from it.
exports.getAll = async (req, res) => {
    try {
        const [rows, counts] = await Promise.all([
            templates.findAll({ order: planItems.ORDER }),
            db.keyword.findAll({ attributes: ["cardTemplateId", [db.sequelize.fn("COUNT", db.sequelize.col("id")), "n"]], where: { cardTemplateId: { [db.Sequelize.Op.ne]: null } }, group: ["cardTemplateId"], raw: true }),
        ]);
        const uses = new Map(counts.map((c) => [c.cardTemplateId, Number(c.n)]));
        res.send(rows.map((t) => ({ ...t.toJSON(), uses: uses.get(t.id) || 0 })));
    } catch (err) {
        sendError(res, err);
    }
};

const int = (v, lo, hi, or) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : or);
// Only the marks and colours the doc really has, with sane limits.
const cleanCard = (f) => {
    const doc = flex.strip(f.doc);
    const marks = {};
    const name = (v) => flex.oneLine(v).slice(0, 30);
    const parts = flex.partsOf(doc);
    const fresh = flex.guess(doc, f.marks || {});
    flex.each(parts, (p, rep) => {
        if (p.kind === "number") return;
        const m = fresh[p.key];
        const out = { kind: p.kind, on: Boolean(m.on), label: name(m.label) };
        if (p.kind === "repeat") {
            out.many = Boolean(m.many);
            out.max = int(m.max, 1, p.of === "card" ? 12 : 20, 10);
            out.min = int(m.min, 0, out.max, 1);
            if (m.start != null) out.start = int(m.start, out.min, out.max, out.min);
        } else {
            out.opt = Boolean(m.opt);
            if (p.kind === "text") out.max = int(m.max, 1, 500, 60);
            if (p.kind === "button") out.max = int(m.max, 1, 40, 30);
            if (p.kind === "image") out.ratio = Boolean(m.ratio);
            // A button that copies what the customer typed in one of the texts.
            if (p.kind === "button" && m.from && parts.some((q) => q.key === m.from && q.kind === "text")) out.from = m.from;
        }
        marks[p.key] = out;
    });
    const given = f.colors || {};
    const colors = Object.fromEntries(
        Object.entries(flex.guessColors(doc, given)).map(([h, c]) => [h, { on: Boolean(c.on), label: name(c.label) || "สี", btn: Boolean(c.btn), ...(c.theme ? { theme: true } : {}) }])
    );
    return { doc, marks, colors };
};

const readForm = async (req) => {
    const f = req.form || {};
    const name = flex.oneLine(f.name).slice(0, 30).trim();
    if (!name) throw refuse(400, "TEMPLATE_INVALID", { fields: { name: "need_name" } });
    if (!f.doc || typeof f.doc !== "object") throw refuse(400, "TEMPLATE_INVALID", { fields: { doc: "not_flex" } });
    const bad = flex.vet(f.doc);
    if (bad.length) throw refuse(400, "FLEX_INVALID", { problems: bad });
    const own = new Set(flex.imagesIn((await templates.findAll({ attributes: ["card"] })).map((t) => t.card)));
    for (const src of flex.imagesIn(f.doc)) if (!own.has(src)) throw refuse(400, "TEMPLATE_INVALID", { fields: { doc: "unknown_image" } });
    const card = cleanCard(f);
    const fields = flex.checkTemplate(card);
    if (Object.keys(fields).length) throw refuse(400, "TEMPLATE_INVALID", { fields });
    const { data, saved } = await cards.storeUploads(req, card.doc, "card_template");
    return { values: { name, detail: flex.oneLine(f.detail).slice(0, 60), card: { ...card, doc: data }, status: Number(f.status) === 0 ? 0 : 1 }, saved };
};

exports.create = async (req, res) => {
    let saved = [];
    try {
        const form = await readForm(req);
        saved = form.saved;
        const last = await templates.max("order");
        const row = await templates.create({ ...form.values, order: (last || 0) + 1 });
        res.send({ status: true, id: row.id });
    } catch (err) {
        cards.dropUploads(req);
        await removeStoredImages(saved);
        sendError(res, err);
    }
};

// Cards customers already made keep their own copy, so this only changes what they start from next.
exports.update = async (req, res) => {
    let saved = [];
    try {
        const row = await templates.findByPk(req.params.id);
        if (!row) throw refuse(404, "TEMPLATE_GONE");
        const before = flex.imagesIn(row.card);
        const form = await readForm(req);
        saved = form.saved;
        await row.update(form.values);
        saved = [];
        await cards.dropUnusedImages(before);
        res.send({ status: true, id: row.id });
    } catch (err) {
        cards.dropUploads(req);
        await removeStoredImages(saved);
        sendError(res, err);
    }
};

exports.updateStatus = async (req, res) => {
    try {
        const row = await templates.findByPk(req.params.id);
        if (!row) throw refuse(404, "TEMPLATE_GONE");
        await row.update({ status: Number(req.body?.status) === 0 ? 0 : 1 });
        res.send({ status: true });
    } catch (err) {
        sendError(res, err);
    }
};

exports.updateOrder = async (req, res) => {
    try {
        await saveOrder(templates, req.body);
        res.send({ status: true });
    } catch (err) {
        sendError(res, err);
    }
};

exports.remove = async (req, res) => {
    try {
        const row = await templates.findByPk(req.params.id);
        if (!row) throw refuse(404, "TEMPLATE_GONE");
        const images = flex.imagesIn(row.card);
        await row.destroy();
        await cards.dropUnusedImages(images);
        res.send({ status: true });
    } catch (err) {
        sendError(res, err);
    }
};
