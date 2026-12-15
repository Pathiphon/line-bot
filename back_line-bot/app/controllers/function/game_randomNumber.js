
const { default: createFirstCard } = require("./first_card_game.js");
const buildImageUrl = (imgPath, baseUrl) => {
    const normalized = imgPath.replace(/\\/g, '/');
    return `${baseUrl}/${normalized}`;
};
function generateRandomNumberFlex({ items, data, BASE_URL, OwnerData, providerSettingData, type }) {
    // ถ้ามีมากกว่า 4 → random มา 4 ตัว, ถ้าไม่ → เรียงตาม order เดิม
    const selected = items.length > 5
        ? [...items].sort(() => 0.5 - Math.random()).slice(0, 5)
        : items;

    function randomBetween(min, max) {
        while (true) {
            const result = Math.floor(Math.random() * (max - min + 1)) + min;
            if (result >= 1 && result <= 100) {
                return result;
            }
        }
    }
    function randomBetweenMultiply(min, max) {
        // ลองหาเลขที่หาร 1000 ลงตัวก่อน
        const minMultiple1000 = Math.ceil(min / 1000) * 1000;
        const maxMultiple1000 = Math.floor(max / 1000) * 1000;

        if (minMultiple1000 <= maxMultiple1000) {
            const multiples = [];
            for (let i = minMultiple1000; i <= maxMultiple1000; i += 1000) {
                multiples.push(i);
            }
            return multiples[Math.floor(Math.random() * multiples.length)];
        }

        // ถ้าไม่มีเลขหาร 1000 ลงตัว ให้ลองหาร 100 แทน
        const minMultiple100 = Math.ceil(min / 100) * 100;
        const maxMultiple100 = Math.floor(max / 100) * 100;

        if (minMultiple100 <= maxMultiple100) {
            const multiples = [];
            for (let i = minMultiple100; i <= maxMultiple100; i += 100) {
                multiples.push(i);
            }
            return multiples[Math.floor(Math.random() * multiples.length)];
        }

        // ถ้าไม่มีเลขกลมเลย ให้สุ่มปกติในช่วงที่กำหนด
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    const bubbles = selected.map(item => {
        // ดึงค่าจาก GameScheduleData โดยตรง
        const winRate = randomBetween(providerSettingData.start_winrate, providerSettingData.end_winrate);
        const multiple = randomBetweenMultiply(providerSettingData.start_multiply, providerSettingData.end_multiply);
        const spin = randomBetween(providerSettingData.start_spin, providerSettingData.end_spin);

        // ข้อมูลเกมจาก include
        const game = type === 1 ? item.game : item;  // ← จาก include { model: games, as: "games" }

        return {
            type: "bubble",
            size: "mega",
            hero: {
                type: "image",
                url: buildImageUrl(game.img_game, BASE_URL),
                size: "full",
                aspectRatio: "16:9",
                aspectMode: "cover"
            },
            body: {
                type: "box",
                layout: "vertical",
                spacing: "sm",
                contents: [
                    {
                        type: "box",
                        layout: "horizontal",
                        contents: [
                            {
                                type: "box",
                                layout: "vertical",
                                contents: [
                                    {
                                        type: "image",
                                        url: buildImageUrl(data.img_provider, BASE_URL),
                                        size: "full",
                                        aspectMode: "cover",
                                        animated: false
                                    }
                                ],
                                width: "20%",
                                cornerRadius: "md"
                            },
                            {
                                type: "box",
                                layout: "vertical",
                                contents: [
                                    {
                                        type: "text",
                                        text: OwnerData.language === "TH" ? "อัตราชนะเกม" : OwnerData.language === "MM" ? "ဂိမ်း၏အနိုင်ရနှုန်း" : "Game win rate",
                                        size: "xxs",
                                        color: "#ffffff",
                                        offsetBottom: "none"
                                    },
                                    {
                                        type: "text",
                                        text: game.game_name,
                                        weight: "bold",
                                        size: "sm",
                                        color: "#ffffff",
                                        wrap: true,
                                        margin: "sm"
                                    },
                                    {
                                        type: "text",
                                        text: OwnerData.language === "TH" ? "สถิติผู้เล่น" : OwnerData.language === "MM" ? "ကစားသမားစာရင်းဇယားများ" : "Player statistics",
                                        size: "xxs",
                                        color: "#d0d0d0",
                                        offsetBottom: "none",
                                        margin: "none"
                                    }
                                ],
                                justifyContent: "center",
                                paddingStart: "none"
                            }
                        ],
                        spacing: "md"
                    },
                    // Progress bar
                    {
                        type: "box",
                        layout: "vertical",
                        margin: "md",
                        spacing: "sm",
                        contents: [
                            {
                                type: "box",
                                layout: "vertical",
                                height: "20px",
                                backgroundColor: "#e0e0e0",
                                cornerRadius: "10px",
                                contents: [
                                    {
                                        type: "box",
                                        layout: "vertical",
                                        height: "100%",
                                        width: `${winRate}%`,
                                        background: {
                                            type: "linearGradient",
                                            angle: "90deg",
                                            startColor: "#ff9500",
                                            endColor: "#ffdd55"
                                        },
                                        cornerRadius: "10px",
                                        contents: [
                                            {
                                                type: "image",
                                                url: "https://lh3.googleusercontent.com/d/1DZ0JW_i96vOs9MAeBSK9ceSNVTqXdzqd",
                                                aspectMode: "cover",
                                                aspectRatio: "16:9",
                                                size: "full",
                                                position: "absolute",
                                                animated: true
                                            },
                                            {
                                                type: "text",
                                                text: `${winRate}%`,
                                                align: "center",
                                                gravity: "center",
                                                weight: "bold",
                                                color: "#000000",
                                                size: "sm"
                                            }
                                        ]
                                    }
                                ],
                                borderColor: "#ffffff",
                                borderWidth: "medium"
                            }
                        ]
                    },
                    // Stats row
                    {
                        type: "box",
                        layout: "horizontal",
                        spacing: "sm",
                        margin: "md",
                        contents: [
                            {
                                type: "box",
                                layout: "vertical",
                                contents: [
                                    { type: "text", text: OwnerData.language === "TH" ? "ชนะ" : OwnerData.language === "MM" ? "အနိုင်ရ" : "Win", size: "xs", color: "#dbdbdb" },
                                    { type: "text", text: `${winRate}%`, size: "sm", weight: "bold", color: "#ffffff", offsetTop: "xs" }
                                ]
                            },
                            {
                                type: "box",
                                layout: "vertical",
                                contents: [
                                    { type: "text", text: OwnerData.language === "TH" ? "ฟรีสปิน" : OwnerData.language === "MM" ? "အခမဲ့လှည့်ဖျား" : "Free spin", size: "xs", color: "#dbdbdb", align: "center" },
                                    { type: "text", text: `${spin}%`, size: "sm", weight: "bold", color: "#ffffff", align: "center", offsetTop: "xs" }
                                ]
                            },
                            {
                                type: "box",
                                layout: "vertical",
                                contents: [
                                    { type: "text", text: OwnerData.language === "TH" ? "คูณ" : OwnerData.language === "MM" ? "အမြှောက်" : "Multiply", size: "xs", color: "#dbdbdb", align: "end" },
                                    { type: "text", text: `x${multiple}`, size: "sm", weight: "bold", color: "#ffffff", align: "end", offsetTop: "xs" }
                                ]
                            }
                        ]
                    },
                    // Divider
                    {
                        type: "box",
                        layout: "vertical",
                        contents: [
                            {
                                type: "text",
                                text: "- - - - - - - - - - - - - - - - - - - - - -",
                                align: "center",
                                margin: "none", offsetTop: "none", offsetBottom: "none",
                                offsetStart: "none", offsetEnd: "none",
                                style: "italic", lineSpacing: "0px",
                                size: "sm", color: "#c1c1c1"
                            }
                        ],
                        spacing: "none", margin: "none", paddingAll: "none",
                        offsetTop: "none", offsetBottom: "none",
                        offsetStart: "none", offsetEnd: "none",
                        height: "15px"
                    },
                    // Footer icons
                    {
                        type: "box",
                        layout: "horizontal",
                        contents: [
                            {
                                type: "box", layout: "vertical",
                                contents: [{ type: "image", url: "https://lh3.googleusercontent.com/d/1GAGJP83NsVuu9p7YBdfQKaqdlqkPomCs", margin: "none", offsetTop: "xs", size: "md", aspectRatio: "16:9" }],
                                width: "40%", paddingAll: "none", margin: "none", spacing: "xs"
                            },
                            {
                                type: "box", layout: "vertical",
                                contents: [{ type: "image", url: buildImageUrl(OwnerData.img_icon, BASE_URL), size: "xxs" }],
                                justifyContent: "center", paddingAll: "none", spacing: "xs"
                            },
                            {
                                type: "box", layout: "vertical",
                                contents: [{ type: "image", url: "https://lh3.googleusercontent.com/d/1B94ODZai0bVDSZq003MygECVXMEE3mrG", size: "xxs", align: "end" }],
                                spacing: "xs", margin: "xs", justifyContent: "center", paddingAll: "none"
                            }
                        ],
                        spacing: "none", margin: "none", paddingAll: "none", offsetTop: "none"
                    }
                ],
                backgroundColor: game.hex_color,
                paddingTop: "xl", paddingBottom: "xs",
                paddingStart: "xxl", paddingEnd: "xxl",
                height: "215px"
            },
            styles: {
                body: { backgroundColor: game.hex_color },
                footer: { separator: false }
            }
        };
    });

    const first_card = createFirstCard(OwnerData, BASE_URL);
    return {
        type: "flex",
        altText: data?.altText || "---",
        contents: {
            type: "carousel",
            contents: [first_card, ...bubbles]
        }
    };
}
module.exports = { default: generateRandomNumberFlex };