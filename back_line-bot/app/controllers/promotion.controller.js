const db = require("../models");
const { saveOrder } = require("../services/reorder");
const promotions = db.promotion;
const plans = require('../services/plans');
const multer = require("multer");
const { IMAGE_MAX_BYTES, refuseKindly } = require("../services/upload");
const path = require("path");
const fs = require("fs");
const { saveCover, removeStoredImages } = require("../services/image");
const { LIMITS } = require("../services/lineLimits");
const planItems = require("../services/planItems");
const { Op } = require("sequelize");

// Customer routes only: always the signed-in customer (req.id), never an ownerId from the request.

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        // setting destination of uploading files
        // if uploading resume
        if (file.fieldname === "img_promotion") {
            cb(null, "./app/images/promotion");
        }
    },
    filename: (req, file, cb) => {
        // naming file
        cb(null, Date.now() + path.extname(file.originalname));
    },
});
const fileFilter = (req, file, cb) => {
    // if uploading resume
    if (
        file.mimetype === "image/png" ||
        file.mimetype === "image/jpg" ||
        file.mimetype === "image/jpeg" ||
        file.mimetype === "image/webp"
    ) {
        // check file type to be pdf, doc, or docx
        cb(null, true);
    } else {
        cb(null, false); // else fails
    }
};

var upload_test = multer({
    storage: fileStorage,
    limits: {
        fileSize: IMAGE_MAX_BYTES,
    },
    fileFilter: fileFilter,
}).fields([

    {
        name: "img_promotion",
        maxCount: 1,
    }

]);
exports.uploadimage = refuseKindly(upload_test);

const PROMOTION_IMAGE = { folder: "promotion", width: 500, height: 500, noWebp: true };

// The reply text rides on the card's button as a LINE message action: 1 to 300 characters.
// One card over the limit makes LINE refuse the whole promotion carousel.
const REPLY_MAX = LIMITS.actionText;
const replyTextProblem = (text) => {
    const t = String(text ?? "");
    if (!t.trim()) return "ใส่ข้อความตอบกลับ";
    const n = [...t].length;
    if (n > REPLY_MAX) return `ข้อความตอบกลับยาว ${n} ตัวอักษร LINE รับได้ไม่เกิน ${REPLY_MAX}`;
    return null;
};

exports.getAllPromotionOnOwner = async (req, res) => {
    promotions
        .findAll(
            {
                where: { ownerId: req.id },
                // The order decides which ones go out when the plan covers fewer: show it as it is.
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
exports.getAllPromotionOnOwnerOpen = async (req, res) => {
    planItems
        .openPromotions(req.id, req.subscriptionStatus)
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


exports.createPromotion = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }
    try {
        const textProblem = replyTextProblem(req.body.content_txt);
        if (textProblem) return res.status(400).send({ status: 400, code: "REPLY_TEXT", message: textProblem });

        const [limit, sumCount, countPromotion] = await Promise.all([
            plans.getLimit(req.subscriptionStatus, 'promotion'),
            promotions.count({ where: { ownerId: req.id } }),
            promotions.max('order', { where: { ownerId: req.id } }),
        ]);
        if (sumCount >= limit) {
            return res.status(405).json({
                message: `Promotion limit reached (${limit} items for ${req.subscriptionStatus} plan)`,
            });
        }

        const img_promotiontxt = await saveCover(req.files?.img_promotion?.[0], PROMOTION_IMAGE);

        var data_promotion = {
            img_promotion: img_promotiontxt,
            content_txt: req.body.content_txt,
            status: req.body.status,
            ownerId: req.id,
            order: (countPromotion || 0) + 1,

        };
        await promotions.create(data_promotion)
        res.status(200).send({ status: true });
    } catch (err) {
        res.status(500).send({
            status: 500,
            message:
                err.message || "Some error occurred while creating the camp.",
        });
    }


};
exports.updatePromotion = async (req, res) => {


    try {
        // Only the customer's own promotion; checked before a new picture is saved.
        const own = await promotions.findOne({ where: { id: req.body.id, ownerId: req.id }, attributes: ["id"] });
        if (!own) return res.status(404).send({ message: "Promotion not found" });
        const textProblem = replyTextProblem(req.body.content_txt);
        if (textProblem) return res.status(400).send({ status: 400, code: "REPLY_TEXT", message: textProblem });
        // A new picture is saved together with the text in one UPDATE.
        const picture = req.body.checkimagepromotion === "true"
            ? { img_promotion: await saveCover(req.files?.img_promotion?.[0], PROMOTION_IMAGE) }
            : {};

        var data_promotion = {
            content_txt: req.body.content_txt,
            status: req.body.status,
        };
        await promotions.update({ ...data_promotion, ...picture }, { where: { id: own.id } });
        res.status(200).send({ status: true });
    } catch (err) {
        res.status(500).send({
            status: 500,
            message:
                err.message || "Some error occurred while creating the camp.",
        });
    }


};

// Removes a promotion's picture. Only the logged-in customer's own promotion; the path comes from
// the database, never from the request.
exports.deleteImgPromotion = async (req, res) => {
    const id = req.body?.id;
    if (!id) return res.status(400).send({ message: "id is required" });
    try {
        const row = await promotions.findOne({ attributes: ["id", "img_promotion"], where: { id, ownerId: req.id } });
        if (!row) return res.status(404).send({ message: "Promotion not found" });
        const old = row.img_promotion;
        await promotions.update({ img_promotion: null }, { where: { id: row.id } });
        await removeStoredImages([old]);
        res.send({ status: true, message: "Image was removed." });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not remove the image" });
    }
};

// Deletes one of the logged-in customer's promotions, then its picture.
exports.deletePromotion = async (req, res) => {
    try {
        const row = await promotions.findOne({ attributes: ["id", "img_promotion"], where: { id: req.params.id, ownerId: req.id } });
        if (!row) return res.status(404).send({ message: "Promotion not found" });
        // Static destroy (by where), so no association hooks run.
        await promotions.destroy({ where: { id: row.id } });
        await removeStoredImages([row.img_promotion]);
        res.status(200).send({ message: "Promotion was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete Promotion" });
    }
};

exports.updateStatusOwnerPromotion = async (req, res) => {
    try {
        const own = await promotions.findOne({ where: { id: req.params.id, ownerId: req.id }, attributes: ["id"] });
        if (!own) return res.status(404).send({ message: "Promotion not found" });
        await promotions.update({ status: req.body.status }, { where: { id: own.id } });

        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving promotions",
        });
    }

};

exports.updateOrderPromotion = async (req, res) => {
    const promotion_data = req.body;
    try {
        await saveOrder(promotions, promotion_data, { ownerId: req.id });
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};
