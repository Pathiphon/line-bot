module.exports = (sequelize, Sequelize) => {
    const Game_provider = sequelize.define("game_providers", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        provider_name: {
            type: Sequelize.STRING,
            defaultValue: "-",
        },
        img_provider: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
          order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        status: {
            type: Sequelize.TINYINT,
            defaultValue: 0,
        },


    }, { timestamps: false });
    return Game_provider;
};
