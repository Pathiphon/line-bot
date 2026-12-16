// services/flexCard.js is also used by the panel, which cannot import files from here: the panel keeps
// the same file in src/ui/flex. Run: npm run check:flex (add --copy to bring the panel's copy up to date).
const fs = require("fs");
const path = require("path");
const from = path.join(__dirname, "../app/services/flexCard.js");
const to = path.join(__dirname, "../../front_line-bot/src/ui/flex/flexCard.js");
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") : "");
if (process.argv.includes("--copy")) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
}
if (read(from) !== read(to)) {
    console.error("flexCard.js differs between back_line-bot and front_line-bot");
    process.exit(1);
}
console.log("flexCard.js is the same on both sides");
