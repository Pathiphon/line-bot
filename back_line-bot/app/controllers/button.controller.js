const db = require("../models");
const button = db.button;


const multer = require("multer");
const { IMAGE_MAX_BYTES, refuseKindly } = require("../services/upload");
const path = require("path");
const fs = require("fs");
const { shrinkStillInPlace, removeStoredImages, BUTTON_MAX } = require("../services/image");
const { Op } = require("sequelize");

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        // setting destination of uploading files
        // if uploading resume
        if (file.fieldname === "img_button") {
            cb(null, "./app/images/button");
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
        file.mimetype === "image/webp" ||
        file.mimetype === "image/gif"
    ) {
        // check file type to be pdf, doc, or docx
        cb(null, true);
    } else {
        cb(new Error("Only png, jpg, jpeg, webp, gif files are allowed"), false);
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
        name: "img_button",
        maxCount: 1,
    }

]);
exports.uploadimage = refuseKindly(upload_test);

exports.getAllButton = async (req, res) => {
    button
        .findAll(
    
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

exports.createButton = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }
    if (!req.files || !req.files.img_button || !req.files.img_button[0]) {
        return res.status(400).send({
            status: false,
            message: "กรุณาอัปโหลดรูป img_button",
        });
    }
    const uploadedFile = req.files.img_button[0];
    // Oversized still pictures are shrunk; animated PNG buttons are kept exactly as uploaded.
    await shrinkStillInPlace(uploadedFile.path, BUTTON_MAX);

    const data_button = {
        img_button: "app\\images\\button\\" + uploadedFile.filename,
    };


    return await button
        .create(data_button)
        .then(async (data) => {
            res.status(200).send({ status: true, id: data.id });
        })
        .catch((err) => {
            res.status(500).send({
                status: 500,
                message:
                    err.message || "Some error occurred while creating the Game.",
            });
        });

};

// Deletes a button, then its picture. A button a customer still uses cannot be deleted
// (the owners foreign key refuses it), and then the picture stays.
exports.deleteButton = async (req, res) => {
    try {
        const row = await button.findByPk(req.params.id, { attributes: ["id", "img_button"] });
        if (!row) return res.status(404).send({ message: "Button not found" });
        await button.destroy({ where: { id: row.id } });
        await removeStoredImages([row.img_button]);
        res.status(200).send({ message: "Button was deleted successfully!" });
    } catch (err) {
        if (err.name === "SequelizeForeignKeyConstraintError") {
            return res.status(409).send({ message: "Button is in use", code: "BUTTON_IN_USE" });
        }
        res.status(500).send({ status: 500, message: "Could not delete Button" });
    }
};
