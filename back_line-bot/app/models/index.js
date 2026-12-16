const config = require("../config/db.config.js");
const Sequelize = require("sequelize");
const sequelize = new Sequelize(
  config.DB,
  config.USER,
  config.PASSWORD,
  {
    host: config.HOST,
    dialect: config.dialect,
    // Printing every SQL statement slows the webhook and floods the log. Set DB_LOG=1 to debug.
    logging: process.env.DB_LOG ? console.log : false,
    pool: {
      max: config.pool.max,
      min: config.pool.min,
      acquire: config.pool.acquire,
      idle: config.pool.idle
    },
    // Sequelize applies this offset both when writing and when reading DATETIME values with mysql2.
    // (mysql2 has no useUTC option; passing one only prints a warning on every new connection.)
    timezone: '+07:00',
  }
);
const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;
db.user = require("../models/user.model.js")(sequelize, Sequelize);
db.role = require("../models/roles.model.js")(sequelize, Sequelize);

db.games = require("../models/games.model.js")(sequelize, Sequelize);
db.game_providers = require("../models/game_providers.model.js")(sequelize, Sequelize);
db.button = require("../models/button.model.js")(sequelize, Sequelize);

db.owners = require("../models/owners.model.js")(sequelize, Sequelize);
db.line = require("../models/line.model.js")(sequelize, Sequelize);
db.keyword = require("../models/keyword.model.js")(sequelize, Sequelize);
db.card_template = require("../models/card_template.model.js")(sequelize, Sequelize);
db.promotion = require("../models/promotion.model.js")(sequelize, Sequelize);

db.owner_provider_setting = require("../models/owner_provider_setting.model.js")(sequelize, Sequelize);
db.owner_game_setting = require("../models/owner_game_setting.model.js")(sequelize, Sequelize);
db.owner_game_time = require("../models/owner_game_time.model.js")(sequelize, Sequelize);
db.owner_game_schedule = require("../models/owner_game_schedule.model.js")(sequelize, Sequelize);
db.usage = require("../models/usage.model.js")(sequelize, Sequelize);
db.subscription_history = require("../models/subscription_history.model.js")(sequelize, Sequelize);
db.broadcast = require("../models/broadcast.model.js")(sequelize, Sequelize);
db.broadcast_items = require("../models/broadcast_items.model.js")(sequelize, Sequelize);
db.broadcast_runs = require("../models/broadcast_runs.model.js")(sequelize, Sequelize);
db.owner_game_set = require("../models/owner_game_set.model.js")(sequelize, Sequelize);
db.owner_game_set_item = require("../models/owner_game_set_item.model.js")(sequelize, Sequelize);
db.plan = require("../models/plan.model.js")(sequelize, Sequelize);
db.app_setting = require("../models/app_setting.model.js")(sequelize, Sequelize);

// Deleting is cascaded by the database foreign keys (created by database/setup.js), not by
// Sequelize: no association has hooks: true. With it, Sequelize loads and deletes the children one
// by one, and an instance.destroy() also cascades through belongsTo, i.e. up to the parent.
// Everything a customer owns goes with the customer. Only the buttons stay RESTRICT: a catalog
// button a customer still uses cannot be deleted.
db.owners.hasMany(db.broadcast, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.broadcast.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.line.hasMany(db.broadcast, { foreignKey: { name: 'lineId', allowNull: false }, onDelete: 'CASCADE' });
db.broadcast.belongsTo(db.line, { foreignKey: { name: 'lineId', allowNull: false }, onDelete: 'CASCADE' });

db.broadcast.hasMany(db.broadcast_items, { foreignKey: { name: 'broadcastId', allowNull: false }, onDelete: 'CASCADE' });
db.broadcast_items.belongsTo(db.broadcast, { foreignKey: { name: 'broadcastId', allowNull: false }, onDelete: 'CASCADE' });

db.broadcast.hasMany(db.broadcast_runs, { foreignKey: { name: 'broadcastId', allowNull: false }, onDelete: 'CASCADE' });
db.broadcast_runs.belongsTo(db.broadcast, { foreignKey: { name: 'broadcastId', allowNull: false }, onDelete: 'CASCADE' });

db.owner_game_time.hasMany(db.broadcast_items, { foreignKey: { name: 'gameTimeId', allowNull: true }, onDelete: 'CASCADE' });
db.broadcast_items.belongsTo(db.owner_game_time, { foreignKey: { name: 'gameTimeId', allowNull: true }, onDelete: 'CASCADE' });

// Customer game sets ("ชุดของฉัน"): games from any providers, used by gameSet broadcast items.
// Deleting a set keeps the broadcast history (the item's gameSetId becomes null).
db.owners.hasMany(db.owner_game_set, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_set.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_set.hasMany(db.owner_game_set_item, { as: 'items', foreignKey: { name: 'gameSetId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_set_item.belongsTo(db.owner_game_set, { foreignKey: { name: 'gameSetId', allowNull: false }, onDelete: 'CASCADE' });
db.games.hasMany(db.owner_game_set_item, { foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_set_item.belongsTo(db.games, { as: 'game', foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_set.hasMany(db.broadcast_items, { foreignKey: { name: 'gameSetId', allowNull: true }, onDelete: 'SET NULL' });
db.broadcast_items.belongsTo(db.owner_game_set, { foreignKey: { name: 'gameSetId', allowNull: true }, onDelete: 'SET NULL' });




db.game_providers.hasMany(db.games, { foreignKey: { name: 'providerId', allowNull: false }, onDelete: 'CASCADE' });
db.games.belongsTo(db.game_providers, { foreignKey: { name: 'providerId', allowNull: false }, onDelete: 'CASCADE' });

db.button.hasMany(db.owners, {
  foreignKey: {
    name: 'buttonLoginId',
    allowNull: false
  },
  as: 'ownerLoginButtons',
  onDelete: 'RESTRICT'
});

db.owners.belongsTo(db.button, {
  foreignKey: {
    name: 'buttonLoginId',
    allowNull: false
  },
  as: 'buttonLogin',
  onDelete: 'RESTRICT'
});

db.button.hasMany(db.owners, {
  foreignKey: {
    name: 'buttonRegisId',
    allowNull: false
  },
  as: 'ownerRegisButtons',
  onDelete: 'RESTRICT'
});

db.owners.belongsTo(db.button, {
  foreignKey: {
    name: 'buttonRegisId',
    allowNull: false
  },
  as: 'buttonRegis',
  onDelete: 'RESTRICT'
});
db.button.hasMany(db.owners, {
  foreignKey: {
    name: 'buttonPromotionId',
    allowNull: false,
    defaultValue: 1
  },
  as: 'ownerPromotionButtons',
  onDelete: 'RESTRICT'
});

db.owners.belongsTo(db.button, {
  foreignKey: {
    name: 'buttonPromotionId',
    allowNull: false,
    defaultValue: 1
  },
  as: 'buttonPromotion',
  onDelete: 'RESTRICT'
});


db.owners.hasMany(db.line, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.line.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.owners.hasMany(db.owner_game_time, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_time.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.owners.hasMany(db.subscription_history, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.subscription_history.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.owners.hasMany(db.usage, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.usage.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.owners.hasMany(db.keyword, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.keyword.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

// Which template a card was made from, only to count them: deleting the template keeps the card.
db.card_template.hasMany(db.keyword, { foreignKey: { name: 'cardTemplateId', allowNull: true }, onDelete: 'SET NULL' });
db.keyword.belongsTo(db.card_template, { foreignKey: { name: 'cardTemplateId', allowNull: true }, onDelete: 'SET NULL' });
// A broadcast that sends a keyword's answer. Deleting the keyword keeps the broadcast (its keywordId
// becomes null and it cannot go out until another one is chosen).
db.keyword.hasMany(db.broadcast_items, { foreignKey: { name: 'keywordId', allowNull: true }, onDelete: 'SET NULL' });
db.broadcast_items.belongsTo(db.keyword, { foreignKey: { name: 'keywordId', allowNull: true }, onDelete: 'SET NULL' });

db.owners.hasMany(db.promotion, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.promotion.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });

db.owners.hasMany(db.owner_provider_setting, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_provider_setting.belongsTo(db.owners, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
db.game_providers.hasMany(db.owner_provider_setting, { foreignKey: { name: 'providerId', allowNull: false },   onDelete: 'CASCADE' });
db.owner_provider_setting.belongsTo(db.game_providers, { foreignKey: { name: 'providerId', allowNull: false }, onDelete: 'CASCADE' });


db.games.hasMany(db.owner_game_setting, { foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_setting.belongsTo(db.games, { foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });

db.owner_provider_setting.hasMany(db.owner_game_setting, { foreignKey: { name: 'providerSettingId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_setting.belongsTo(db.owner_provider_setting, { foreignKey: { name: 'providerSettingId', allowNull: false }, onDelete: 'CASCADE' });

db.owner_provider_setting.hasMany(db.owner_game_time, { foreignKey: { name: 'providerSettingId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_time.belongsTo(db.owner_provider_setting, { foreignKey: { name: 'providerSettingId', allowNull: false }, onDelete: 'CASCADE' });

db.owner_game_time.hasMany(db.owner_game_schedule, { foreignKey: { name: 'gameTimeId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_schedule.belongsTo(db.owner_game_time, { foreignKey: { name: 'gameTimeId', allowNull: false }, onDelete: 'CASCADE' });

db.games.hasMany(db.owner_game_schedule, { foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });
db.owner_game_schedule.belongsTo(db.games, { foreignKey: { name: 'gameId', allowNull: false }, onDelete: 'CASCADE' });

db.role.belongsToMany(db.user, {
  through: "user_roles",
  foreignKey: "roleId",
  otherKey: "userId"
});
db.user.belongsToMany(db.role, {
  through: "user_roles",
  foreignKey: "userId",
  otherKey: "roleId"
});







db.ROLES = ["user", "admin", "mod"];






module.exports = db;