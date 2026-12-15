module.exports = (sequelize, Sequelize) => {
    const Owner_provider_settings = sequelize.define("owner_provider_settings", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
          order: {
            type: Sequelize.INTEGER,
            defaultValue: 0,
        },
        start_winrate:{
            type: Sequelize.INTEGER,
            defaultValue: 60,
        },
        end_winrate:{
            type: Sequelize.INTEGER,
            defaultValue: 90,
        },
        start_spin:{
            type: Sequelize.INTEGER,
            defaultValue: 60,
        },
        end_spin:{
            type: Sequelize.INTEGER,
            defaultValue: 90,
        },
        start_multiply:{
            type: Sequelize.INTEGER,
            defaultValue: 9000,
        },
        end_multiply:{
            type: Sequelize.INTEGER,
            defaultValue: 20000,
        },
         status: {
            type: Sequelize.TINYINT,
            defaultValue: 0,
        },



    }, { timestamps: false });
    return Owner_provider_settings;
};
