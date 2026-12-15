const jwt = require("jsonwebtoken");
const config = require("../config/auth.config.js");
const db = require("../models");
const plans = require("../services/plans");
const User = db.user;
const Owner = db.owners;

const deny = (res, status, message, extra = {}) => res.status(status).send({ message, ...extra });

const verifyJwt = (token, secret) =>
  new Promise((resolve) => {
    jwt.verify(token, secret, (err, decoded) => resolve(err ? null : decoded));
  });

// Legacy body-token check kept for user.routes.
const verifyToken = async (req, res, next) => {
  const token = req.body && req.body.xaccesstoken;
  if (!token) return deny(res, 403, "No token provided!");
  const decoded = await verifyJwt(token, config.secret);
  if (!decoded) return deny(res, 403, "Unauthorized!");
  req.userId = decoded.id;
  next();
};

// Operator (admin) requests.
const verifyTokenHeader = async (req, res, next) => {
  const token = req.headers["xaccesstoken"];
  if (!token) return deny(res, 403, "No token provided!");
  const decoded = await verifyJwt(token, config.secret);
  if (!decoded) return deny(res, 403, "Unauthorized!");
  req.userId = decoded.id;
  next();
};

// Resolves the signed-in customer from the three owner headers, or answers the request itself.
const authenticateOwner = async (req, res) => {
  const token = req.headers["xaccesstokenowner"];
  const apiKey = req.headers["xaccesstokenownerapi"];
  const ownerId = req.headers["xaccesstokenownerid"];
  if (!token || !apiKey || !ownerId) {
    deny(res, 403, "No token provided!");
    return null;
  }
  const decoded = await verifyJwt(token, config.secret_owner);
  if (!decoded || String(decoded.id) !== String(ownerId)) {
    deny(res, 403, "Unauthorized!");
    return null;
  }
  const owner = await Owner.findOne({
    attributes: ["id", "name", "img_icon", "subscription_status", "subscription_expires_at"],
    where: { id: ownerId, api_key: apiKey, status: 0 },
  });
  if (!owner) {
    deny(res, 403, "Invalid API key");
    return null;
  }
  req.id = decoded.id;
  req.owner = owner;
  req.subscriptionStatus = String(owner.subscription_status || "").trim();
  req.subscriptionExpired = plans.isExpired(owner.subscription_expires_at);
  return owner;
};

// An expired customer can still read everything (to see how to renew) but cannot change anything.
const blockWritesWhenExpired = (req, res) => {
  if (req.subscriptionExpired && req.method !== "GET") {
    deny(res, 406, "The account has expired", { code: "SUBSCRIPTION_EXPIRED" });
    return true;
  }
  return false;
};

const verifyTokenHeaderOwner = async (req, res, next) => {
  try {
    if (!(await authenticateOwner(req, res))) return;
    if (blockWritesWhenExpired(req, res)) return;
    next();
  } catch (error) {
    deny(res, 403, "Invalid API key");
  }
};

// Customer read endpoints that happen to use POST: allowed while expired, like a GET.
const verifyTokenHeaderOwnerRead = async (req, res, next) => {
  try {
    if (!(await authenticateOwner(req, res))) return;
    next();
  } catch (error) {
    deny(res, 403, "Invalid API key");
  }
};

// Customer routes for a plan feature (promotion, gameTime, keyword, broadcast).
// The plan's limit for that feature must be above zero.
const verifyOwnerFeature = (feature) => async (req, res, next) => {
  try {
    if (!(await authenticateOwner(req, res))) return;
    if (!(await plans.planAllows(req.subscriptionStatus, feature))) {
      return deny(res, 403, "Your plan does not include this feature", { code: "PLAN_FEATURE_OFF", feature });
    }
    if (blockWritesWhenExpired(req, res)) return;
    next();
  } catch (error) {
    deny(res, 403, "Invalid API key");
  }
};

// Kept for routes not yet moved to a specific feature: any plan with at least one feature.
const verifyTokenHeaderOwnerPro = async (req, res, next) => {
  try {
    if (!(await authenticateOwner(req, res))) return;
    const allowed = await Promise.all(Object.keys(plans.LIMIT_COLUMNS).map((f) => plans.planAllows(req.subscriptionStatus, f)));
    if (!allowed.some(Boolean)) {
      return deny(res, 403, "Your plan does not include this feature", { code: "PLAN_FEATURE_OFF" });
    }
    if (blockWritesWhenExpired(req, res)) return;
    next();
  } catch (error) {
    deny(res, 403, "Invalid API key");
  }
};

const hasRole = (names, message) => async (req, res, next) => {
  try {
    const user = await User.findByPk(req.userId);
    const roles = user ? await user.getRoles() : [];
    if (roles.some((r) => names.includes(r.name))) return next();
    deny(res, 403, message);
  } catch (error) {
    deny(res, 403, message);
  }
};

const authJwt = {
  verifyToken,
  isAdmin: hasRole(["admin"], "Require Admin Role!"),
  isModerator: hasRole(["mod"], "Require Moderator Role!"),
  isModeratorOrAdmin: hasRole(["mod", "admin"], "Require Moderator or Admin Role!"),
  verifyTokenHeader,
  verifyTokenHeaderOwner,
  verifyTokenHeaderOwnerRead,
  verifyTokenHeaderOwnerPro,
  verifyOwnerFeature,
};
module.exports = authJwt;
