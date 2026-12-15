const { authJwt } = require("../middleware");
module.exports = (app) => {
    const usage = require("../controllers/usage.controller");

    var router = require("express").Router();

    router.get('/getUsageOwner/:id', authJwt.verifyTokenHeaderOwner, usage.getAllUsageOwner)


    app.use("/api/usage", router);
}