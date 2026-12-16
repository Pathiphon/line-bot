const { authJwt } = require("../middleware");
module.exports = (app) => {
    const card = require("../controllers/card_template.controller");

    var router = require("express").Router();

    // Back office only. Customers read the open templates from /api/keyword/templates.
    router.get("/", authJwt.verifyTokenHeader, card.getAll);
    router.post("/", authJwt.verifyTokenHeader, card.upload, card.create);
    router.put("/order", authJwt.verifyTokenHeader, card.updateOrder);
    router.put("/:id/status", authJwt.verifyTokenHeader, card.updateStatus);
    router.put("/:id", authJwt.verifyTokenHeader, card.upload, card.update);
    router.delete("/:id", authJwt.verifyTokenHeader, card.remove);

    app.use("/api/cardTemplate", router);
};
