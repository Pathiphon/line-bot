const { DataTypes } = require('sequelize');
const dayjs = require('dayjs');
const { bkkDay } = require("../services/broadcastRepeat");
module.exports = (sequelize, Sequelize) => {
    const Subscription_history = sequelize.define("subscription_history", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        // Legacy column: before plans moved to the database this held the plan code.
        action: {
            type: Sequelize.CHAR(20),
            defaultValue: "trial",
        },
        // create | renew | change_plan | adjust | legacy
        type: {
            type: Sequelize.STRING(20),
            defaultValue: "renew",
        },
        plan_code: {
            type: Sequelize.STRING(20),
            allowNull: true,
        },
        days_added: {
            type: Sequelize.INTEGER,
            allowNull: true,
        },
        amount: {
            type: Sequelize.INTEGER,
            allowNull: true, // baht received for this entry
        },
        adminId: {
            type: Sequelize.INTEGER,
            allowNull: true,
        },
        previous_expires_at: {
            type: Sequelize.DATEONLY,
            defaultValue: DataTypes.NOW,
        },
        new_expires_at: {
            type: Sequelize.DATEONLY,
            defaultValue: () => dayjs(bkkDay(new Date())).add(30, 'day').format('YYYY-MM-DD'),
        },
        note: {
            type: Sequelize.STRING,
            defaultValue: "",
        },
    });
    return Subscription_history;
};
