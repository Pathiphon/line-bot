// One row per run of a daily broadcast: when it went out and whether LINE accepted it.
module.exports = (sequelize, Sequelize) => {
    const BroadcastRuns = sequelize.define("broadcast_runs", {
        ran_at: {
            type: Sequelize.DATE,
            allowNull: false,
        },
        status: {
            type: Sequelize.TINYINT, // 0 sent | 2 failed
            allowNull: false,
            defaultValue: 0,
        },
        error: {
            type: Sequelize.STRING(255),
            allowNull: true,
            defaultValue: null,
        },
    });
    return BroadcastRuns;
};
