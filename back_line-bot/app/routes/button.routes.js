const { authJwt } = require("../middleware");
module.exports = (app) => {
    const button = require("../controllers/button.controller");

    var router = require("express").Router();

    router.post('/addButton', authJwt.verifyTokenHeader, button.uploadimage, button.createButton)
    router.get('/AllButton', authJwt.verifyTokenHeader,  button.getAllButton)
    router.get('/AllButtonOwner', authJwt.verifyTokenHeaderOwner,  button.getAllButton)
    router.delete('/deleteButton/:id', authJwt.verifyTokenHeader, button.deleteButton)


    app.use("/api/button", router);
}