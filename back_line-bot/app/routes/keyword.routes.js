const { authJwt } = require("../middleware");
module.exports = (app) => {
    const keyword = require("../controllers/keyword.controller");

    var router = require("express").Router();

    router.post('/addKeyword', authJwt.verifyOwnerFeature("keyword"), keyword.createKeyword);
    router.put('/updateKeyword/:ownerId/:id', authJwt.verifyOwnerFeature("keyword"), keyword.updateKeyword);
    router.get('/allKeyword/:ownerId', authJwt.verifyOwnerFeature("keyword"), keyword.getAllKeyword)
    router.delete('/deleteKeyword/:id', authJwt.verifyOwnerFeature("keyword"), keyword.deleteKeyword)
    router.put('/updateStatusOwnerKeyword/:id', authJwt.verifyOwnerFeature("keyword"), keyword.updateStatusOwnerKeyword)

    router.put('/updateOrderOwnerKeyword', authJwt.verifyOwnerFeature("keyword"), keyword.updateOrderKeyword)

    app.use("/api/keyword", router);
}