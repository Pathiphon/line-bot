const db = require("../models");
const { saveOrder } = require("../services/reorder");
const game_providers = db.game_providers;
const games = db.games;
const owner_provider_setting = db.owner_provider_setting;
const owner_game_setting = db.owner_game_setting;
const owner_game_time = db.owner_game_time;

// Customer routes only: always the signed-in customer (req.id), never an ownerId from the request.
// A provider setting named in the URL must be one of the customer's own.
const findOwnSetting = (req, id) =>
    owner_provider_setting.findOne({ where: { id: id ?? null, ownerId: req.id }, attributes: ["id"] });

// The number ranges a customer may change on a provider setting: [low, high, the most it can be].
const RANGES = [
    ["start_winrate", "end_winrate", 100],
    ["start_spin", "end_spin", 100],
    ["start_multiply", "end_multiply", 999999],
];
// The ranges in a request, or null when one is wrong. A range comes as a pair, low first. The bot draws
// its numbers from it and would never find one in a range outside these limits.
const pickNumbers = (body) => {
    const out = {};
    for (const [low, high, max] of RANGES) {
        if (body?.[low] === undefined && body?.[high] === undefined) continue;
        const a = Number(body[low]), b = Number(body[high]);
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b > max || a > b) return null;
        out[low] = a;
        out[high] = b;
    }
    return out;
};

// 0 = open, 1 = closed; anything else is refused.
const pickStatus = (body) => ([0, 1].includes(Number(body?.status)) ? Number(body.status) : null);

// { id: rows } of a table, counted per value of `key`.
const countBy = async (model, key, where) => {
    const rows = await model.findAll({
        attributes: [key, [db.Sequelize.fn("COUNT", db.Sequelize.col("id")), "n"]],
        where,
        group: [key],
        raw: true,
    });
    return new Map(rows.map((r) => [r[key], Number(r.n)]));
};

exports.getAllProviderOnOwner = async (req, res) => {
    try {
        const rows = await owner_provider_setting.findAll({
            include: [
                {
                    model: game_providers,
                    as: "game_provider",
                    attributes: ["id", "img_provider", "provider_name"],
                },
            ],
            where: { ownerId: req.id },
            // A closed provider keeps its place in the order.
            order: [["order", "ASC"], ["id", "ASC"]],
        });
        // game_count: the provider's games. chosen_count: the ones the customer picked to draw from (0 = all).
        const [games_n, chosen_n] = await Promise.all([
            countBy(games, "providerId", { providerId: rows.map((r) => r.providerId) }),
            countBy(owner_game_setting, "providerSettingId", { providerSettingId: rows.map((r) => r.id) }),
        ]);
        res.send(rows.map((r) => ({
            ...r.toJSON(),
            game_count: games_n.get(r.providerId) || 0,
            chosen_count: chosen_n.get(r.id) || 0,
        })));
    } catch (err) {
        res.status(500).send({
            status: 500,
            message: err.message || "Some error occurred while retrieving User.",
        });
    }
};

exports.updateOrderOwnerProvider = async (req, res) => {
    const game_data = req.body;
    try {
        await saveOrder(owner_provider_setting, game_data, { ownerId: req.id });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.updateStatusOwnerProvider = async (req, res) => {
    try {
        const status = pickStatus(req.body);
        if (status === null) return res.status(400).send({ message: "status must be 0 or 1" });
        const own = await findOwnSetting(req, req.params.id);
        if (!own) return res.status(404).send({ message: "Provider setting not found" });
        await owner_provider_setting.update({ status }, { where: { id: own.id } });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};
// Opens or closes several providers at once.
exports.updateStatusManyOwnerProvider = async (req, res) => {
    try {
        const status = pickStatus(req.body);
        const ids = (Array.isArray(req.body?.providerIds) ? req.body.providerIds : []).map(Number).filter(Number.isInteger);
        if (status === null || !ids.length) return res.status(400).send({ message: "providerIds and status (0 or 1) are required" });
        await owner_provider_setting.update({ status }, { where: { id: ids, ownerId: req.id } });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }
};
exports.updateNumberOwnerProvider = async (req, res) => {
    const { providerIds } = req.body;
    try {
        const updateData = pickNumbers(req.body);
        if (!updateData) return res.status(400).json({ message: "Number range is not valid" });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ message: "No fields to update" });
        }

        await owner_provider_setting.update(updateData, {
            where: {
                id: providerIds,
                ownerId: req.id,
            },
        });

        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.GetOneProviderOwner = async (req, res) => {
    try {
        const owner_provider_settingData = await owner_provider_setting.findOne({
            include: [
                {
                    model: db.game_providers,
                    as: "game_provider",
                },
            ],
            where: {
                id: req.params.providerSettingId,
                ownerId: req.id,
            },
        });
        if (!owner_provider_settingData) {
            return res.status(404).json({ message: "Provider setting not found" });
        }

        return res.status(200).send(owner_provider_settingData);

    } catch (error) {
        return res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving User.",
        });
    }

}

exports.updateNumberProviderByOwner = async (req, res) => {
    try {
        const own = await findOwnSetting(req, req.params.providerSettingId);
        if (!own) return res.status(404).send({ message: "Provider setting not found" });
        const updateData = pickNumbers(req.body);
        if (!updateData) return res.status(400).json({ message: "Number range is not valid" });
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ message: "No fields to update" });
        }
        await owner_provider_setting.update(updateData, { where: { id: own.id } });

        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.crateOwnerGameSetting = async (req, res) => {
    try {
        const owner_game_data = Array.isArray(req.body.selectedProviderIds) ? req.body.selectedProviderIds : [];
        const own = await findOwnSetting(req, req.params.providerSettingId);
        if (!own) return res.status(404).send({ message: "Provider setting not found" });
        const providerSettingId = own.id;
        // Both steps or neither: a failure half way must not leave the customer with no games chosen.
        await db.sequelize.transaction(async (transaction) => {
            await owner_game_setting.destroy({ where: { providerSettingId }, transaction });
            await owner_game_setting.bulkCreate(
                owner_game_data.map((data) => ({ order: data.order, gameId: data.gameId, providerSettingId })),
                { transaction }
            );
        });

        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.Get_OwnerGameSetting = async (req, res) => {
    try {
        const own = await findOwnSetting(req, req.params.providerSettingId);
        if (!own) return res.status(404).send({ message: "Provider setting not found" });
        const data = await owner_game_setting.findAll({
            include: [
                {
                    model: games,
                    as: "game",
                    attributes: ["id", "game_name", "img_game"],
                },
            ], where: { providerSettingId: own.id },
            order: [["order", "ASC"], ["id", "ASC"]],
        });
        res.status(200).send(data);
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};
