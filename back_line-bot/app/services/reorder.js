const db = require("../models");

// Saves a drag-and-drop ordering in one UPDATE instead of one statement per row.
// `rows` is [{ id, order }]; ids that do not exist are simply not matched.
// `scope` limits the update to matching rows, e.g. { ownerId: req.id } for a customer's own rows:
// ids belonging to someone else are then not matched either.
const saveOrder = async (model, rows, scope = {}) => {
    const clean = (Array.isArray(rows) ? rows : [])
        .map((r) => ({ id: Number(r.id), order: Number(r.order) }))
        .filter((r) => Number.isInteger(r.id) && Number.isFinite(r.order));
    if (!clean.length) return;

    const qg = db.sequelize.getQueryInterface().queryGenerator;
    const table = qg.quoteTable(model.getTableName());
    const cases = clean.map(() => "WHEN ? THEN ?").join(" ");
    const values = clean.flatMap((r) => [r.id, r.order]);
    const ids = clean.map((r) => r.id);
    const scopeKeys = Object.keys(scope);
    const scopeSql = scopeKeys.map((k) => ` AND ${qg.quoteIdentifier(k)} = ?`).join("");
    await db.sequelize.query(
        `UPDATE ${table} SET \`order\` = CASE id ${cases} END WHERE id IN (${ids.map(() => "?").join(", ")})${scopeSql}`,
        { replacements: [...values, ...ids, ...scopeKeys.map((k) => scope[k])] }
    );
    // The raw UPDATE skips Sequelize hooks: run the bulk-update ones, so the caches that watch this
    // model (game catalogue, LINE replies) are emptied as they are by any other change.
    await model.runHooks("afterBulkUpdate", { where: { id: ids, ...scope }, fields: ["order"], model });
};

module.exports = { saveOrder };
