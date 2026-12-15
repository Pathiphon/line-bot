const path = require("path");
const { Worker } = require("worker_threads");

const ROUNDS = 10;
const isHashed = (value) => typeof value === "string" && /^\$2[aby]\$\d{2}\$/.test(value);

// bcrypt takes about 50-100 ms per call. Done on the main thread it would stall every other
// request (LINE webhooks included) for that long, so one background worker does it instead.
let worker = null;
let nextId = 0;
const pending = new Map();

const failAll = (message) => {
    for (const { reject } of pending.values()) reject(new Error(message));
    pending.clear();
};

const getWorker = () => {
    if (worker) return worker;
    worker = new Worker(path.join(__dirname, "password.worker.js"));
    worker.unref();
    worker.on("message", ({ id, result, error }) => {
        const job = pending.get(id);
        if (!job) return;
        pending.delete(id);
        if (!pending.size) worker.unref();
        if (error) job.reject(new Error(error));
        else job.resolve(result);
    });
    worker.on("error", (err) => failAll(err.message));
    worker.on("exit", () => {
        worker = null;
        failAll("password worker stopped");
    });
    return worker;
};

const run = (op, plain, value) =>
    new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        const w = getWorker();
        w.ref(); // keep the process alive until the answer arrives (matters for scripts)
        w.postMessage({ id, op, plain: String(plain), value });
    });

const hashPassword = (plain) => run("hash", plain, ROUNDS);

// Accepts bcrypt hashes and, for rows saved before passwords were hashed, legacy plaintext.
// Returns { ok, needsRehash } so callers can upgrade a legacy row after a successful login.
const verifyPassword = async (plain, stored) => {
    if (!stored || plain === undefined || plain === null) return { ok: false, needsRehash: false };
    if (isHashed(stored)) return { ok: await run("compare", plain, stored), needsRehash: false };
    return { ok: String(plain) === String(stored), needsRehash: true };
};

module.exports = { hashPassword, verifyPassword, isHashed };
