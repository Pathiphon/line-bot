const db = require("../models");
const { hashPassword, verifyPassword } = require("../services/password");
const plans = require("../services/plans");
const owners = db.owners;
const game_provider = db.game_providers;
const owner_provider_setting = db.owner_provider_setting;

const multer = require("multer");
const { IMAGE_MAX_BYTES, refuseKindly } = require("../services/upload");
const path = require("path");
const fs = require("fs");
const { saveCover, removeStoredImages } = require("../services/image");
const { Op } = require("sequelize");
const jwt = require('jsonwebtoken');
const authConfig = require("../config/auth.config");
const dayjs = require("dayjs");

const fileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        // setting destination of uploading files
        // if uploading resume
        if (file.fieldname === "img_logo") {
            cb(null, "./app/images/logo");
        } else if (file.fieldname === "img_icon") {
            cb(null, "./app/images/icon_website");
        } else if (file.fieldname === "img_firstcard") {
            cb(null, "./app/images/firstcard");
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
        name: "img_logo",
        maxCount: 1,
    },
    {
        name: "img_icon",
        maxCount: 1,
    },
    {
        name: "img_firstcard",
        maxCount: 1,
    },

]);
exports.uploadimage = refuseKindly(upload_test);

// The customer's three pictures: database column, form flag, upload folder and crop size.
const OWNER_IMAGES = [
    { column: "img_logo", flag: "checkimagelogo", folder: "logo", width: 1280, height: 720, noWebp: true },
    { column: "img_icon", flag: "checkimageicon", folder: "icon_website", width: 400, height: 400 },
    { column: "img_firstcard", flag: "checkimagefirstcard", folder: "firstcard", width: 1280, height: 720, noWebp: true },
];

// { column: newPath } for each picture the form marked as changed. A picture that cannot be
// processed is saved as null, as before.
const changedOwnerImages = async (req) => {
    const changed = OWNER_IMAGES.filter((spec) => req.body[spec.flag] === "true");
    const paths = await Promise.all(changed.map((spec) => saveCover(req.files?.[spec.column]?.[0], spec)));
    return Object.fromEntries(changed.map((spec, i) => [spec.column, paths[i]]));
};

function generateID(length) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
}


exports.createOwner = async (req, res) => {

    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    owners
        .findOne({ where: { username: req.body.username } })
        .then(async (user) => {
            if (user) {
                res.status(400).send({
                    status: 400,
                    message: "Failed! provier username is already in use!",
                });
                return;
            }
            var data_owner = {};
            // The three pictures do not depend on each other, so they are processed together.
            const [img_logotxt, img_icontxt, img_firstcardtxt] = await Promise.all(
                OWNER_IMAGES.map((spec) => saveCover(req.files?.[spec.column]?.[0], spec))
            );

            try {
                data_owner = {
                    img_logo: img_logotxt,
                    img_icon: img_icontxt,
                    img_firstcard: img_firstcardtxt,
                    api_key: generateID(10),
                    name: req.body.name,
                    language: req.body.language,
                    username: req.body.username,
                    password: await hashPassword(req.body.password),
                    header_txt: req.body.header_txt,
                    contant_txt: req.body.contant_txt,
                    theme_color: req.body.theme_color,
                    status: req.body.status,
                    url_login: req.body.url_login,
                    url_register: req.body.url_register,
                    buttonLoginId: req.body.buttonLoginId,
                    buttonRegisId: req.body.buttonRegisId,
                    subscription_status: req.body.subscription_status,
                    subscription_expires_at: req.body.subscription_expires_at,
                };
            } catch (err) { }

            return await owners
                .create(data_owner)
                .then(async (data) => {


                    const ownerId = data.id;
                    const providers = await game_provider.findAll({
                        attributes: ["id", "order"],
                    });
                    const insertData = providers.map((p, index) => ({
                        ownerId: ownerId,
                        providerId: p.id,
                        order: p.order, // ถ้าคุณมี field order
                    }));
                    await Promise.all([
                        owner_provider_setting.bulkCreate(insertData),
                        db.subscription_history.create({
                            type: "create",
                            plan_code: String(req.body.subscription_status || "").trim(),
                            adminId: req.userId || null,
                            action: req.body.subscription_status,
                            previous_expires_at: req.body.subscription_expires_at,
                            new_expires_at: req.body.subscription_expires_at,
                            note: req.body.note,
                            ownerId: ownerId
                        }),
                    ]);
                    res.status(200).send({ status: true, id: data.id });
                })
                .catch((err) => {

                    res.status(500).send({
                        status: 500,
                        message:
                            err.message || "Some error occurred while creating the camp.",
                    });
                });
        });
};

exports.updateOwner = async (req, res) => {


    try {
        // owners.findOne({ where: { username: req.body.username } }).then((user) => {
        //     if (user) {
        //         res.status(400).send({
        //             status: 400,
        //             message: "Failed! provier username is already in use!",
        //         });
        //         return;
        //     }
        // })
        const existing = await owners.findOne({
            where: {
                username: req.body.username,
                id: { [db.Sequelize.Op.ne]: req.body.id },
            }
        });

        if (existing) {
            return res.status(400).send({
                status: 400,
                message: "Keyword already exists for this owner.",
            });
        }
        // Changed pictures are processed together and saved with the other fields in one UPDATE.
        const pictures = await changedOwnerImages(req);

        var data_owner = {
            name: req.body.name,
            language: req.body.language,
            username: req.body.username,
            header_txt: req.body.header_txt,
            contant_txt: req.body.contant_txt,
            theme_color: req.body.theme_color,
            status: req.body.status,
            url_login: req.body.url_login,
            url_register: req.body.url_register,
            buttonLoginId: req.body.buttonLoginId,
            buttonRegisId: req.body.buttonRegisId,

        };
        // Passwords are hashed, so the form leaves this empty unless the operator sets a new one.
        if (req.body.password && String(req.body.password).trim() !== "") {
            data_owner.password = await hashPassword(req.body.password);
        }

        await owners.update({ ...data_owner, ...pictures }, { where: { id: req.body.id } });


        res.status(200).send({
            message: "Owner was updated successfully."
        });
    } catch (e) {
        res.status(500).send({
            status: 500,
            message: "Error updating Owner "
        });
    }
}
exports.updateOwnerOnly = async (req, res) => {

    try {
        // Changed pictures are processed together and saved with the other fields in one UPDATE.
        const pictures = await changedOwnerImages(req);

        var data_owner = {
            header_txt: req.body.header_txt,
            contant_txt: req.body.contant_txt,
            theme_color: req.body.theme_color,
            url_login: req.body.url_login,
            url_register: req.body.url_register,
            buttonLoginId: req.body.buttonLoginId,
            buttonRegisId: req.body.buttonRegisId,
            language: req.body.language,
        };

        // The signed-in customer only; an id in the form is ignored.
        await owners.update({ ...data_owner, ...pictures }, { where: { id: req.id } });


        res.status(200).send({
            message: "Owner was updated successfully."
        });
    } catch (e) {
        res.status(500).send({
            status: 500,
            message: "Error updating Owner "
        });
    }
}

exports.updateOwnerAPIKEY = async (req, res) => {
    await owners.update({ api_key: generateID(10), }, { where: { id: req.params.id } }).then(() => {
        res.status(200).send({
            message: "Owner was updated successfully."
        });
    }).catch((err) => {
        res.status(500).send({
            status: 500,
            message: err.message || "Some error occurred while retrieving User.",
        });
    });

}

exports.getAllOwner = async (req, res) => {
    owners
        .findAll(
            {
                attributes: { exclude: ["password"] },
                order: [["createdAt", "DESC"]],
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
exports.getAllOwnerSelect = async (req, res) => {
    owners
        .findAll({
            attributes: ["id", "name", "img_icon"],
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

// Removes one of a customer's pictures (logo, website icon, first card).
// The file path is read from the database, never taken from the request. A customer's own routes
// (req.owner is set) always act on the logged-in customer; the admin routes name one in body.id.
const removeOwnerImage = (column) => async (req, res) => {
    const id = req.owner ? req.id : req.body?.id;
    if (!id) return res.status(400).send({ message: "id is required" });
    try {
        const row = await owners.findByPk(id, { attributes: ["id", column] });
        if (!row) return res.status(404).send({ message: "Owner not found" });
        const old = row[column];
        await owners.update({ [column]: null }, { where: { id: row.id } });
        await removeStoredImages([old]);
        res.send({ status: true, message: "Image was removed." });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not remove the image" });
    }
};
exports.deleteImgLogo = removeOwnerImage("img_logo");
exports.deleteImgIcon = removeOwnerImage("img_icon");
exports.deleteImgFirstcard = removeOwnerImage("img_firstcard");

// Deletes a customer. The database foreign keys delete everything the customer owns (channels,
// broadcasts, keywords, promotions, game times, sets, usage, history); the pictures on disk are
// removed afterwards.
exports.deleteOwner = async (req, res) => {
    try {
        const id = req.params.id;
        const owner = await owners.findByPk(id, { attributes: ["id", "img_logo", "img_icon", "img_firstcard"] });
        if (!owner) return res.status(404).send({ message: "Owner not found" });
        const [promoImages, broadcastImages] = await Promise.all([
            db.promotion.findAll({ attributes: ["img_promotion"], where: { ownerId: owner.id }, raw: true }),
            db.broadcast_items.findAll({
                attributes: ["img_message"],
                where: { img_message: { [Op.ne]: null } },
                include: [{ model: db.broadcast, attributes: [], where: { ownerId: owner.id }, required: true }],
                raw: true,
            }),
        ]);
        await owners.destroy({ where: { id: owner.id } });
        await removeStoredImages([
            owner.img_logo, owner.img_icon, owner.img_firstcard,
            ...promoImages.map((p) => p.img_promotion),
            ...broadcastImages.map((b) => b.img_message),
        ]);
        res.status(200).send({ message: "Owner was deleted successfully!" });
    } catch (err) {
        res.status(500).send({ status: 500, message: "Could not delete Owner" });
    }
};

exports.OwnerLogin = (req, res) => {
    owners
        .findOne({
            where: { username: req.body.username },
        })
        .then(async (user) => {
            if (!user) {
                return res.status(404).send({ message: "Owner Not found." });
            }
            const check = await verifyPassword(req.body.password, user.password);
            if (!check.ok) {
                return res.status(401).send({
                    accessToken: null,
                    message: "Invalid Password Owner!",
                });
            }
            if (check.needsRehash) {
                hashPassword(req.body.password).then((password) => owners.update({ password }, { where: { id: user.id } })).catch(() => {});
            }
            if (Number(user.status) !== 0) {
                return res.status(403).send({ message: "This account is disabled" });
            }
            // Expired customers may sign in; the API keeps them read-only until they renew.
            const expired = plans.isExpired(user.subscription_expires_at);
            var token = jwt.sign({ id: user.id }, authConfig.secret_owner, {
                expiresIn: 604800 // 24 hours
            });
            res.status(200).send({ id: user.id, token: token, api_key: user.api_key, subscription_status: user.subscription_status, expired });
        })
        .catch((err) => {
            res.status(500).send({
                message: err.message || "Some error occurred while retrieving Owner.",
            });
        });
};

// The routes below (from GETOneOwner on) are the customer's own: they always use the signed-in
// customer (req.id, from the token). The :id in their URLs is ignored. getOneOwnerPlan is shared
// with an admin route, which names the customer in the URL.
exports.GETOneOwner = (req, res) => {
    owners
        .findOne({
            attributes: { exclude: ["password"] },
            where: { id: req.id },
        })
        .then((user) => {
            res.status(200).send(user);
        })
        .catch((err) => {
            res.status(500).send({
                message: err.message || "Some error occurred while retrieving Owner.",
            });
        });
};

exports.getOneOwnerLoginData = (req, res) => {
    owners.findOne({ attributes: ["id", "username"], where: { id: req.id } })
        .then(user => {
            res.status(200).send({ user });
        })
        .catch(err => {
            res.status(500).send({
                message:
                    err.message || "Some error occurred while retrieving Admin."
            });
        });

}

// Changes the signed-in customer's password. The current password is checked here, on the server.
// A new api_key signs out every other session.
exports.updateOwnerUsernameAndPassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== "string" || newPassword.length < 8) {
        return res.status(400).send({ message: "The new password needs at least 8 characters", code: "PASSWORD_TOO_SHORT" });
    }
    try {
        const owner = await owners.findByPk(req.id, { attributes: ["id", "password"] });
        if (!owner) return res.status(404).send({ message: "Owner not found" });
        const check = await verifyPassword(currentPassword, owner.password);
        if (!check.ok) {
            return res.status(401).send({ message: "The current password is incorrect", code: "WRONG_PASSWORD" });
        }
        await owners.update(
            { password: await hashPassword(newPassword), api_key: generateID(10) },
            { where: { id: owner.id } }
        );
        res.send({ message: "Password was updated successfully." });
    } catch (err) {
        res.status(500).send({ message: "Error updating the password" });
    }
}
exports.getOneOwnerPlan = async (req, res) => {
    const id = req.owner ? req.id : req.params.id;
    owners.findOne({ attributes: ["id", "name", "subscription_status", "subscription_expires_at"], where: { id: id } })
        .then(users => {
            res.status(200).send({ users });
        })
        .catch(err => {
            res.status(500).send({
                message:
                    err.message || "Some error occurred while retrieving Admin."
            });
        });
}