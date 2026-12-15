const db = require("../models");
const { saveOrder } = require("../services/reorder");
const keywords = db.keyword;
const plans = require('../services/plans');

// Customer routes only. Every query uses the signed-in customer (req.id, from the token), never an
// ownerId from the URL or the body: those are ignored.

exports.createKeyword = async (req, res) => {

    if (req.body == null) {
        return res.status(400).send({
            message: "Content can not be empty!",
        });
    }
    const ownerId = req.id;
    const limit = await plans.getLimit(req.subscriptionStatus, 'keyword');
    const sumCount = await keywords.count({
        where: { ownerId }
    });
    if (sumCount >= limit) {
        return res.status(405).json({
            message: `Keyword limit reached (${limit} items for ${req.subscriptionStatus} plan)`,
        });
    }

    try {

        const existing = await keywords.findOne({
            where: {
                keyword: req.body.keyword,
                ownerId,
            }
        });

        if (existing) {
            return res.status(409).send({
                status: 409,
                message: "Keyword already exists for this owner.",
            });
        }
        const countKeyword = await keywords.max('order', { where: { ownerId } });

        const data_keyword = {
            keyword: req.body.keyword,
            content: req.body.content,
            order: (countKeyword || 0) + 1,
            status: req.body.status,
            ownerId,
        };

        await keywords.create(data_keyword);
        return res.status(200).send({ status: true });

    } catch (err) {
        if (err.name === "SequelizeUniqueConstraintError") {
            return res.status(409).send({ status: 409, message: "Keyword already exists for this owner." });
        }
        return res.status(500).send({
            status: 500,
            message: err.message || "Some error occurred while creating the Keyword.",
        });
    }

};

exports.updateKeyword = async (req, res) => {

    if (req.body == null) {
        return res.status(400).send({
            message: "Content can not be empty!",
        });
    }

    try {
        const keywordId = req.params.id;
        const ownerId = req.id;

        // ตรวจสอบ keyword ซ้ำของ ownerId นี้ (ยกเว้นตัวเอง)
        const existing = await keywords.findOne({
            where: {
                keyword: req.body.keyword,
                ownerId: ownerId,
                id: { [db.Sequelize.Op.ne]: keywordId },
            }
        });

        if (existing) {
            return res.status(409).send({
                status: 409,
                message: "Keyword already exists for this owner.",
            });
        }

        const data_keyword = {
            keyword: req.body.keyword,
            content: req.body.content,
            status: req.body.status,
        };

        const updated = await keywords.update(data_keyword, {
            where: {
                id: keywordId,
                ownerId: ownerId,
            }
        });

        if (updated[0] === 0) {
            return res.status(404).send({
                status: false,
                message: "Keyword not found.",
            });
        }

        return res.status(200).send({ status: true });

    } catch (err) {
        if (err.name === "SequelizeUniqueConstraintError") {
            return res.status(409).send({ status: 409, message: "Keyword already exists for this owner." });
        }
        return res.status(500).send({
            status: 500,
            message: err.message || "Some error occurred while updating the Keyword.",
        });
    }

};

exports.getAllKeyword = async (req, res) => {
    keywords
        .findAll({ where: { ownerId: req.id }, order: [["order", "ASC"]], },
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

exports.deleteKeyword = async (req, res) => {
    try {
        const deleted = await keywords.destroy({ where: { id: req.params.id, ownerId: req.id } });
        if (!deleted) return res.status(404).send({ message: "Keyword not found." });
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
            { status: req.body.status },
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
