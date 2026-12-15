const { authJwt } = require("../middleware");
module.exports = (app) => {
    const game = require("../controllers/game.controller");

    var router = require("express").Router();

    router.post('/addGame', authJwt.verifyTokenHeader, game.uploadimage, game.createGame)
    router.put('/updateGame', authJwt.verifyTokenHeader, game.uploadimage, game.updateGame)

    router.get('/allGameAdmin/:id', authJwt.verifyTokenHeader, game.getAllGame)
    router.put('/updateOrderGame', authJwt.verifyTokenHeader, game.updateOrderGame)

    router.post('/deleteimagegame', authJwt.verifyTokenHeader, game.deleteImgGame)

    router.delete('/deleteGame/:id', authJwt.verifyTokenHeader, game.deleteGame)

    //********************************************* */
    router.get('/allGameOwner/:id', authJwt.verifyTokenHeaderOwner, game.getAllGame)

    app.use("/api/game", router);
}