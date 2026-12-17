const crypto = require('crypto');
const db = require("../models");
const owners = db.owners;
const line = db.line;
const owner_game_schedule = db.owner_game_schedule;
const {BASE_URL} = require("../config/urlimage.config.js");
const plans = require("../services/plans");
const channelCache = require("../services/channelCache");
const replyCache = require("../services/replyCache");
const planItems = require("../services/planItems");
const usageCounter = require("../services/usageCounter");
const { bkkClock } = require("../services/broadcastRepeat");
const { replyMessage } = require("../services/lineApi");
const { inTurn } = require("../services/inTurn");
const { tidy, hasEmoji } = require("../services/flexCard");
const { messageOf } = require("../services/keywordCards");

const { Op, col } = require("sequelize");
const { default: generateRandomFlex } = require('./function/game');
const { default: BuildFullURL } = require('./function/buildFullURL');
const { default: generateRandomNumberFlex } = require('./function/game_randomNumber');
const { default: PromotionFlex } = require('./function/promotion');

// LINE signs the exact request body with the channel secret (x-line-signature, base64 HMAC-SHA256).
// Compared in constant time; a missing body or header is simply not valid.
const verifyLineSignature = (rawBody, signature, channelSecret) => {
    if (!rawBody || typeof signature !== 'string' || !channelSecret) return false;
    const expected = crypto.createHmac('SHA256', channelSecret).update(rawBody).digest();
    const given = Buffer.from(signature, 'base64');
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
};

// Up to n different items in random order (what ORDER BY RAND() LIMIT n gave, without the query).
const pickRandom = (list, n) => {
    const a = [...list];
    const k = Math.min(n, a.length);
    for (let i = 0; i < k; i++) {
        const j = i + Math.floor(Math.random() * (a.length - i));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, k);
};

exports.webhookLine = async (req, res) => {
    try {
        const { webhookKey } = req.params;
        const signature = req.headers['x-line-signature'];

        // 1) หา LINE channel และข้อมูลลูกค้า (แคชไว้ในหน่วยความจำ 30 วินาที ดู services/channelCache.js)
        const cached = await channelCache.get(webhookKey);
        const lineChannel = cached && cached.line;

        if (!lineChannel) {
            return res.status(404).json({
                status: false,
                message: 'Channel not found',
            });
        }

        // 2) ดึง secret ของ channel นี้มา verify
        if (!verifyLineSignature(req.rawBody, signature, lineChannel.channel_secret)) {
            return res.status(401).json({
                status: false,
                message: 'Invalid signature',
            });
        }

        // 3) ตอบ 200 ให้ LINE ก่อน
        res.status(200).json({ status: true });

        const OwnerData = cached.owner;
        const events = Array.isArray(req.body?.events) ? req.body.events : [];
        const token = lineChannel.channel_access_token;

        // ลูกค้าถูกปิดใช้งาน หรือหมดอายุ (นับวันตามเวลาไทย): ตอบข้อความแจ้งครั้งเดียว
        // (ตอน LINE กด Verify webhook จะส่ง events ว่างมา จึงไม่มี replyToken)
        if (!OwnerData || plans.isExpired(OwnerData.subscription_expires_at)) {
            const replyEvent = events.find((e) => e.replyToken);
            if (replyEvent) {
                await replyMessage(token, replyEvent.replyToken, {
                    type: 'text',
                    text: OwnerData ? `API account has expired` : `Contact the administrator`,
                });
            }
            return;
        }

        const ctx = {
            token,
            OwnerData,
            ownerId: lineChannel.ownerId,
            planCode: String(OwnerData.subscription_status || '').trim(),
        };
        // LINE may send several events in one call: each one gets its own reply,
        // and one that fails does not stop the others.
        for (const event of events) {
            try {
                if (event.type === 'message' && event.message?.type === 'text') {
                    await replyToText(event, ctx);
                } else if (event.type === 'postback') {
                    await replyToPostback(event, ctx);
                }
            } catch (error) {
                console.error('******Webhook event error:', error.response?.data || error.message);
            }
        }
    } catch (error) {
        console.error('******Webhook error:', error.response?.data || error.message);

        if (!res.headersSent) {
            return res.status(500).json({
                status: false,
                message: 'Webhook error',
                error: error.response?.data || error.message,
            });
        }
    }
};

// A text message: BONUSTIME, PROMOTION, or one of the customer's keywords.
const replyToText = async (event, { token, OwnerData, ownerId, planCode }) => {
    // BONUSTIME and PROMOTION in any capitals or from a decorative keyboard, but not with emoji around them.
    const raw = event.message.text;
    const text = (hasEmoji(raw) ? raw.trim() : tidy(raw)).toUpperCase();
    if (text === 'BONUSTIME') {
        const flexMessage = await buildBonustimeFlex(BASE_URL, OwnerData, ownerId);
        usageCounter.add("num_bonustime", OwnerData.id);
        await replyMessage(token, event.replyToken, flexMessage);
        return;
    }
    // The customer's plan does not include this reply type (a limit of 0 in the plan).
    if (!(await plans.planAllows(planCode, text === 'PROMOTION' ? 'promotion' : 'keyword'))) return;

    if (text === 'PROMOTION') {
        const PromotionData = await planItems.cachedPromotions(OwnerData.id, planCode);
        if (PromotionData.length <= 0) {
            await replyMessage(token, event.replyToken, {
                type: 'text',
                text: OwnerData.language === "TH" ? "ติดตามโปรโมชั่นใหม่ๆเร็วๆนี้" : OwnerData.language === "MM" ? "မကြာခင်မှာ ထွက်ရှိလာမယ့် ပရိုမိုးရှင်းအသစ်တွေကို စောင့်မျှော်ပေးကြပါဦး!" : "Stay tuned for new promotions coming soon!",
            });
            return;
        }
        const flexMessage = PromotionFlex({
            items: PromotionData,
            OwnerData: OwnerData,
            data: { altText: "PROMOTION" },
            BASE_URL: BASE_URL,
        });
        usageCounter.add("num_promotion", OwnerData.id);
        await replyMessage(token, event.replyToken, flexMessage);
        return;
    }

    const data = await planItems.findKeyword(OwnerData.id, planCode, event.message.text);
    if (data) {
        usageCounter.add("num_keyword", OwnerData.id);
        await replyMessage(token, event.replyToken, messageOf(data));
    }
};

// A tap on a provider in the BONUSTIME menu: the games of that provider.
const replyToPostback = async (event, { token, OwnerData, ownerId, planCode }) => {
    const params = new URLSearchParams(event.postback?.data || '');
    const action = params.get('action');
    const providerId = params.get('providerId');
    if (action !== 'BONUSTIME' || !providerId) return;

    // The customer's setting for this provider; none when the customer has turned it off since
    // the menu was sent, and then there is nothing to show.
    const providerSettingData = (await replyCache.providerSettings(ownerId))
        .find((p) => String(p.providerId) === String(providerId));
    if (!providerSettingData || !providerSettingData.game_provider) return;
    const providerName = params.get('provider_name') || providerSettingData.game_provider.provider_name;

    if (await plans.planAllows(planCode, 'gameTime')) {
        // ช่วงเวลาเกมตั้งเป็นเวลาไทย จึงเทียบกับเวลาไทยเสมอ ไม่ว่าเครื่อง server จะตั้ง time zone ไหน
        const currentTime = bkkClock();
        // ชุดที่จบ 23:59 ใช้ได้จนหมดวัน จึงเทียบเวลาจบกับ 23:59:00 ตลอดนาทีสุดท้าย
        const endClock = currentTime > '23:59:00' ? '23:59:00' : currentTime;
        // เฉพาะช่วงเวลาที่อยู่ในจำนวนของแพ็ก ส่วนที่เกินเก็บไว้แต่ไม่ใช้
        const findOneGameTime = await planItems.findOpenGameTime(providerSettingData.id, planCode, {
            [Op.or]: [
                // ปกติ: start <= now <= end
                {
                    start_time: { [Op.lte]: currentTime },
                    end_time: { [Op.gte]: endClock },
                },
                // ข้ามคืน: now >= start หรือ now <= end
                {
                    start_time: { [Op.gt]: col('end_time') }, // slot ข้ามคืน
                    [Op.or]: [
                        { start_time: { [Op.lte]: currentTime } },
                        { end_time: { [Op.gte]: endClock } },
                    ],
                },
            ],
        });
        if (findOneGameTime) {
            const GameScheduleData = await owner_game_schedule.findAll({
                include: [
                    {
                        model: db.games,
                        as: "game",
                        attributes: ["game_name", "img_game", "hex_color"],
                    },
                ], where: { gameTimeId: findOneGameTime.id },
                order: [["order", "ASC"]],
            })

            if (GameScheduleData.length > 0) {
                const flexMessage = generateRandomFlex({
                    items: GameScheduleData,
                    data: {
                        img_provider: providerSettingData.game_provider.img_provider,
                        altText: `${findOneGameTime.name}`
                    },
                    BASE_URL: BASE_URL,
                    OwnerData: OwnerData
                });
                usageCounter.add("num_bonustime_game", OwnerData.id);
                await replyMessage(token, event.replyToken, flexMessage);
                return;
            }
        }

        // No game time now, or one whose games are all gone: the games the customer chose.
        const findAllGameSetting = await db.owner_game_setting.findAll({
            include: [
                {
                    model: db.games,
                    as: "game",
                    attributes: ["game_name", "img_game", "hex_color"],
                },
            ],
            where: {
                providerSettingId: providerSettingData.id,
            },
            order: [['order', 'ASC']],
        });
        if (findAllGameSetting.length > 0) {
            const flexMessage = generateRandomNumberFlex({
                items: findAllGameSetting,
                data: {
                    img_provider: providerSettingData.game_provider.img_provider,
                    altText: `BONUSTIME_${providerName.toUpperCase()}`
                },
                BASE_URL: BASE_URL,
                OwnerData: OwnerData,
                providerSettingData: providerSettingData,
                type: 1
            });
            usageCounter.add("num_bonustime_game", OwnerData.id);
            await replyMessage(token, event.replyToken, flexMessage);
            return
        }
    }

    // No game time and no chosen games: five of the provider's games at random.
    const gamesAllData = pickRandom(await replyCache.providerGames(providerSettingData.providerId), 5);
    const flexMessage = generateRandomNumberFlex({
        items: gamesAllData,
        data: {
            img_provider: providerSettingData.game_provider.img_provider,
            altText: `BONUSTIME_${providerName.toUpperCase()}`
        },
        BASE_URL: BASE_URL,
        OwnerData: OwnerData,
        providerSettingData: providerSettingData,
        type: 2
    });
    usageCounter.add("num_bonustime_game", OwnerData.id);
    await replyMessage(token, event.replyToken, flexMessage);
};

function generateID(length) {
    const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
}

// A channel belongs in one row: with two, each has its own webhook key and LINE only knows one of them.
const tokenTaken = async (token, exceptId = 0) =>
    !!String(token || "").trim() &&
    !!(await line.findOne({ attributes: ["id"], where: { channel_access_token: token, id: { [Op.ne]: exceptId } } }));
const refuseToken = (res) =>
    res.status(400).send({ status: 400, code: "TOKEN_TAKEN", message: "This access token is already used by another channel" });

exports.createOwnerLine = inTurn("line", async (req, res) => {
    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    if (await tokenTaken(req.body.channel_access_token)) return refuseToken(res);

    var data_owner = {
        channel_secret: req.body.channel_secret,
        account_name: req.body.account_name,
        channel_access_token: req.body.channel_access_token,
        ownerId: req.body.ownerId,
        webhook_key: generateID(20),
    };


    return await line
        .create(data_owner)
        .then(async (data) => {
            res.status(200).send({ status: true, id: data.id });
        })
        .catch((err) => {
            console.log(err);
            res.status(500).send({
                status: 500,
                message:
                    err.message || "Some error occurred while creating the camp.",
            });
        });

});

exports.updateOwnerLine = async (req, res) => {
    if (req.body == null) {
        res.status(400).send({
            message: "Content can not be empty!",
        });
        return;
    }

    var data_owner = {
        channel_secret: req.body.channel_secret,
        account_name: req.body.account_name,
        channel_access_token: req.body.channel_access_token,
        ownerId: req.body.ownerId,
    };

    // Only a token that changes is checked, so a row that already shares one can still be edited.
    const row = await line.findByPk(req.body.id, { attributes: ["id", "channel_access_token"] });
    if (!row) return res.status(404).send({ status: 404, message: "Channel not found" });
    if (row.channel_access_token !== data_owner.channel_access_token && (await tokenTaken(data_owner.channel_access_token, row.id))) {
        return refuseToken(res);
    }

    return line.update(data_owner, { where: { id: row.id } })
        .then(async () => {
            res.status(200).send({
                message: "OwnerLine was updated successfully."
            });
        })
        .catch((err) => {

            res.status(500).send({
                status: 500,
                message:
                    err.message || "Some error occurred while creating the Line.",
            });
        });

};
exports.deleteOwnerLine = (req, res) => {
    const id = req.params.id;

    line
        .destroy({
            where: { id: id },
        })
        .then(() => {
            res.status(200).send({
                message: "Provider was deleted successfully!",
            });
        })
        .catch((err) => {
            res.status(500).send({
                status: 500,
                message: "Could not delete Provider",
            });
        });
};

exports.getAllOwnerLine = async (req, res) => {
    line
        .findAll(
            {
                include: [
                    {
                        model: owners,
                        as: "owner",
                        attributes: ["id", "name", "img_logo", "img_icon"],
                    },
                ],
            },
        )
        .then((data) => {
            // The whole address to paste in LINE Developers. Built here from PUBLIC_URL: the panel
            // calls the API on its own domain ("/"), so it has no domain of its own to add.
            res.send(data.map((row) => ({
                ...row.toJSON(),
                webhook_url: `${BASE_URL}/api/line/webhook/${row.webhook_key}`,
            })));
        })
        .catch((err) => {
            res.status(500).send({
                status: 500,
                message: err.message || "Some error occurred while retrieving User.",
            });
        });
};

const buildImageUrl = (imgPath, baseUrl) => {
    // แปลง backslash เป็น forward slash
    const normalized = imgPath.replace(/\\/g, '/');
    return `${baseUrl}/${normalized}`;
};

const buildProviderBox = (provider, baseUrl) => {
    const label = `BONUSTIME_${provider.game_provider.provider_name.toUpperCase()}`;

    return {
        type: 'box',
        layout: 'horizontal',
        contents: [
            {
                type: 'box',
                layout: 'vertical',
                contents: [
                    {
                        type: 'box',
                        layout: 'vertical',
                        contents: [
                            {
                                type: 'image',
                                url: buildImageUrl(provider.game_provider.img_provider, baseUrl),
                                // action: {
                                //     type: 'message',
                                //     label: label,
                                //     text: label,
                                // },
                                action: {
                                    type: 'postback',
                                    label: provider.game_provider.provider_name,
                                    data: `action=BONUSTIME&providerId=${provider.game_provider.id}&provider_name=${provider.game_provider.provider_name}`,
                                    displayText: label,
                                },
                            },
                        ],
                        cornerRadius: 'xl',
                        borderWidth: 'none',
                    },
                ],
                paddingAll: 'sm',
                cornerRadius: 'none',
            },
        ],
        cornerRadius: 'none',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingAll: 'sm',
    };
};

const chunkArray = (arr, size) => {
    const result = [];
    for (let i = 0; i < arr.length; i += size) {
        result.push(arr.slice(i, i + size));
    }
    return result;
};

const buildEmptyBox = () => ({
    type: 'box',
    layout: 'horizontal',
    contents: [
        {
            type: 'box',
            layout: 'vertical',
            contents: [],
            paddingAll: 'sm',
            cornerRadius: 'none',
        },
    ],
    cornerRadius: 'none',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingAll: 'sm',
});

const buildRowBox = (providersInRow, baseUrl) => {
    const boxes = providersInRow.map((p) => buildProviderBox(p, baseUrl));
    // เติมช่องว่างให้ครบ 3
    while (boxes.length < 3) {
        boxes.push(buildEmptyBox());
    }
    return {
        type: 'box',
        layout: 'horizontal',
        contents: boxes,
    };
};

const buildBubble = (rows, OwnerData) => ({
    type: 'bubble',
    header: {
        type: 'box',
        layout: 'horizontal',
        contents: [
            {
                type: 'box',
                layout: 'vertical',
                contents: [
                    {
                        type: 'image',
                        url: buildImageUrl(OwnerData.img_logo, BASE_URL),
                        margin: 'none',
                        align: 'start',
                        size: 'xxs',
                    },
                ],
                width: '30%',
                justifyContent: 'center',
            },
            {
                type: 'box',
                layout: 'horizontal',
                contents: [
                    {
                        type: 'image',
                        url: buildImageUrl(OwnerData.buttonLogin.img_button, BASE_URL),
                        margin: 'xs',
                        align: 'center',
                        size: 'full',
                        aspectMode: 'fit',
                        action: { type: 'uri', label: 'action', uri: BuildFullURL(OwnerData.url_login) },
                        gravity: 'center',
                        animated: true,
                    },
                    {
                        type: 'image',
                        url: buildImageUrl(OwnerData.buttonRegis.img_button, BASE_URL),
                        margin: 'xs',
                        align: 'center',
                        size: 'full',
                        aspectMode: 'fit',
                        action: { type: 'uri', label: 'action', uri: BuildFullURL(OwnerData.url_register) },
                        gravity: 'center',
                        animated: true,
                    },
                ],
                width: '70%',
                height: '50px',
                offsetEnd: '10px',
            },
        ],
        backgroundColor: OwnerData.theme_color,
        paddingStart: '15px',
        paddingTop: '0px',
        paddingBottom: '0px',
        paddingEnd: '0px',
    },
    body: {
        type: 'box',
        layout: 'vertical',
        contents: rows,
        backgroundColor: OwnerData.theme_color,
        paddingAll: '5px',
        cornerRadius: 'none',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: {
            type: 'linearGradient',
            angle: '0deg',
            startColor: OwnerData.theme_color,
            endColor: OwnerData.theme_color,
        },
    },
});

const buildBonustimeFlex = async (baseUrl, OwnerData, ownerId) => {
    // The customer's active providers in their order (kept briefly in services/replyCache.js).
    const providers = await replyCache.providerSettings(ownerId);

    // แบ่ง providers เป็นกลุ่มละ 3 (แต่ละแถว)
    const allRows = chunkArray(providers, 3).map((chunk) => buildRowBox(chunk, baseUrl));

    // แบ่ง rows เป็นกลุ่มละ 4 (แต่ละ bubble card)
    const bubbleGroups = chunkArray(allRows, 4);

    const bubbles = bubbleGroups.map((rows) => buildBubble(rows, OwnerData));

    return {
        type: 'flex',
        altText: 'BONUSTIME',
        contents: {
            type: 'carousel',
            contents: bubbles,
        },
    };
};
