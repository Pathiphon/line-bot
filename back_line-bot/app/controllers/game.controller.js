const db = require("../models");
const { saveOrder } = require("../services/reorder");
const games = db.games;


const multer = require("multer");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { shrink, shrinkWebpInPlace, removeStoredImages, GAME_MAX } = require("../services/image");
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
        fileSize: "1048576",
    },
    fileFilter: fileFilter,
}).fields([

    {
        name: "img_game",
        maxCount: 1,
    }

]);
exports.uploadimage = upload_test;


exports.createGame = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    games
        .findOne({ where: { game_name: req.body.game_name } })
        .then(async (user) => {
            if (user) {
                res.status(400).send({
                    status: 400,
                    message: "Failed! Game is already in use!",
                });
                return;
            }
            var data_game = {};
            const countgame = await games.max('order',{ where: { providerId: req.body.providerId } });
            try {


                // const targetWidth = 512; // หรือ 1280, 1600 ตามต้องการ
                // const targetHeight = Math.round(targetWidth / (1 / 1)); // คำนวณความสูงให้เป็น 16:9

                // let sharpInstance = sharp(req.files.img_game[0].path)
                //   .resize(targetWidth, targetHeight, {
                //     fit: 'cover', // ครอปรูปให้พอดีกับขนาดที่กำหนด
                //     position: 'center' // ครอปจากตรงกลาง
                //   });

                let sharpInstance = shrink(sharp(req.files.img_game[0].path), GAME_MAX);

                if (path.extname(req.files.img_game[0].originalname).toLowerCase() === '.webp') {
                    await shrinkWebpInPlace(req.files.img_game[0].path, GAME_MAX);

                } else {
                    sharpInstance = sharpInstance.png({ quality: 80 });
                    await sharpInstance.toFile(
                        path.resolve(
                            req.files.img_game[0].destination,
                            "resized",
                            req.files.img_game[0].filename
                        )
                    );
                    await fs.promises.unlink(req.files.img_game[0].path);
                }
            } catch (err) { }
            //************************************************************ */

            var img_gametxt = null;

            try {
                if (path.extname(req.files.img_game[0].originalname).toLowerCase() === '.webp') {
                    img_gametxt =
                        "app\\images\\game\\" +
                        req.files.img_game[0].filename;
                } else {
                    img_gametxt =
                        "app\\images\\game\\resized\\" +
                        req.files.img_game[0].filename;
                }

            } catch (err) {
                img_gametxt = null;
            }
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
};

exports.updateGame = async (req, res) => {

    try {
        if (req.body.checkimagegame === "true") {
            try {
                let sharpInstance = shrink(sharp(req.files.img_game[0].path), GAME_MAX);

                if (path.extname(req.files.img_game[0].originalname).toLowerCase() === '.webp') {
                    await shrinkWebpInPlace(req.files.img_game[0].path, GAME_MAX);

                } else {
                    sharpInstance = sharpInstance.png({ quality: 80 });
                    await sharpInstance.toFile(
                        path.resolve(
                            req.files.img_game[0].destination,
                            "resized",
                            req.files.img_game[0].filename
                        )
                    );
                    await fs.promises.unlink(req.files.img_game[0].path);
                }
            } catch (err) { }

            var img_gametxt = null;

            try {
                if (path.extname(req.files.img_game[0].originalname).toLowerCase() === '.webp') {
                    img_gametxt =
                        "app\\images\\game\\" +
                        req.files.img_game[0].filename;
                } else {
                    img_gametxt =
                        "app\\images\\game\\resized\\" +
                        req.files.img_game[0].filename;
                }

            } catch (err) {
                img_gametxt = null;
            }
            await games.update({ img_game: img_gametxt }, { where: { id: req.body.id } });

        }
        //************************************************************ */
        const data_game = {
            game_name: req.body.game_name,
            hex_color: req.body.hex_color,
            status: req.body.status,
        };

        await games.update(data_game, { where: { id: req.body.id } });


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

// Removes a game's picture (admin, when a new picture replaces it). The path is read from the
// database, never taken from the request.
exports.deleteImgGame = async (req, res) => {
  const id = req.body?.id;
  if (!id) return res.status(400).send({ message: "id is required" });
  try {
    const row = await games.findByPk(id, { attributes: ["id", "img_game"] });
    if (!row) return res.status(404).send({ message: "Game not found" });
    const old = row.img_game;
    await games.update({ img_game: null }, { where: { id: row.id } });
    await removeStoredImages([old]);
    res.send({ status: true, message: "Image was removed." });
  } catch (err) {
    res.status(500).send({ status: 500, message: "Could not remove the image" });
  }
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
