const { authJwt } = require("../middleware");
module.exports = (app) => {
    const line = require("../controllers/line.controller");

    var router = require("express").Router();

    router.post('/webhook/:webhookKey', line.webhookLine);
    
    router.post('/addOwnerLine', authJwt.verifyTokenHeader, line.createOwnerLine)
    router.put('/updateOwnerLine', authJwt.verifyTokenHeader, line.updateOwnerLine)
    router.get('/AllOwnerLine', authJwt.verifyTokenHeader, line.getAllOwnerLine)
    router.delete('/deleteOwnerLine/:id', authJwt.verifyTokenHeader, line.deleteOwnerLine)


    app.use("/api/line", router);
}