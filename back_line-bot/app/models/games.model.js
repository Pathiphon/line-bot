module.exports = (sequelize, Sequelize) => {
    const Game = sequelize.define("games", {
        game_name: {
            type: Sequelize.STRING,
            defaultValue: "-",
        },
        img_game: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        hex_color: {
            type: Sequelize.STRING,
            defaultValue: "#000000",
        },
        order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        status: {
            type: Sequelize.TINYINT,
            defaultValue: 0,
        },


    });
    return Game;
};
