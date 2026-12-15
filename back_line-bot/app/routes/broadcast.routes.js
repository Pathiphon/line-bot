const { authJwt } = require("../middleware");
module.exports = (app) => {
    const broadcast = require("../controllers/broadcast.controller");
    const gameSet = require("../controllers/game_set.controller");

    var router = require("express").Router();

    router.get('/getAllBraodcastCountOwner/:ownerId', authJwt.verifyOwnerFeature("broadcast"), broadcast.getAllBraodcastCountOwner)
    router.post('/addBroadcastOwner/:ownerId', authJwt.verifyOwnerFeature("broadcast"), broadcast.uploadimage, broadcast.createBroadcastOwner)

    router.get('/getWebhookKeyAllinOneOwner/:ownerId', authJwt.verifyOwnerFeature("broadcast"), broadcast.getWebhookKeyAllinOneOwner)
    router.delete('/deleteBroadcast/:id', authJwt.verifyOwnerFeature("broadcast"), broadcast.deleteBroadcast);

    // List page (always the signed-in customer's own broadcasts)
    router.get('/summary', authJwt.verifyOwnerFeature("broadcast"), broadcast.getSummary);
    router.get('/history/:status', authJwt.verifyOwnerFeature("broadcast"), broadcast.getHistory);
    router.get('/daily', authJwt.verifyOwnerFeature("broadcast"), broadcast.getDaily);
    router.put('/daily/:id/pause', authJwt.verifyOwnerFeature("broadcast"), broadcast.setDailyPaused);
    router.put('/daily/:id', authJwt.verifyOwnerFeature("broadcast"), broadcast.updateDailySchedule);
    router.get('/edit/:id', authJwt.verifyOwnerFeature("broadcast"), broadcast.getBroadcastForEdit);
    router.put('/edit/:id', authJwt.verifyOwnerFeature("broadcast"), broadcast.uploadimage, broadcast.updateBroadcastOwner);


    // Customer game sets from any providers ("ชุดของฉัน")
    router.get("/gameCatalog", authJwt.verifyOwnerFeature("broadcast"), gameSet.getCatalog);
    router.get("/gameSets", authJwt.verifyOwnerFeature("broadcast"), gameSet.listSets);
    router.post("/gameSets", authJwt.verifyOwnerFeature("broadcast"), gameSet.createSet);
    router.put("/gameSets/:id", authJwt.verifyOwnerFeature("broadcast"), gameSet.updateSet);
    router.delete("/gameSets/:id", authJwt.verifyOwnerFeature("broadcast"), gameSet.deleteSet);
    router.get("/gameSets/:id/sample", authJwt.verifyOwnerFeature("broadcast"), gameSet.sampleSet);
    router.get("/previewOwner", authJwt.verifyOwnerFeature("broadcast"), gameSet.getPreviewOwner);

    app.use("/api/broadcast", router);
}