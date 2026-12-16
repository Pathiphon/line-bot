module.exports = (sequelize, Sequelize) => {
    const Broadcast_items = sequelize.define("broadcast_items", {
        type: {
            type: Sequelize.CHAR(20),
            defaultValue: "text",//text,image,promotion,gameTime,gameSet,keyword
        },
        order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        text_message: {
            type: Sequelize.STRING(500),
            defaultValue: "",
        },
        img_message: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        // Game broadcasts (gameTime, gameSet): send the first card before the game cards.
        first_card: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },

    });
    return Broadcast_items;
};
