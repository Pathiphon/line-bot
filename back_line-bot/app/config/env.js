// Loads back_line-bot/.env once, whichever script starts first (server.js, database/setup.js, a test)
// and whatever folder it is started from. Values already set in the real environment win.
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "../../.env") });

// A setting the server cannot run without: stop at start-up with a clear message instead of
// failing later on the first request.
const required = (name) => {
    const value = process.env[name];
    if (value === undefined || value === "") {
        throw new Error(`Missing ${name}: set it in back_line-bot/.env (see .env.example).`);
    }
    return value;
};

module.exports = { required };
