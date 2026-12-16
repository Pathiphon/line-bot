const { jsonText } = require("./card_template.model");

module.exports = (sequelize, Sequelize) => {
    const Keyword = sequelize.define("keywords", {
        keyword: {
            type: Sequelize.STRING(50),
            defaultValue: "keyword",
        },
        // The answer: "text" sends content, "card" sends the Flex card below (content then holds the
        // card's notification text, so a list can always show something).
        type: {
            type: Sequelize.STRING(10),
            allowNull: false,
            defaultValue: "text",
        },
        content: {
            type: Sequelize.STRING(500),
            defaultValue: "Default",
        },
        // Notification text of a card as the customer wrote it; null uses the card's own first text.
        alt_text: {
            type: Sequelize.STRING(100),
            defaultValue: null,
        },
        // { name, doc, marks, colors, vals }: this keyword's own copy of the template and what was typed.
        card: { ...jsonText(Sequelize, "card"), defaultValue: null },
        set_time: {
            type: Sequelize.TINYINT,
            defaultValue: 0,
        },
        start_time: {
            type: Sequelize.TIME, defaultValue: "00:00:00",
        },
        end_time: {
            type: Sequelize.TIME, defaultValue: "23:59:00",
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
    return Keyword;
};
