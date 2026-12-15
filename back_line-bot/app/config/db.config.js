require("./env");

module.exports = {
    // Connection settings come from back_line-bot/.env (see .env.example).
    HOST: process.env.DB_HOST || "localhost",
    USER: process.env.DB_USER || "root",
    PASSWORD: process.env.DB_PASSWORD || "",
    DB: process.env.DB_NAME || "line_bot_db",
    dialect: "mysql",
    pool: {
      max: 15,
      // A few connections stay open, so a webhook after a quiet spell does not wait for a new
      // connection; idle ones beyond that close after a minute.
      min: 2,
      acquire: 30000,
      idle: 60000
    }
  };