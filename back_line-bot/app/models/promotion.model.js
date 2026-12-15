module.exports = (sequelize, Sequelize) => {
    const Promotion = sequelize.define("promotions", {
        head_txt: {
            type: Sequelize.STRING,
            defaultValue: "-",
        },
        content_txt: {
            type: Sequelize.STRING(500),
            defaultValue: "-",
        },
        img_promotion: {
            type: Sequelize.STRING,
            defaultValue: null,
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
    return Promotion;
};
