const { DataTypes } = require('sequelize');
module.exports = (sequelize, Sequelize) => {
    const Broadcast = sequelize.define("broadcasts", {
        // type: {
        //     type: Sequelize.CHAR(20),
        //     defaultValue: "text",//gameTime,text,promotion,game
        // },
        name: {
            type: Sequelize.STRING(30),
            defaultValue: "",
        },
        scheduled_at: {
            type: Sequelize.DATE,
            defaultValue: DataTypes.NOW,
        },
        status: {
            type: Sequelize.TINYINT,
            defaultValue: 0,//0 sent| 1 pending| 2 failed
        },
        error: {
            type: Sequelize.STRING,
            defaultValue: "-",
        },
        // "once" sends a single time. "daily" sends every day at the time of scheduled_at:
        // scheduled_at always holds the next run, status stays 1 while it repeats and turns 0 when it ends.
        // Each daily run is recorded in broadcast_runs.
        repeat_mode: {
            type: Sequelize.STRING(10),
            allowNull: false,
            defaultValue: "once",
        },
        // Last Bangkok day (YYYY-MM-DD) a daily broadcast may run on; null repeats until stopped.
        repeat_until: {
            type: Sequelize.DATEONLY,
            allowNull: true,
            defaultValue: null,
        },
        // Last time the customer edited it. Daily runs before this went out with the earlier content.
        edited_at: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
        },
        paused: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        run_count: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        last_run_at: {
            type: Sequelize.DATE,
            allowNull: true,
            defaultValue: null,
        },
        last_run_status: {
            type: Sequelize.TINYINT, // 0 sent | 2 failed
            allowNull: true,
            defaultValue: null,
        },
        last_run_error: {
            type: Sequelize.STRING(255),
            allowNull: true,
            defaultValue: null,
        },
    });
    return Broadcast;
};
