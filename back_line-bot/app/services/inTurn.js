// Runs the requests of one kind one after another, so "is this name taken?" followed by "add it" cannot
// be split by a second request doing the same (a double press). One Node process serves the API, so a
// queue in memory is enough. Usage: exports.createGame = inTurn("game", async (req, res) => { ... })
const tails = new Map();

const inTurn = (kind, handler) => (req, res, next) => {
    const job = (tails.get(kind) || Promise.resolve()).then(() => handler(req, res, next));
    const tail = job.catch((err) => {
        console.error(`[${kind}]`, err);
        if (!res.headersSent) res.status(500).send({ status: 500, message: "Something went wrong" });
    });
    tails.set(kind, tail);
    return tail;
};

module.exports = { inTurn };
