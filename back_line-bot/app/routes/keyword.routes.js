const { authJwt } = require("../middleware");
module.exports = (app) => {
    const keyword = require("../controllers/keyword.controller");

    var router = require("express").Router();

    router.post('/addKeyword', authJwt.verifyOwnerFeature("keyword"), keyword.upload, keyword.createKeyword);
    router.put('/updateKeyword/:ownerId/:id', authJwt.verifyOwnerFeature("keyword"), keyword.upload, keyword.updateKeyword);
    router.get('/allKeyword/:ownerId', authJwt.verifyOwnerFeature("keyword"), keyword.getAllKeyword)
    router.get('/templates', authJwt.verifyOwnerFeature("keyword"), keyword.getTemplates)
    router.delete('/deleteKeyword/:id', authJwt.verifyOwnerFeature("keyword"), keyword.deleteKeyword)
    router.put('/updateStatusOwnerKeyword/:id', authJwt.verifyOwnerFeature("keyword"), keyword.updateStatusOwnerKeyword)

    router.put('/updateOrderOwnerKeyword', authJwt.verifyOwnerFeature("keyword"), keyword.updateOrderKeyword)

    app.use("/api/keyword", router);
}