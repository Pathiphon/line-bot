const db = require("../models");
const { saveOrder } = require("../services/reorder");
const game_providers = db.game_providers;
const games = db.games;
const owner = db.owners;
const owner_provider_setting = db.owner_provider_setting

const multer = require("multer");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { shrink, shrinkWebpInPlace, removeStoredImages, PROVIDER_MAX } = require("../services/image");
const { Op } = require("sequelize");

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        // setting destination of uploading files
        // if uploading resume
        if (file.fieldname === "img_provider") {
            cb(null, "./app/images/provider");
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
        name: "img_provider",
        maxCount: 1,
    },

]);
exports.uploadimage = upload_test;

exports.createProvider = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    game_providers
        .findOne({ where: { provider_name: req.body.provider_name } })
        .then(async (user) => {
            if (user) {
                res.status(400).send({
                    status: 400,
                    message: "Failed! provier Name is already in use!",
                });
                return;
            }
            var data_provider = {};
            // const countprovider = await game_providers.count();
            const countprovider = await game_providers.max('order');
            try {


                let sharpInstance = shrink(sharp(req.files.img_provider[0].path), PROVIDER_MAX);

                if (path.extname(req.files.img_provider[0].originalname).toLowerCase() === '.webp') {
                    await shrinkWebpInPlace(req.files.img_provider[0].path, PROVIDER_MAX);

                } else {
                    sharpInstance = sharpInstance.png({ quality: 30 });
                    await sharpInstance.toFile(
                        path.resolve(
                            req.files.img_provider[0].destination,
                            "resized",
                            req.files.img_provider[0].filename
                        )
                    );
                    await fs.promises.unlink(req.files.img_provider[0].path);
                }
            } catch (err) { }
            //************************************************************ */

            var img_providertxt = null;

            try {
                if (path.extname(req.files.img_provider[0].originalname).toLowerCase() === '.webp') {
                    img_providertxt =
                        "app\\images\\provider\\" +
                        req.files.img_provider[0].filename;
                } else {
                    img_providertxt =
                        "app\\images\\provider\\resized\\" +
                        req.files.img_provider[0].filename;
                }

            } catch (err) {
                img_providertxt = null;
            }
            //************************************************************ */


            try {
                data_provider = {
                    img_provider: img_providertxt,
                    provider_name: req.body.provider_name,
                    status: 0,
                    // order: countprovider + 1,
                    order: (countprovider || 0) + 1,
                };
            } catch (err) { }

            return await game_providers
                .create(data_provider)
                .then(async (data) => {
                    const allOwners = await owner.findAll({ attributes: ["id"] });

                    if (allOwners && allOwners.length > 0) {

                        // Each customer gets the new provider at the end of their own list.
                        const lastOrders = await owner_provider_setting.findAll({
                            attributes: ["ownerId", [db.Sequelize.fn("MAX", db.Sequelize.col("order")), "maxOrder"]],
                            group: ["ownerId"],
                            raw: true,
                        });
                        const lastOrder = new Map(lastOrders.map((r) => [r.ownerId, Number(r.maxOrder) || 0]));
                        const ownerProviderSettings = allOwners.map((owner) => ({
                            ownerId: owner.id,
                            providerId: data.id,
                            order: (lastOrder.get(owner.id) || 0) + 1,
                        }));
                        await owner_provider_setting.bulkCreate(ownerProviderSettings);
                    }
                    res.status(200).send({ status: true, id: data.id });
                })
                .catch((err) => {
                    console.log(err);
                    res.status(500).send({
                        status: 500,
                        message:
                            err.message || "Some error occurred while creating the camp.",
                    });
                });
        });
};

exports.updateProvider = async (req, res) => {

    try {
        if (req.body.checkimageProvider === "true") {
            try {
                let sharpInstance = shrink(sharp(req.files.img_provider[0].path), PROVIDER_MAX);

                if (path.extname(req.files.img_provider[0].originalname).toLowerCase() === '.webp') {
                    await shrinkWebpInPlace(req.files.img_provider[0].path, PROVIDER_MAX);

                } else {
                    sharpInstance = sharpInstance.png({ quality: 30 });
                    await sharpInstance.toFile(
                        path.resolve(
                            req.files.img_provider[0].destination,
                            "resized",
                            req.files.img_provider[0].filename
                        )
                    );
                    await fs.promises.unlink(req.files.img_provider[0].path);
                }
            } catch (err) { }

            var img_providertxt = null;

            try {
                if (path.extname(req.files.img_provider[0].originalname).toLowerCase() === '.webp') {
                    img_providertxt =
                        "app\\images\\provider\\" +
                        req.files.img_provider[0].filename;
                } else {
                    img_providertxt =
                        "app\\images\\provider\\resized\\" +
                        req.files.img_provider[0].filename;
                }

            } catch (err) {
                img_providertxt = null;
            }
            await game_providers.update({ img_provider: img_providertxt }, { where: { id: req.body.id } });

        }
        //************************************************************ */
        const data_provider = {
            provider_name: req.body.provider_name,
            // status: req.body.status,

        };

        await game_providers.update(data_provider, { where: { id: req.body.id } });


        res.status(200).send({
            message: "Provider was updated successfully."
        });
    } catch (e) {
        res.status(500).send({
            status: 500,
            message: "Error updating Provider "
        });
    }
}

// Admin provider list. games_count is counted by the database instead of loading every game.
exports.getAllProvider = async (req, res) => {
    game_providers
        .findAll(
            {
                attributes: {
                    include: [[db.sequelize.literal("(SELECT COUNT(*) FROM games WHERE games.providerId = game_providers.id)"), "games_count"]],
                },
                order: [["order", "ASC"]],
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
exports.getOneProvider = async (req, res) => {
    game_providers
        .findOne(
            {
                where: { id: req.params.id },
            }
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

// Removes a provider's picture (admin, when a new picture replaces it). The path is read from the
// database, never taken from the request.
exports.deleteImgProvider = async (req, res) => {
    const id = req.body?.id;
    if (!id) return res.status(400).send({ message: "id is required" });
    try {
        const row = await game_providers.findByPk(id, { attributes: ["id", "img_provider"] });
        if (!row) return res.status(404).send({ message: "Provider not found" });
        const old = row.img_provider;
        await game_providers.update({ img_provider: null }, { where: { id: row.id } });
        await removeStoredImages([old]);
        res.send({ status: true, message: "Image was removed." });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not remove the image" });
    }
};

exports.updateOrderProvider = async (req, res) => {
    const game_data = req.body;
    try {
        await saveOrder(game_providers, game_data);
        res.status(200).send({ status: true });
    } catch (error) {
        res.status(500).send({
            status: 500,
            message: error.message || "Some error occurred while retrieving game_data",
        });
    }

};

// Deletes a provider (its games go with it, by the games foreign key), then the provider's picture
// and the pictures of those games.
exports.deleteProvider = async (req, res) => {
    try {
        const row = await game_providers.findByPk(req.params.id, { attributes: ["id", "img_provider"] });
        if (!row) return res.status(404).send({ message: "Provider not found" });
        const gameImages = (await games.findAll({ attributes: ["img_game"], where: { providerId: row.id }, raw: true }))
            .map((g) => g.img_game);
        await game_providers.destroy({ where: { id: row.id } });
        await removeStoredImages([row.img_provider, ...gameImages]);
        res.status(200).send({ message: "Provider was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete Provider" });
    }
};

exports.getAllProviderToOwner = async (req, res) => {
    game_providers
        .findAll(
            {
                order: [["order", "ASC"]],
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

