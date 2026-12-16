const db = require("../models");
const { saveOrder } = require("../services/reorder");
const game_providers = db.game_providers;
const games = db.games;
const owner_provider_setting = db.owner_provider_setting;
const owner_game_setting = db.owner_game_setting;
const owner_game_time = db.owner_game_time;
const owner_game_schedules = db.owner_game_schedule;
const plans = require('../services/plans');
const planItems = require('../services/planItems');

// Customer routes only: always the signed-in customer (req.id), never an ownerId from the request.

exports.getAllGameTime = async (req, res) => {
    owner_game_time
        .findAll(
            {
                include: [
                    {
                        model: owner_game_schedules,
                        as: "owner_game_schedules",
                        include: [
                            {
                                model: games,
                                as: "game",
                            },
                        ],

                    },
                ],
                where: { providerSettingId: req.params.providerSettingId, ownerId: req.id },
                order: planItems.ORDER,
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
exports.getAllGameTimeByOwner = async (req, res) => {
    owner_game_time
        .findAll(
            {
                include: [
                    {
                        model: owner_game_schedules,
                        as: "owner_game_schedules",
                        include: [
                            {
                                model: games,
                                as: "game",
                                include: [
                                    {
                                        model: game_providers,
                                        as: "game_provider",
                                    },
                                ],
                            },
                        ],

                    },
                ],
                where: { ownerId: req.id },
                order: planItems.ORDER,
            },
        )
        .then(async (data) => {
            // over_plan: past the plan's number of game times, so a Broadcast cannot use it now.
            const usable = await planItems.broadcastGameTimeIds(req.id, req.subscriptionStatus);
            res.send(data.map((g) => ({ ...g.toJSON(), over_plan: !usable.has(g.id) })));
        })
        .catch((err) => {
            res.status(500).send({
                status: 500,
                message: err.message || "Some error occurred while retrieving User.",
            });
        });
};

exports.crateOwnerGameTime = async (req, res) => {
    try {
        const gameTimeData = req.body.gameTimeData || {};
        const ownerId = req.id;
        const schedules = Array.isArray(gameTimeData.owner_game_schedules) ? gameTimeData.owner_game_schedules : [];

        if (gameTimeData.id) {
            // Editing: only the customer's own game time. An edit is not a new item, so no limit check.
            const own = await owner_game_time.findOne({ where: { id: gameTimeData.id, ownerId }, attributes: ["id"] });
            if (!own) return res.status(404).send({ message: "Game time not found" });
            await owner_game_schedules
                .destroy({
                    where: { gameTimeId: own.id },
                })
            await owner_game_time.update({
                start_time: gameTimeData.start_time,
                end_time: gameTimeData.end_time,
                status: gameTimeData.status,
                name: gameTimeData.name,
            }, { where: { id: own.id, ownerId } })

            await owner_game_schedules.bulkCreate(schedules.map((data) => ({
                winrate: data.winrate, spin: data.spin, multiply: data.multiply,
                gameId: data.gameId, gameTimeId: own.id,
                order: data.order
            })))
        } else {
            // Creating: under one of the customer's own provider settings.
            const setting = await owner_provider_setting.findOne({ where: { id: gameTimeData.providerSettingId, ownerId }, attributes: ["id"] });
            if (!setting) return res.status(404).send({ message: "Provider setting not found" });
            const limit = await plans.getLimit(req.subscriptionStatus, 'gameTime');
            const sumCount = await owner_game_time.count({
                where: { providerSettingId: setting.id }
            });
            if (sumCount >= limit) {
                return res.status(405).json({
                    message: `GameTime limit reached (${limit} items for ${req.subscriptionStatus} plan)`,
                });
            }
            const count_owner_game_time = await owner_game_time.max('order', {
                where: {
                    providerSettingId: setting.id
                }
            });
            const owner_game_timeData = await owner_game_time.create({
                start_time: gameTimeData.start_time,
                end_time: gameTimeData.end_time,
                status: gameTimeData.status,
                providerSettingId: setting.id,
                ownerId,
                name: gameTimeData.name,
                order: (count_owner_game_time || 0) + 1
            })

            await owner_game_schedules.bulkCreate(schedules.map((data) => ({
                winrate: data.winrate, spin: data.spin, multiply: data.multiply,
                gameId: data.gameId, gameTimeId: owner_game_timeData.id,
                order: data.order
            })))
        }



        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.UpdateOrderOwnerGameTime = async (req, res) => {
    try {
        const owner_game_timeOrder = req.body;
        await saveOrder(owner_game_time, owner_game_timeOrder, { ownerId: req.id });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};
exports.UpdateStatusOwnerGameTime = async (req, res) => {
    try {
        const own = await owner_game_time.findOne({ where: { id: req.params.gameTimeId, ownerId: req.id }, attributes: ["id"] });
        if (!own) return res.status(404).send({ message: "Game time not found" });
        await owner_game_time.update({ status: req.body.status }, { where: { id: own.id } });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

exports.deleteGameTime = async (req, res) => {
    try {
        // Static destroy (by where): no association hooks run.
        const deleted = await owner_game_time.destroy({ where: { id: req.params.id, ownerId: req.id } });
        if (!deleted) return res.status(404).send({ message: "Game time not found" });
        res.status(200).send({ message: "Game time was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete Game time" });
    }
};

