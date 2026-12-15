const { authJwt } = require("../middleware");
module.exports = (app) => {
    const sub = require("../controllers/subscription.controller");
    const router = require("express").Router();
    const admin = authJwt.verifyTokenHeader;

    // Public (home page contact buttons)
    router.get("/contact", sub.getPublicContact);

    // Operator
    router.get("/plans", admin, sub.listPlans);
    router.post("/plans", admin, sub.createPlan);
    router.put("/plans/:id", admin, sub.updatePlan);
    router.delete("/plans/:id", admin, sub.deletePlan);

    router.get("/customers", admin, sub.listCustomers);
    router.get("/customers/:id", admin, sub.getCustomer);
    router.post("/customers/:id/act-as", admin, sub.actAs);
    router.get("/renew/preview", admin, sub.previewRenewal);
    router.post("/renew", admin, sub.renew);
    router.post("/adjust", admin, sub.adjustExpiry);
    router.get("/history", admin, sub.listHistory);

    router.get("/settings", admin, sub.getSettings);
    router.put("/settings", admin, sub.updateSettings);

    // Customer (works while expired: read-only)
    router.get("/me", authJwt.verifyTokenHeaderOwner, sub.myStatus);

    app.use("/api/subscription", router);
};
