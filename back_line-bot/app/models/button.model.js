module.exports = (sequelize, Sequelize) => {
    const Button = sequelize.define("buttons", {

        img_button: {
            type: Sequelize.STRING,
            defaultValue: null,


        }
    }, { timestamps: false });
    return Button;
};
