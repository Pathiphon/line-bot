const { authJwt } = require("../middleware");
module.exports = (app) => {
    const promotion = require("../controllers/promotion.controller");

    var router = require("express").Router();

    // router.post('/addKeyword/:ownerId', authJwt.verifyTokenHeaderOwner, keyword.createKeyword);
    router.get('/getallpromotionOwner/:ownerId', authJwt.verifyOwnerFeature("promotion"), promotion.getAllPromotionOnOwner);
    router.get('/getallpromotionOwnerOpen/:ownerId', authJwt.verifyOwnerFeature("promotion"), promotion.getAllPromotionOnOwnerOpen);
    router.post('/addPromotion', authJwt.verifyOwnerFeature("promotion"), promotion.uploadimage, promotion.createPromotion);
    router.put('/updatePromotion', authJwt.verifyOwnerFeature("promotion"), promotion.uploadimage, promotion.updatePromotion);
    router.delete('/deletePromotion/:id', authJwt.verifyOwnerFeature("promotion"), promotion.deletePromotion);
    router.put('/updateStatusOwnerPromotion/:id', authJwt.verifyOwnerFeature("promotion"), promotion.updateStatusOwnerPromotion)
    router.put('/updateOrderOwnerPromotion', authJwt.verifyOwnerFeature("promotion"), promotion.updateOrderPromotion)


    router.post('/deleteimagePromotion', authJwt.verifyOwnerFeature("promotion"), promotion.deleteImgPromotion)

    app.use("/api/promotion", router);
}