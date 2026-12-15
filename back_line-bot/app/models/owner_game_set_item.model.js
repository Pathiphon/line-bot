// One game in a customer's game set, with the numbers used when the set's value_mode is "fixed".
module.exports = (sequelize, Sequelize) => {
    const OwnerGameSetItem = sequelize.define("owner_game_set_items", {
        order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        winrate: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 80 },
        spin: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 70 },
        multiply: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10000 },
    });
    return OwnerGameSetItem;
};
