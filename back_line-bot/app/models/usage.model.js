const { DataTypes } = require('sequelize');
module.exports = (sequelize, Sequelize) => {
    const Usage = sequelize.define("usages", {
        ownerId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            references: { model: 'owners', key: 'id' },
        },
        date: {
            type: Sequelize.DATEONLY,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        num_bonustime: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        num_bonustime_game: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        num_promotion: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        num_keyword: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        }
    }, {
        timestamps: false,
        indexes: [
            { unique: true, fields: ['ownerId', 'date'] }  // 1 record per owner per day
        ]
    });
    return Usage;
};
