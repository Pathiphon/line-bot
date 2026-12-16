require("./app/config/env"); // back_line-bot/.env, before anything reads process.env
const express = require("express");
const cors = require("cors");
const compression = require("compression");
const app = express();
// Sites allowed to call this API from a browser: CORS_ORIGIN in .env, comma-separated.
// Not needed when nginx serves the site and the API on one domain; kept for the dev server on :3000.
const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(cors({ credentials: true, origin: corsOrigins }));
// gzip JSON and other text responses (images are already compressed and are skipped).
app.use(compression());
// parse requests of content-type - application/json
// app.use(express.json());
app.use(
  express.json({
    // The LINE webhook checks its signature against the exact bytes received, so only that route
    // keeps a copy of the raw body; other requests do not hold their body twice in memory.
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/api/line/webhook/")) req.rawBody = buf;
    },
  })
);
// parse requests of content-type - application/x-www-form-urlencoded
app.use(express.urlencoded({ extended: true }));





//static image folder

// Uploaded files get a new timestamp name on every upload, so a URL never changes content
// and browsers (and LINE) can keep it for a long time.
app.use('/app/images', express.static('./app/images', { maxAge: '30d', immutable: true }))
// app.use('/app/images/driving',express.static('./app/images/driving'))

const db = require("./app/models");

// Tables are created by `npm run db:setup` (database/setup.js), not on every start.
// Set DB_SYNC=1 to create missing tables here as well (never alters existing ones).
if (process.env.DB_SYNC === "1") db.sequelize.sync();


// simple route
app.get("/", (req, res) => {
  res.json({ message: "Welcome to application." });
});

require("./app/controllers/broadcast_scheduler");

require('./app/routes/auth.routes')(app);
require('./app/routes/user.routes')(app);
require('./app/routes/admin.routes')(app);


require('./app/routes/game.routes')(app);
require('./app/routes/game_provider.routes')(app);
require('./app/routes/owner.routes')(app);
require('./app/routes/button.routes')(app);
require('./app/routes/line.routes')(app);
require('./app/routes/keyword.routes')(app);
require('./app/routes/card_template.routes')(app);
require('./app/routes/promotion.routes')(app);
require('./app/routes/owner_game_time.routes')(app);
require('./app/routes/usage.routes')(app);
require('./app/routes/subscription_history.routes')(app);
require('./app/routes/broadcast.routes')(app);
require('./app/routes/subscription.routes')(app);
// require('./app/controllers/game')(app);
// require('./app/controllers/first_card_game')(app);





// set port, listen for requests
const PORT = process.env.PORT || 8081;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}.`);
});
