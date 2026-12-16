// Sets up the database for a new install: creates every table from the models, adds the indexes,
// and fills in what the system needs to run (roles, plans, settings, the game catalog, the first
// admin). Run with: npm run db:setup
//
// The first admin comes from the environment, never from this file:
//   ADMIN_USERNAME=... ADMIN_PASSWORD=... npm run db:setup
//
// Safe to run again: an existing table only gains the columns it is missing, an existing row is never
// overwritten, and the catalog and card templates are only loaded into empty tables. Later schema changes go here as new steps.
require("../app/config/env"); // back_line-bot/.env, before anything reads process.env
const fs = require("fs");
const path = require("path");
const db = require("../app/models");
const { hashPassword } = require("../app/services/password");

const qi = db.sequelize.getQueryInterface();
let step = "";
const log = (msg) => console.log(`[db:setup] ${step}: ${msg}`);

// ─── 1. Tables ──────────────────────────────────────────────────────────────
// Every table and foreign key, as the models define them. Never alters or drops an existing table.
async function createTables() {
    // Thai text needs utf8mb4. New tables take the database default, so set it before creating any.
    const [[schema]] = await db.sequelize.query(
        "SELECT DEFAULT_CHARACTER_SET_NAME AS cs, DEFAULT_COLLATION_NAME AS co FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = DATABASE()"
    );
    if (schema.co !== "utf8mb4_unicode_ci") {
        const name = db.sequelize.getDatabaseName();
        await db.sequelize.query(`ALTER DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        log(`database default changed from ${schema.cs}/${schema.co} to utf8mb4/utf8mb4_unicode_ci`);
    }
    await db.sequelize.sync();
    log("tables ready");
}

// ─── 1b. Columns added after a table first existed ──────────────────────────
// Each is added only when missing, with a default that leaves the rows already there as they were.
const S = db.Sequelize;
const COLUMNS = [
    // Keywords that answer with a Flex card (services/flexCard.js).
    ["keywords", "type", { type: S.STRING(10), allowNull: false, defaultValue: "text" }],
    ["keywords", "alt_text", { type: S.STRING(100), allowNull: true }],
    ["keywords", "card", { type: S.TEXT("medium"), allowNull: true }],
    ["keywords", "cardTemplateId", { type: S.INTEGER, allowNull: true, references: { model: "card_templates", key: "id" }, onUpdate: "CASCADE", onDelete: "SET NULL" }],
    // Broadcasts that send a keyword's answer.
    ["broadcast_items", "keywordId", { type: S.INTEGER, allowNull: true, references: { model: "keywords", key: "id" }, onUpdate: "CASCADE", onDelete: "SET NULL" }],
];

async function columns() {
    for (const [table, column, def] of COLUMNS) {
        const current = await qi.describeTable(table);
        if (current[column]) continue;
        await qi.addColumn(table, column, def);
        log(`added ${table}.${column}`);
    }
    // The database default treats ป่า and ป้า, and every emoji, as one word. Keywords differ by tone
    // marks, so this column tells them apart (upper and lower case still count as the same).
    const [[kw]] = await db.sequelize.query(
        "SELECT COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'keywords' AND COLUMN_NAME = 'keyword'"
    );
    if (kw.co !== "utf8mb4_0900_as_ci") {
        await db.sequelize.query("ALTER TABLE keywords MODIFY keyword VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci DEFAULT 'keyword'");
        log(`keywords.keyword collation changed from ${kw.co} to utf8mb4_0900_as_ci`);
    }
}

// ─── 2. Indexes ─────────────────────────────────────────────────────────────
// Each matches a hot "WHERE <owner/parent> [AND status] ORDER BY <order or date>" lookup.
// Each serves a hot lookup; most also replace the single-column index MySQL creates for a foreign
// key (MySQL drops that one by itself once a composite index starts with the same column).
const INDEXES = [
    // Webhook: every incoming LINE text is matched against the customer's keywords. Unique: one
    // keyword per customer (the panel refuses duplicates; this also holds under concurrent saves).
    { table: "keywords", name: "keywords_owner_keyword", fields: ["ownerId", "keyword"], unique: true },
    // Webhook: "bonus time" resolves the customer's setting for one provider.
    { table: "owner_provider_settings", name: "ops_owner_provider", fields: ["ownerId", "providerId"] },
    // Webhook BONUSTIME reply and the provider page.
    { table: "owner_provider_settings", name: "ops_owner_status_order", fields: ["ownerId", "status", "order"] },
    // Webhook PROMOTION reply and the promotion page.
    { table: "promotions", name: "promotions_owner_status_order", fields: ["ownerId", "status", "order"] },
    // Webhook game-time lookup for a provider.
    { table: "owner_game_times", name: "ogt_setting_status_order", fields: ["providerSettingId", "status", "order"] },
    // Games of one game time, in order.
    { table: "owner_game_schedules", name: "ogs_time_order", fields: ["gameTimeId", "order"] },
    // Games a customer picked for one provider, in order (webhook postback, provider page).
    { table: "owner_game_settings", name: "ogset_setting_order", fields: ["providerSettingId", "order"] },
    // Games of one provider, in order (admin game page, webhook random pick).
    { table: "games", name: "games_provider_order", fields: ["providerId", "order"] },
    // Games of one customer game set, in order.
    { table: "owner_game_set_items", name: "ogsi_set_order", fields: ["gameSetId", "order"] },
    // Broadcast scheduler, every minute: status = 1 AND paused = 0 AND scheduled_at <= now.
    // paused is in the key so that paused daily broadcasts (left with a past time) are not scanned.
    { table: "broadcasts", name: "broadcasts_due", fields: ["status", "paused", "scheduled_at"] },
    // Broadcast history tabs: one customer's broadcasts per status, newest first.
    { table: "broadcasts", name: "broadcasts_owner_status_created", fields: ["ownerId", "status", "createdAt"] },
    // A broadcast's messages, in order (scheduler, edit page, history).
    { table: "broadcast_items", name: "bi_broadcast_order", fields: ["broadcastId", "order"] },
    // History tabs and counts: the runs of a customer's daily broadcasts per status, newest first.
    { table: "broadcast_runs", name: "broadcast_runs_bc_status_ran", fields: ["broadcastId", "status", "ran_at"] },
    // Renewal history is always listed per customer, newest first.
    { table: "subscription_histories", name: "sub_hist_owner_created", fields: ["ownerId", "createdAt"] },
];

async function indexes() {
    for (const { table, name, fields, unique = false } of INDEXES) {
        const current = await qi.showIndex(table);
        if (current.some((i) => i.name === name)) continue;
        await qi.addIndex(table, fields, { name, unique });
        log(`added ${unique ? "unique " : ""}${name} on ${table}(${fields.join(", ")})`);
    }
}

// ─── 3. Roles, plans, settings ──────────────────────────────────────────────
const ROLES = [
    { id: 1, name: "user" },
    { id: 2, name: "admin" },
    { id: 3, name: "mod" },
];

// Prices and limits can be changed later in the back office (แพ็กเกจ); this is only the start.
// limit_broadcast_daily: daily broadcasts that may run at once, inside the broadcast slots.
const PLANS = [
    { code: "trial", name: "ทดลองใช้", price: 0, duration_days: 30, is_trial: true, is_active: true, sort_order: 0,
      limit_promotion: 10, limit_game_time: 10, limit_keyword: 20, limit_broadcast: 10, limit_broadcast_daily: 2 },
    { code: "basic", name: "Basic", price: 2000, duration_days: 30, is_trial: false, is_active: true, sort_order: 1,
      limit_promotion: 0, limit_game_time: 0, limit_keyword: 0, limit_broadcast: 0, limit_broadcast_daily: 0 },
    { code: "pro", name: "Pro", price: 5000, duration_days: 30, is_trial: false, is_active: true, sort_order: 2,
      limit_promotion: 10, limit_game_time: 10, limit_keyword: 20, limit_broadcast: 10, limit_broadcast_daily: 2 },
    { code: "proplus", name: "Pro Plus", price: 0, duration_days: 30, is_trial: false, is_active: false, sort_order: 3,
      limit_promotion: 20, limit_game_time: 20, limit_keyword: 40, limit_broadcast: 20, limit_broadcast_daily: 5 },
];

// Filled in later in the back office (ตั้งค่าเว็บไซต์).
const SETTING_KEYS = ["renewal_instructions", "contact_line_id"];

async function basics() {
    for (const role of ROLES) {
        const [, created] = await db.role.findOrCreate({ where: { id: role.id }, defaults: role });
        if (created) log(`role ${role.name}`);
    }
    for (const plan of PLANS) {
        const [, created] = await db.plan.findOrCreate({ where: { code: plan.code }, defaults: plan });
        if (created) log(`plan ${plan.code}`);
    }
    for (const key of SETTING_KEYS) {
        await db.app_setting.findOrCreate({ where: { key }, defaults: { key, value: "" } });
    }
}

// ─── 4. Game catalog ────────────────────────────────────────────────────────
// Button styles, game providers and games, as in seed/catalog.json. Their images are in app/images,
// which ships with the code. Loaded only into an empty table, keeping the ids the rows refer to.
async function catalog() {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, "seed", "catalog.json"), "utf8"));
    const tables = [
        ["buttons", db.button],
        ["game_providers", db.game_providers],
        ["games", db.games],
    ];
    for (const [key, model] of tables) {
        if ((await model.count()) > 0) {
            log(`${key} already has rows, left as is`);
            continue;
        }
        await model.bulkCreate(data[key]);
        log(`loaded ${data[key].length} ${key}`);
    }
}

// ─── 4b. Card templates ─────────────────────────────────────────────────────
// The designs customers start their keyword cards from. Only into an empty table: the admin changes,
// hides and adds to them in the back office (แบบการ์ด).
async function cardTemplates() {
    if ((await db.card_template.count()) > 0) {
        log("card_templates already has rows, left as is");
        return;
    }
    const list = require("./seed/cardTemplates");
    for (const [i, t] of list.entries()) await db.card_template.create({ ...t, order: i + 1, status: 0 });
    log(`loaded ${list.length} card templates`);
}

// ─── 5. First admin ─────────────────────────────────────────────────────────
async function firstAdmin() {
    if ((await db.user.count()) > 0) return;
    const username = String(process.env.ADMIN_USERNAME || "").trim();
    const password = String(process.env.ADMIN_PASSWORD || "");
    if (!username || password.length < 8) {
        log("NO ADMIN YET: run again with ADMIN_USERNAME and ADMIN_PASSWORD (8+ characters) to create one");
        return;
    }
    const user = await db.user.create({ username, name: username, password: await hashPassword(password) });
    await user.setRoles([2]);
    log(`created admin "${username}"`);
}

const STEPS = [
    ["tables", createTables],
    ["columns", columns],
    ["indexes", indexes],
    ["basics", basics],
    ["catalog", catalog],
    ["card templates", cardTemplates],
    ["admin", firstAdmin],
];

async function run() {
    for (const [name, fn] of STEPS) {
        step = name;
        await fn();
    }
}

run()
    .then(() => {
        step = "all";
        log("done");
        return db.sequelize.close();
    })
    .catch(async (err) => {
        console.error(`[db:setup] ${step} FAILED:`, err);
        await db.sequelize.close();
        process.exit(1);
    });
