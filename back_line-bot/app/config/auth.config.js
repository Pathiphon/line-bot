const { required } = require("./env");

// JWT signing secrets, from back_line-bot/.env.
module.exports = {
    secret: required("JWT_SECRET"), // admin tokens
    secret_owner: required("JWT_SECRET_OWNER"), // customer (owner) tokens
};
