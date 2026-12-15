const { authJwt } = require("../middleware");
module.exports = (app) => {
    const owner = require("../controllers/owner.controller");

    var router = require("express").Router();

    router.post('/addOwner', authJwt.verifyTokenHeader, owner.uploadimage, owner.createOwner)
    router.put('/updateOwner', authJwt.verifyTokenHeader, owner.uploadimage, owner.updateOwner)
    router.put('/updateOwnerAPIKEY/:id', authJwt.verifyTokenHeader, owner.updateOwnerAPIKEY)

    router.get('/allOwnerAdmin', authJwt.verifyTokenHeader, owner.getAllOwner)
    router.get('/allOwnerAdminSelect', authJwt.verifyTokenHeader, owner.getAllOwnerSelect)

    router.get('/getOneOwnerPlan/:id', authJwt.verifyTokenHeader, owner.getOneOwnerPlan)
    router.get('/getOneOwnerPlanByOwner/:id', authJwt.verifyTokenHeaderOwner, owner.getOneOwnerPlan)

    // router.get('/OneOwnerAdmin/:id', authJwt.verifyTokenHeader, game_provider.getOneProvider)
    // router.put('/updateOrderProvider', authJwt.verifyTokenHeader, game_provider.updateOrderProvider)

    router.post('/deleteimageLogo', authJwt.verifyTokenHeader, owner.deleteImgLogo)
    router.post('/deleteimageIcon', authJwt.verifyTokenHeader, owner.deleteImgIcon)
    router.post('/deleteimageFirstcard', authJwt.verifyTokenHeader, owner.deleteImgFirstcard)

    router.delete('/deleteOwner/:id', authJwt.verifyTokenHeader, owner.deleteOwner)

    router.post('/OwnerLogin', owner.OwnerLogin)
    router.get('/getoneowner/:id', authJwt.verifyTokenHeaderOwner, owner.GETOneOwner)
    router.get('/getOneOwnerLoginData/:id', authJwt.verifyTokenHeaderOwner, owner.getOneOwnerLoginData)
    router.put('/updateOwnerUsernameAndPassword/:id', authJwt.verifyTokenHeaderOwner, owner.updateOwnerUsernameAndPassword)

    //**********************OWNER */
    router.post('/deleteimageLogoOwner', authJwt.verifyTokenHeaderOwner, owner.deleteImgLogo)
    router.post('/deleteimageIconOwner', authJwt.verifyTokenHeaderOwner, owner.deleteImgIcon)
    router.post('/deleteimageFirstcardOwner', authJwt.verifyTokenHeaderOwner, owner.deleteImgFirstcard)
    router.put('/updateOwnerOnly', authJwt.verifyTokenHeaderOwner, owner.uploadimage, owner.updateOwnerOnly)

    app.use("/api/owner", router);
}