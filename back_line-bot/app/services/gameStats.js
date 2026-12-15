// Random game numbers for the cards, drawn the same way the webhook draws them for "BONUSTIME"
// (see randomBetween / randomBetweenMultiply in controllers/function/game_randomNumber.js).

const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// A multiply value in [min, max], preferring round thousands, then round hundreds.
const randomMultiply = (min, max) => {
    const pick = (step) => {
        const lo = Math.ceil(min / step) * step;
        const hi = Math.floor(max / step) * step;
        if (lo > hi) return null;
        const values = [];
        for (let v = lo; v <= hi; v += step) values.push(v);
        return values[Math.floor(Math.random() * values.length)];
    };
    return pick(1000) ?? pick(100) ?? randomBetween(min, max);
};

// The owner_provider_settings defaults, for a provider the customer has no row for.
const DEFAULT_RANGE = { win: [60, 90], spin: [60, 90], mul: [9000, 20000] };

const rangeOfProviderSetting = (row) =>
    row
        ? {
              win: [row.start_winrate, row.end_winrate],
              spin: [row.start_spin, row.end_spin],
              mul: [row.start_multiply, row.end_multiply],
          }
        : DEFAULT_RANGE;

const drawStats = (range) => ({
    winrate: randomBetween(range.win[0], range.win[1]),
    spin: randomBetween(range.spin[0], range.spin[1]),
    multiply: randomMultiply(range.mul[0], range.mul[1]),
});

module.exports = { randomBetween, randomMultiply, DEFAULT_RANGE, rangeOfProviderSetting, drawStats };
