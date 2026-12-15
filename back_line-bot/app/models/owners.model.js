const { DataTypes } = require('sequelize');
const dayjs = require('dayjs');
const { bkkDay } = require("../services/broadcastRepeat");
module.exports = (sequelize, Sequelize) => {
    const Owner = sequelize.define("owners", {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING,
        },
        api_key: {
            type: Sequelize.STRING,
            unique: true
        },
        language: {
            type: Sequelize.CHAR(2),
            defaultValue: "TH",
        },
        status: {
            type: Sequelize.TINYINT,
            defaultValue: 0, //0 เปิด , 1 ปิด
        },
        // A plans.code. VARCHAR, not CHAR: CHAR pads the value with spaces.
        subscription_status: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "trial",//renewed,expired,cancelled
        },
        subscription_expires_at: {
            type: Sequelize.DATEONLY,
            defaultValue: () => dayjs(bkkDay(new Date())).add(30, 'day').format('YYYY-MM-DD'),
        },
        domain: {
            type: Sequelize.STRING,
            defaultValue: "",
        },
        username: {
            type: Sequelize.STRING,
            unique: true
        },
        password: {
            type: Sequelize.STRING
        },
        img_logo: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        img_icon: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        img_firstcard: {
            type: Sequelize.STRING,
            defaultValue: null,
        },
        header_txt: {
            type: Sequelize.STRING
        },
        contant_txt: {
            type: Sequelize.STRING
        },
        url_login: {
            type: Sequelize.STRING
        },
        url_register: {
            type: Sequelize.STRING
        },
        url_promotion: {
            type: Sequelize.STRING,
            defaultValue: "",
        },
        theme_color: {
            type: Sequelize.STRING
        },
    });
    return Owner;
};