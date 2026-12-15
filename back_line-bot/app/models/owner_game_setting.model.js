module.exports = (sequelize, Sequelize) => {
    const Owner_game_setting = sequelize.define("owner_game_settings", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },


    }, { timestamps: false });
    return Owner_game_setting;
};
