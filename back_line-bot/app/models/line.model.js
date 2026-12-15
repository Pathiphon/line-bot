module.exports = (sequelize, Sequelize) => {
    const Line = sequelize.define("lines", {
        account_name: {
            type: Sequelize.STRING(20),
            defaultValue: "",
        },
        channel_secret: {
            type: Sequelize.STRING,
            defaultValue: "",
        },
        channel_access_token: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        webhook_key: {
            type: Sequelize.STRING,
            unique: true,
        },



    }, { timestamps: false });
    return Line;
};
