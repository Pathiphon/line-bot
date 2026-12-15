const { authJwt } = require("../middleware");
module.exports = (app) => {
    const owner_game_time =require("../controllers/owner_game_time.controller");

    var router = require("express").Router();

    router.get('/getAllGameTime/:providerSettingId', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.getAllGameTime)
    router.get('/getAllGameTimeByOwner/:ownerId', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.getAllGameTimeByOwner)
    router.post('/crateOwnerGameTime', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.crateOwnerGameTime)
    router.put('/UpdateOrderOwnerGameTime', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.UpdateOrderOwnerGameTime)
    router.put('/UpdateStatusOwnerGameTime/:gameTimeId', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.UpdateStatusOwnerGameTime)

    router.delete('/deleteGameTime/:id', authJwt.verifyOwnerFeature("gameTime"), owner_game_time.deleteGameTime)


    app.use("/api/owner_game_time", router);
}