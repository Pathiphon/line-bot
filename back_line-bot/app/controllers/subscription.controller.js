// Plans, renewals and renewal settings. Payment stays manual: the operator records a renewal
// after the customer's bank transfer arrives.
const { Op, fn, col } = require("sequelize");
const jwt = require("jsonwebtoken");
const authConfig = require("../config/auth.config");
const db = require("../models");
const plans = require("../services/plans");
const broadcastQuota = require("../services/broadcastQuota");
const { bkkDay, DAY_MS } = require("../services/broadcastRepeat");

const Plan = db.plan;
const Owner = db.owners;
const History = db.subscription_history;
const Setting = db.app_setting;

const PLAN_FIELDS = [
    "name", "description", "price", "duration_days", "is_trial", "is_active", "sort_order",
    "limit_promotion", "limit_game_time", "limit_keyword", "limit_broadcast", "limit_broadcast_daily",
];
const SETTING_KEYS = ["renewal_instructions", "contact_line_id"];
const FEATURE_LABELS = { promotion: "โปรโมชั่น", gameTime: "ช่วงเวลาเกม (ต่อค่าย)", keyword: "คีย์เวิร์ด", broadcast: "Broadcast" };

const fail = (res, err, status = 500) =>
    res.status(status).send({ status, message: (err && err.message) || String(err) });

const pickPlan = (body) => {
    const out = {};
    for (const k of PLAN_FIELDS) if (body[k] !== undefined) out[k] = body[k];
    for (const k of ["price", "duration_days", "sort_order", "limit_promotion", "limit_game_time", "limit_keyword", "limit_broadcast", "limit_broadcast_daily"]) {
        if (out[k] !== undefined) out[k] = Math.max(0, parseInt(out[k], 10) || 0);
    }
    return out;
};

const readSettings = async () => {
    const rows = await Setting.findAll({ where: { key: SETTING_KEYS }, raw: true });
    const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, ""]));
    for (const r of rows) out[r.key] = r.value || "";
    return out;
};

// Current usage against each plan limit for one customer.
const usageFor = async (ownerId, plan) => {
    const [promotion, keyword, broadcast, times] = await Promise.all([
        db.promotion.count({ where: { ownerId } }),
        db.keyword.count({ where: { ownerId } }),
        // Slots in use: waiting and running daily broadcasts, not the history.
        broadcastQuota.usage(ownerId),
        db.owner_game_time.findAll({
            attributes: ["providerSettingId", [fn("COUNT", col("id")), "n"]],
            where: { ownerId },
            group: ["providerSettingId"],
            raw: true,
        }),
    ]);
    const gameTime = times.reduce((max, r) => Math.max(max, Number(r.n) || 0), 0);
    const used = { promotion, gameTime, keyword, broadcast: broadcast.used };
    return Object.entries(plans.LIMIT_COLUMNS).map(([key, column]) => ({
        key,
        label: FEATURE_LABELS[key],
        limit: plan ? Number(plan[column]) || 0 : 0,
        used: used[key],
        ...(key === "broadcast" ? { daily: broadcast.daily } : {}),
    }));
};

const statusOf = (owner, plan) => {
    const daysLeft = plans.daysLeft(owner.subscription_expires_at);
    return {
        plan_code: String(owner.subscription_status || "").trim(),
        plan_name: plan ? plan.name : String(owner.subscription_status || ""),
        expires_at: owner.subscription_expires_at,
        days_left: Math.max(daysLeft, 0),
        expired: daysLeft < 0,
    };
};

/* ───────────── Plans (operator) ───────────── */

exports.listPlans = async (req, res) => {
    try {
        const rows = await Plan.findAll({ order: [["sort_order", "ASC"], ["id", "ASC"]], raw: true });
        const counts = await Owner.findAll({
            attributes: ["subscription_status", [fn("COUNT", col("id")), "n"]],
            group: ["subscription_status"],
            raw: true,
        });
        const byCode = Object.fromEntries(counts.map((c) => [String(c.subscription_status).trim(), Number(c.n)]));
        res.send(rows.map((p) => ({ ...p, customers: byCode[p.code] || 0 })));
    } catch (err) {
        fail(res, err);
    }
};

exports.createPlan = async (req, res) => {
    try {
        const code = String(req.body.code || "").trim().toLowerCase();
        if (!/^[a-z0-9_-]{2,20}$/.test(code)) {
            return fail(res, "รหัสแพ็กต้องเป็น a-z, 0-9, - หรือ _ ยาว 2–20 ตัว", 400);
        }
        if (!String(req.body.name || "").trim()) return fail(res, "ต้องตั้งชื่อแพ็ก", 400);
        if (await Plan.findOne({ where: { code } })) return fail(res, "มีรหัสแพ็กนี้อยู่แล้ว", 409);
        const plan = await Plan.create({ ...pickPlan(req.body), code });
        plans.invalidatePlans();
        res.status(201).send(plan);
    } catch (err) {
        fail(res, err);
    }
};

// The code is immutable: customers reference it.
exports.updatePlan = async (req, res) => {
    try {
        const plan = await Plan.findByPk(req.params.id);
        if (!plan) return fail(res, "ไม่พบแพ็กนี้", 404);
        const data = pickPlan(req.body);
        if (data.name !== undefined && !String(data.name).trim()) return fail(res, "ต้องตั้งชื่อแพ็ก", 400);
        await plan.update(data);
        plans.invalidatePlans();
        res.send(plan);
    } catch (err) {
        fail(res, err);
    }
};

exports.deletePlan = async (req, res) => {
    try {
        const plan = await Plan.findByPk(req.params.id);
        if (!plan) return fail(res, "ไม่พบแพ็กนี้", 404);
        const inUse = await Owner.count({ where: { subscription_status: plan.code } });
        if (inUse > 0) return fail(res, `มีลูกค้าใช้แพ็กนี้อยู่ ${inUse} ราย ซ่อนแพ็กแทนการลบ`, 409);
        await plan.destroy();
        plans.invalidatePlans();
        res.send({ status: true });
    } catch (err) {
        fail(res, err);
    }
};

/* ───────────── Customers & renewals (operator) ───────────── */

const METRIC_FIELDS = ["num_bonustime", "num_bonustime_game", "num_promotion", "num_keyword"];
const since14 = () => bkkDay(Date.now() - 13 * DAY_MS);

exports.listCustomers = async (req, res) => {
    try {
        const [owners, planMap, lineCounts, replies] = await Promise.all([
            Owner.findAll({
                attributes: ["id", "name", "username", "img_icon", "img_logo", "status", "subscription_status", "subscription_expires_at", "createdAt"],
                order: [["createdAt", "DESC"]],
                raw: true,
            }),
            plans.loadPlans(),
            db.line.findAll({ attributes: ["ownerId", [fn("COUNT", col("id")), "n"]], group: ["ownerId"], raw: true }),
            db.usage.findAll({ where: { date: { [Op.gte]: since14() } }, raw: true }),
        ]);
        const lines = Object.fromEntries(lineCounts.map((l) => [l.ownerId, Number(l.n)]));
        // Bot replies per customer per day over the last 14 days (all four counts together).
        const byOwner = {};
        for (const r of replies) {
            const total = METRIC_FIELDS.reduce((sum, f) => sum + (Number(r[f]) || 0), 0);
            (byOwner[r.ownerId] = byOwner[r.ownerId] || {})[r.date] = total;
        }
        const days = Array.from({ length: 14 }, (_, i) => bkkDay(Date.now() - (13 - i) * DAY_MS));
        // What each customer uses against the plan, one owner at a time (a handful of counts each).
        const usages = await Promise.all(owners.map((o) => usageFor(o.id, planMap.get(String(o.subscription_status).trim()))));
        res.send(
            owners.map((o, i) => {
                const plan = planMap.get(String(o.subscription_status).trim());
                const activity = days.map((d) => (byOwner[o.id] && byOwner[o.id][d]) || 0);
                return { ...o, ...statusOf(o, plan), line_channels: lines[o.id] || 0, usage: usages[i], activity };
            })
        );
    } catch (err) {
        fail(res, err);
    }
};

exports.getCustomer = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id, {
            attributes: ["id", "name", "username", "img_icon", "status", "subscription_status", "subscription_expires_at"],
        });
        if (!owner) return fail(res, "ไม่พบลูกค้า", 404);
        const plan = await plans.getPlan(String(owner.subscription_status).trim());
        const [usage, history, daily] = await Promise.all([
            usageFor(owner.id, plan),
            History.findAll({ where: { ownerId: owner.id }, order: [["createdAt", "DESC"]], limit: 50, raw: true }),
            db.usage.findAll({ where: { ownerId: owner.id, date: { [Op.gte]: since14() } }, order: [["date", "DESC"]], raw: true }),
        ]);
        res.send({ owner, plan, ...statusOf(owner, plan), usage, history, daily });
    } catch (err) {
        fail(res, err);
    }
};

// The operator opens a customer's own panel to fix something for them. The token is the customer's,
// short-lived and marked with the operator who asked for it; the customer's plan and expiry rules still apply.
exports.actAs = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id, { attributes: ["id", "name", "api_key", "status", "subscription_status"] });
        if (!owner) return fail(res, "ไม่พบลูกค้า", 404);
        if (Number(owner.status) !== 0) return fail(res, "บัญชีนี้ถูกปิดอยู่ เปิดใช้งานก่อนจึงจะเข้าได้", 403);
        const token = jwt.sign({ id: owner.id, actor: req.userId }, authConfig.secret_owner, { expiresIn: 2 * 60 * 60 });
        console.log(`[act-as] admin ${req.userId} opened the panel of owner ${owner.id}`);
        res.send({ id: owner.id, name: owner.name, token, api_key: owner.api_key, subscription_status: owner.subscription_status });
    } catch (err) {
        fail(res, err);
    }
};

// Preview what a renewal would do, without saving.
exports.previewRenewal = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.query.ownerId, { attributes: ["id", "subscription_expires_at"] });
        if (!owner) return fail(res, "ไม่พบลูกค้า", 404);
        const days = Math.max(0, parseInt(req.query.days, 10) || 0);
        res.send({
            from: plans.extendFrom(owner.subscription_expires_at).format("YYYY-MM-DD"),
            new_expires_at: plans.computeNewExpiry(owner.subscription_expires_at, days),
        });
    } catch (err) {
        fail(res, err);
    }
};

// One step after a transfer: set the plan and add days. Never touches the customer's session.
exports.renew = async (req, res) => {
    const t = await db.sequelize.transaction();
    try {
        const ownerId = parseInt(req.body.ownerId, 10);
        const code = String(req.body.plan_code || "").trim();
        const days = parseInt(req.body.days, 10);
        if (!ownerId || !code) throw Object.assign(new Error("ต้องระบุลูกค้าและแพ็ก"), { status: 400 });
        if (!(days >= 0 && days <= 3660)) throw Object.assign(new Error("จำนวนวันต้องอยู่ระหว่าง 0–3660"), { status: 400 });

        const owner = await Owner.findByPk(ownerId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!owner) throw Object.assign(new Error("ไม่พบลูกค้า"), { status: 404 });
        const plan = await Plan.findOne({ where: { code }, transaction: t });
        if (!plan) throw Object.assign(new Error("ไม่พบแพ็กนี้"), { status: 400 });

        const previous = owner.subscription_expires_at;
        const previousCode = String(owner.subscription_status || "").trim();
        const next = plans.computeNewExpiry(previous, days);
        const type = previousCode !== code ? "change_plan" : "renew";

        await owner.update({ subscription_status: code, subscription_expires_at: next }, { transaction: t });
        const entry = await History.create(
            {
                ownerId,
                type,
                action: code,
                plan_code: code,
                days_added: days,
                amount: req.body.amount === "" || req.body.amount == null ? null : Math.max(0, parseInt(req.body.amount, 10) || 0),
                adminId: req.userId || null,
                previous_expires_at: previous,
                new_expires_at: next,
                note: (previousCode !== code ? `${previousCode} → ${code}. ` : "") + String(req.body.note || "").slice(0, 200),
            },
            { transaction: t }
        );
        await t.commit();
        res.send({ status: true, entry, subscription_status: code, subscription_expires_at: next });
    } catch (err) {
        await t.rollback();
        fail(res, err, err.status || 500);
    }
};

// Correct a date by hand (mistakes, goodwill days). Recorded like every other change.
exports.adjustExpiry = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.body.ownerId);
        if (!owner) return fail(res, "ไม่พบลูกค้า", 404);
        const next = String(req.body.expires_at || "");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) return fail(res, "รูปแบบวันที่ต้องเป็น YYYY-MM-DD", 400);
        const previous = owner.subscription_expires_at;
        await owner.update({ subscription_expires_at: next });
        await History.create({
            ownerId: owner.id,
            type: "adjust",
            action: String(owner.subscription_status).trim(),
            plan_code: String(owner.subscription_status).trim(),
            days_added: null,
            amount: null,
            adminId: req.userId || null,
            previous_expires_at: previous,
            new_expires_at: next,
            note: String(req.body.note || "").slice(0, 255),
        });
        res.send({ status: true });
    } catch (err) {
        fail(res, err);
    }
};

exports.listHistory = async (req, res) => {
    try {
        const where = {};
        if (req.query.ownerId) where.ownerId = req.query.ownerId;
        if (req.query.from) where.createdAt = { [Op.gte]: req.query.from };
        const rows = await History.findAll({
            where,
            include: [{ model: Owner, as: "owner", attributes: ["id", "name"] }],
            order: [["createdAt", "DESC"]],
            limit: Math.min(parseInt(req.query.limit, 10) || 200, 1000),
        });
        res.send(rows);
    } catch (err) {
        fail(res, err);
    }
};

/* ───────────── Settings ───────────── */

exports.getSettings = async (req, res) => {
    try {
        res.send(await readSettings());
    } catch (err) {
        fail(res, err);
    }
};

// Public: the LINE the home page's contact buttons open. Only the LINE ID leaves the server.
exports.getPublicContact = async (req, res) => {
    try {
        const row = await Setting.findOne({ where: { key: "contact_line_id" }, raw: true });
        res.set("Cache-Control", "public, max-age=300");
        res.send({ line_id: (row && row.value) || "" });
    } catch (err) {
        fail(res, err);
    }
};

exports.updateSettings = async (req, res) => {
    try {
        for (const key of SETTING_KEYS) {
            if (req.body[key] !== undefined) {
                await Setting.upsert({ key, value: String(req.body[key]).slice(0, 4000) });
            }
        }
        res.send(await readSettings());
    } catch (err) {
        fail(res, err);
    }
};

/* ───────────── Customer's own status ───────────── */

exports.myStatus = async (req, res) => {
    try {
        const owner = req.owner;
        const plan = await plans.getPlan(req.subscriptionStatus);
        const [usage, history, settings, catalog, daily] = await Promise.all([
            usageFor(owner.id, plan),
            History.findAll({
                where: { ownerId: owner.id },
                attributes: ["id", "type", "plan_code", "days_added", "previous_expires_at", "new_expires_at", "createdAt"],
                order: [["createdAt", "DESC"]],
                limit: 20,
                raw: true,
            }),
            readSettings(),
            Plan.findAll({ where: { is_active: true }, order: [["sort_order", "ASC"], ["id", "ASC"]], raw: true }),
            db.usage.findAll({
                where: { ownerId: owner.id, date: { [Op.gte]: bkkDay(Date.now() - 13 * DAY_MS) } },
                order: [["date", "DESC"]],
                raw: true,
            }),
        ]);
        const features = Object.fromEntries(usage.map((u) => [u.key, u.limit > 0]));
        res.send({
            owner: { id: owner.id, name: owner.name, img_icon: owner.img_icon },
            plan: plan
                ? { code: plan.code, name: plan.name, price: plan.price, duration_days: plan.duration_days, is_trial: plan.is_trial }
                : null,
            ...statusOf(owner, plan),
            features,
            usage,
            daily,
            history,
            settings,
            plans: catalog.map((p) => ({
                code: p.code, name: p.name, description: p.description, price: p.price, duration_days: p.duration_days, is_trial: p.is_trial,
                limits: { ...Object.fromEntries(Object.entries(plans.LIMIT_COLUMNS).map(([k, c]) => [k, p[c]])), broadcastDaily: p[plans.DAILY_COLUMN] },
            })),
        });
    } catch (err) {
        fail(res, err);
    }
};
