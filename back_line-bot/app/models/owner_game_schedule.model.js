module.exports = (sequelize, Sequelize) => {
    const Owner_game_schedule = sequelize.define("owner_game_schedules", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        winrate: {
            type: Sequelize.INTEGER,
        },
        spin: {
            type: Sequelize.INTEGER,
        },
        multiply: {
            type: Sequelize.INTEGER,
        },
        order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },


    }, { timestamps: false });
    return Owner_game_schedule;
};
