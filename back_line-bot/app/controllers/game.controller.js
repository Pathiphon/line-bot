const db = require("../models");
const { saveOrder } = require("../services/reorder");
const { inTurn } = require("../services/inTurn");
const games = db.games;


const multer = require("multer");
const { IMAGE_MAX_BYTES, refuseKindly } = require("../services/upload");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { saveCatalogImage, replacement, removeStoredImages, GAME_MAX } = require("../services/image");
const { Op } = require("sequelize");

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        // setting destination of uploading files
        // if uploading resume
        if (file.fieldname === "img_game") {
            cb(null, "./app/images/game");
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
        name: "img_game",
        maxCount: 1,
    }

]);
exports.uploadimage = refuseKindly(upload_test);


exports.createGame = inTurn("game", async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    return games
        .findOne({ where: { game_name: req.body.game_name } })
        .then(async (user) => {
            if (user) {
                res.status(400).send({
                    status: 400,
                    code: "NAME_TAKEN",
                    message: "Failed! Game is already in use!",
                });
                return;
            }
            var data_game = {};
            const countgame = await games.max('order',{ where: { providerId: req.body.providerId } });
            var img_gametxt = await saveCatalogImage(req.files?.img_game?.[0], { folder: "game", max: GAME_MAX, pngQuality: 80 });
            //************************************************************ */

            try {
                data_game = {
                    img_game: img_gametxt,
                    game_name: req.body.game_name,
                    hex_color: req.body.hex_color,
                    status: req.body.status,
                    order: (countgame || 0) + 1,
                    providerId: req.body.providerId


                };
            } catch (err) { }

            return await games
                .create(data_game)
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
        });
});

exports.updateGame = async (req, res) => {

    try {
        const row = await games.findByPk(req.body.id, { attributes: ["id", "img_game"] });
        if (!row) return res.status(404).send({ status: 404, message: "Game not found" });
        const data_game = {
            game_name: req.body.game_name,
            hex_color: req.body.hex_color,
            status: req.body.status,
        };

        if (req.body.checkimagegame === "true") {
            data_game.img_game = await replacement(
                saveCatalogImage, req.files?.img_game?.[0], { folder: "game", max: GAME_MAX, pngQuality: 80 }
            );
        }
        await games.update(data_game, { where: { id: row.id } });
        // The old picture goes only once the new one is saved.
        if ("img_game" in data_game) await removeStoredImages([row.img_game]);

        res.status(200).send({
            message: "Game was updated successfully."
        });
    } catch (e) {
        res.status(500).send({
            status: 500,
            message: "Error updating Game "
        });
    }
}

exports.getAllGame = async (req, res) => {
    games
        .findAll({ where: { providerId: req.params.id }, order: [["order", "ASC"]], },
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

exports.updateOrderGame = async (req, res) => {
    const game_data = req.body;
    try {
        await saveOrder(games, game_data);
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

// Deletes a game, then its picture.
exports.deleteGame = async (req, res) => {
    try {
        const row = await games.findByPk(req.params.id, { attributes: ["id", "img_game"] });
        if (!row) return res.status(404).send({ message: "game not found" });
        // Static destroy (by where): an instance destroy would run the belongsTo hooks up to the provider.
        await games.destroy({ where: { id: row.id } });
        await removeStoredImages([row.img_game]);
        res.status(200).send({ message: "game was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete game" });
    }
};
