// Flex message for a customer game set ("ชุดของฉัน"): games from any providers.
// Each game card is made by the existing generateRandomFlex, one game at a time, so a card looks
// exactly like a card from a provider's game time; the only difference is that every card carries
// its own provider's logo. The first card is the same createFirstCard as every game carousel.
// Nothing in game.js or first_card_game.js changes.
const db = require("../../models");
const { default: generateRandomFlex } = require("./game.js");
const { default: createFirstCard } = require("./first_card_game.js");
const { drawStats, rangeOfProviderSetting } = require("../../services/gameStats");

// Same rule as generateRandomFlex: more than 5 games -> 5 at random, otherwise all in order.
const MAX_CARDS = 5;

const loadGameSet = (gameSetId, ownerId) =>
    db.owner_game_set.findOne({
        where: { id: gameSetId, ownerId },
        include: [
            {
                model: db.owner_game_set_item,
                as: "items",
                include: [
                    {
                        model: db.games,
                        as: "game",
                        attributes: ["id", "game_name", "img_game", "hex_color", "status", "providerId"],
                        include: [{ model: db.game_providers, as: "game_provider", attributes: ["id", "img_provider", "provider_name", "status"] }],
                    },
                ],
            },
        ],
        order: [[{ model: db.owner_game_set_item, as: "items" }, "order", "ASC"]],
    });

// The games for one send (5 at random when the set has more) with the numbers for their cards.
// Used by the Flex builder below and by the composer preview, so both draw the same way.
async function pickGameSetCards({ gameSetId, ownerId }) {
    const set = gameSetId ? await loadGameSet(gameSetId, ownerId) : null;
    if (!set) throw new Error("Game set not found");

    // Games or providers switched off by the operator are left out.
    const items = set.items.filter((it) => it.game && it.game.status === 0 && it.game.game_provider && it.game.game_provider.status === 0);
    if (!items.length) throw new Error("Game set has no active games");

    const selected = items.length > MAX_CARDS ? [...items].sort(() => 0.5 - Math.random()).slice(0, MAX_CARDS) : items;

    let rangeFor = () => null;
    if (set.value_mode !== "fixed") {
        if (set.range_source === "set") {
            const own = { win: [set.win_min, set.win_max], spin: [set.spin_min, set.spin_max], mul: [set.mul_min, set.mul_max] };
            rangeFor = () => own;
        } else {
            const rows = await db.owner_provider_setting.findAll({
                where: { ownerId, providerId: [...new Set(selected.map((it) => it.game.providerId))] },
                attributes: ["providerId", "start_winrate", "end_winrate", "start_spin", "end_spin", "start_multiply", "end_multiply"],
            });
            const byProvider = new Map(rows.map((r) => [r.providerId, rangeOfProviderSetting(r)]));
            rangeFor = (it) => byProvider.get(it.game.providerId) || rangeOfProviderSetting(null);
        }
    }

    return selected.map((it) => ({
        game: it.game,
        ...(set.value_mode === "fixed" ? { winrate: it.winrate, spin: it.spin, multiply: it.multiply } : drawStats(rangeFor(it))),
    }));
}

// firstCard false leaves out the first card (the "show first card" switch); the game cards are unchanged.
async function buildGameSetFlex({ gameSetId, ownerId, OwnerData, BASE_URL, altText, firstCard = true }) {
    const cards = await pickGameSetCards({ gameSetId, ownerId });

    const bubbles = cards.map(({ game, winrate, spin, multiply }) => {
        const one = generateRandomFlex({
            items: [{ winrate, spin, multiply, game }],
            data: { img_provider: game.game_provider.img_provider, altText },
            BASE_URL,
            OwnerData,
        });
        // [first card, this game's card]
        return one.contents.contents[1];
    });

    return {
        type: "flex",
        altText: altText || "---",
        contents: {
            type: "carousel",
            contents: firstCard ? [createFirstCard(OwnerData, BASE_URL), ...bubbles] : bubbles,
        },
    };
}

// A game time carousel (generateRandomFlex) without its first card, when the switch is off.
const withoutFirstCard = (flex) => ({ ...flex, contents: { ...flex.contents, contents: flex.contents.contents.slice(1) } });

module.exports = { default: buildGameSetFlex, loadGameSet, pickGameSetCards, withoutFirstCard };
