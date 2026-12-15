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

// The number ranges a customer may change on a provider setting.
const NUMBER_FIELDS = ["start_winrate", "end_winrate", "start_spin", "end_spin", "start_multiply", "end_multiply"];
const pickNumbers = (body) => {
    const out = {};
    for (const f of NUMBER_FIELDS) if (body?.[f] !== undefined) out[f] = body[f];
    return out;
};

exports.getAllProviderOnOwner = async (req, res) => {
    owner_provider_setting
        .findAll(
            {
                include: [
                    {
                        model: game_providers,
                        as: "game_provider",
                        attributes: ["id", "img_provider", "provider_name"],
                    },
                ],
                where: { ownerId: req.id },
                order: [["status", "ASC"], ["order", "ASC"]],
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
        const own = await findOwnSetting(req, req.params.id);
        if (!own) return res.status(404).send({ message: "Provider setting not found" });
        await owner_provider_setting.update({ status: req.body.status }, { where: { id: own.id } });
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
        await owner_game_setting
            .destroy({
                where: { providerSettingId: providerSettingId },
            })

        await owner_game_setting.bulkCreate(owner_game_data.map((data) => ({ order: data.order, gameId: data.gameId, providerSettingId: providerSettingId })))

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
            ], where: { providerSettingId: own.id }
        });
        res.status(200).send(data);
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};
