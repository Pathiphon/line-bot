// Subscription plans: the single source of truth for price, duration and feature limits.
// A limit of 0 turns that feature off for the plan.
module.exports = (sequelize, Sequelize) => {
    const Plan = sequelize.define("plans", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        // Stored on owners.subscription_status, so it must stay stable once customers use it.
        code: {
            type: Sequelize.STRING(20),
            allowNull: false,
            unique: true,
        },
        name: {
            type: Sequelize.STRING(60),
            allowNull: false,
        },
        description: {
            type: Sequelize.STRING(255),
            defaultValue: "",
        },
        price: {
            type: Sequelize.INTEGER,
            defaultValue: 0, // baht per period
        },
        duration_days: {
            type: Sequelize.INTEGER,
            defaultValue: 30,
        },
        is_trial: {
            type: Sequelize.BOOLEAN,
            defaultValue: false,
        },
        is_active: {
            type: Sequelize.BOOLEAN,
            defaultValue: true, // false = hidden from new sales, existing customers keep it
        },
        sort_order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        limit_promotion: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        limit_game_time: {
            type: Sequelize.INTEGER,
            defaultValue: 0, // per game provider
        },
        limit_keyword: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        limit_broadcast: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        // Daily broadcasts that may run at the same time (each also takes one broadcast slot).
        limit_broadcast_daily: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    });
    return Plan;
};
