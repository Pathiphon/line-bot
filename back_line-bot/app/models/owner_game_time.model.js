module.exports = (sequelize, Sequelize) => {
    const Owner_game_time = sequelize.define("owner_game_times", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING(30),
            defaultValue: "",
        },
        start_time: {
            type: Sequelize.TIME,
        },
        end_time: {
            type: Sequelize.TIME,
        },
        order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        status: {
            type: Sequelize.TINYINT,
            defaultValue: 0, //0 เปิด , 1 ปิด
        },


    }, { timestamps: false });
    return Owner_game_time;
};
