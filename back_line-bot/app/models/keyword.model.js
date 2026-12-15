module.exports = (sequelize, Sequelize) => {
    const Keyword = sequelize.define("keywords", {
        keyword: {
            type: Sequelize.STRING(50),
            defaultValue: "keyword",
        },
        content: {
            type: Sequelize.STRING(500),
            defaultValue: "Default",
        },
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
