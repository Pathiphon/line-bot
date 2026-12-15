// Runs bcrypt off the main thread: see services/password.js.
const { parentPort } = require("worker_threads");
const bcrypt = require("bcryptjs");

parentPort.on("message", ({ id, op, plain, value }) => {
    try {
        const result = op === "hash" ? bcrypt.hashSync(plain, value) : bcrypt.compareSync(plain, value);
        parentPort.postMessage({ id, result });
    } catch (error) {
        parentPort.postMessage({ id, error: error.message });
    }
});
