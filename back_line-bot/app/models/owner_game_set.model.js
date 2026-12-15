// A customer's own game set for broadcasts: any games from any providers ("ชุดของฉัน").
// value_mode "random" draws win / free spin / multiply anew on every send, from each provider's range
// (range_source "provider", the owner_provider_settings rows) or from this set's own range ("set").
// value_mode "fixed" uses the numbers stored on each owner_game_set_item.
module.exports = (sequelize, Sequelize) => {
    const OwnerGameSet = sequelize.define("owner_game_sets", {
        name: { type: Sequelize.STRING(30), allowNull: false, defaultValue: "" },
        value_mode: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "random" },
        range_source: { type: Sequelize.STRING(10), allowNull: false, defaultValue: "provider" },
        win_min: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 70 },
        win_max: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 95 },
        spin_min: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 60 },
        spin_max: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 90 },
        mul_min: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 9000 },
        mul_max: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 20000 },
    });
    return OwnerGameSet;
};
