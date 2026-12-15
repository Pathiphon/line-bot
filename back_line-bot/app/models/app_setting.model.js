// Operator-editable key/value settings, e.g. the renewal instructions shown to customers.
module.exports = (sequelize, Sequelize) => {
    const AppSetting = sequelize.define("app_settings", {
        key: {
            type: Sequelize.STRING(64),
            primaryKey: true,
        },
        value: {
            type: Sequelize.TEXT,
            allowNull: true,
        },
    });
    return AppSetting;
};
