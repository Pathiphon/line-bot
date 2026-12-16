const { authJwt } = require("../middleware");
module.exports = (app) => {
    const game_provider = require("../controllers/game_provider.controller");
    const owner_provider_setting =require("../controllers/owner_provider_setting.controller");
    const game_set = require("../controllers/game_set.controller");

    var router = require("express").Router();

    router.post('/addProvider', authJwt.verifyTokenHeader, game_provider.uploadimage, game_provider.createProvider)
    router.put('/updateProvider', authJwt.verifyTokenHeader, game_provider.uploadimage, game_provider.updateProvider)

    router.get('/allProviderAdmin', authJwt.verifyTokenHeader, game_provider.getAllProvider)
    router.get('/OneProviderAdmin/:id', authJwt.verifyTokenHeader, game_provider.getOneProvider)
    router.put('/updateOrderProvider', authJwt.verifyTokenHeader, game_provider.updateOrderProvider)

    router.post('/deleteimageProvider', authJwt.verifyTokenHeader, game_provider.deleteImgProvider)

    router.delete('/deleteProvider/:id', authJwt.verifyTokenHeader, game_provider.deleteProvider)

    router.get('/allProviderToOwner', authJwt.verifyTokenHeaderOwner, game_provider.getAllProviderToOwner)

    //****************************************//
    router.get('/allProviderOnOwner/:ownerId', authJwt.verifyTokenHeaderOwner, owner_provider_setting.getAllProviderOnOwner)
    router.put('/updateOrderOwnerProvider', authJwt.verifyTokenHeaderOwner, owner_provider_setting.updateOrderOwnerProvider)
    router.put('/updateStatusOwnerProvider/:id', authJwt.verifyTokenHeaderOwner, owner_provider_setting.updateStatusOwnerProvider)
    router.put('/updateStatusManyOwnerProvider', authJwt.verifyTokenHeaderOwner, owner_provider_setting.updateStatusManyOwnerProvider)
    router.put('/updateNumberOwnerProvider', authJwt.verifyTokenHeaderOwner, owner_provider_setting.updateNumberOwnerProvider)

    // What the chat preview draws (pictures, colours, first card); every plan has it.
    router.get('/previewOwner', authJwt.verifyTokenHeaderOwner, game_set.getPreviewOwner)

    router.post('/GetOneProviderOwner/:providerSettingId', authJwt.verifyTokenHeaderOwnerRead, owner_provider_setting.GetOneProviderOwner)
    router.put('/updateNumberProviderByOwner/:providerSettingId', authJwt.verifyTokenHeaderOwner, owner_provider_setting.updateNumberProviderByOwner)
    router.post('/crateOwnerGameSetting/:providerSettingId', authJwt.verifyTokenHeaderOwnerPro, owner_provider_setting.crateOwnerGameSetting)
    router.get('/getOwnerGameSetting/:providerSettingId', authJwt.verifyTokenHeaderOwner, owner_provider_setting.Get_OwnerGameSetting)



    app.use("/api/game_provider", router);
}