const db = require("../models");
const usage = db.usage;

exports.getAllUsageOwner = async (req, res) => {
    usage
        .findAll({ where: { ownerId: req.id }, order: [["date", "DESC"]], limit: 10, }, // signed-in customer only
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
