const { authJwt } = require("../middleware");
module.exports = (app) => {
    const subscription_history = require("../controllers/subscription_history.controller");

    var router = require("express").Router();

    router.get('/getAllSubOwner/:id', authJwt.verifyTokenHeader, subscription_history.getAllSubOwner)
    router.get('/getAllSubOwnerByAdmin', authJwt.verifyTokenHeader, subscription_history.getAllSubOwnerByAdmin)
    router.put('/updateOwnerSub', authJwt.verifyTokenHeader, subscription_history.updateOwnerSub)


    app.use("/api/subscription_history", router);
}