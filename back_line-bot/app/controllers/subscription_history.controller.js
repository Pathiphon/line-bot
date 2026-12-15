const db = require("../models");
const subscription_history = db.subscription_history;
const owner = db.owners;

function generateID(length) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
}

exports.getAllSubOwner = async (req, res) => {
    subscription_history
        .findAll({ where: { ownerId: req.params.id }, order: [["createdAt", "DESC"]], },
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
exports.getAllSubOwnerByAdmin = async (req, res) => {
    subscription_history
        .findAll({
            include: [
                {
                    model: db.owners,
                    as: "owner",
                    attributes: ["name"],
                },
            ], order: [["createdAt", "DESC"]],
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
exports.updateOwnerSub = async (req, res) => {
    try {
        // Legacy endpoint; /api/subscription/renew replaces it. It no longer rotates api_key,
        // which used to sign the customer out on every renewal.
        const data_owner = {
            subscription_status: req.body.subscription_status,
            subscription_expires_at: req.body.subscription_expires_at,
        };
        const data_subscription_history = {
            action: req.body.subscription_status,
            new_expires_at: req.body.subscription_expires_at,
            previous_expires_at: req.body.previous_expires_at,
            note: req.body.note,
            ownerId: req.body.ownerId,

        };
        await owner.update(data_owner, { where: { id: req.body.ownerId } });
        await subscription_history.create(data_subscription_history);
        return res.status(200).send({ status: true });
    } catch (err) {
        res.status(500).send({
            status: 500,
            message: err.message || "Some error occurred while retrieving User.",
        });
    }

};