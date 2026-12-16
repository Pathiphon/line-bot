// Card designs the admin offers customers for their keywords (services/flexCard.js).
// `card` is { doc, marks, colors } as JSON text: MySQL's JSON type would reorder the keys, and the
// admin edits the doc as text. A customer's keyword keeps its own copy, so changing or deleting a
// template never changes a card already made.
const jsonText = (Sequelize, name) => ({
    type: Sequelize.TEXT("medium"),
    get() {
        const v = this.getDataValue(name);
        return typeof v === "string" ? JSON.parse(v) : v;
    },
    set(v) {
        this.setDataValue(name, v == null ? null : JSON.stringify(v));
    },
});

module.exports = (sequelize, Sequelize) => {
    const CardTemplate = sequelize.define("card_templates", {
        name: { type: Sequelize.STRING(60), allowNull: false },
        detail: { type: Sequelize.STRING(120), allowNull: false, defaultValue: "" }, // one short line in the gallery
        card: { ...jsonText(Sequelize, "card"), allowNull: false },
        order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        status: { type: Sequelize.TINYINT, allowNull: false, defaultValue: 1 }, // 0 customers can choose it, 1 hidden
    });
    return CardTemplate;
};
module.exports.jsonText = jsonText;
