const cron = require("node-cron");
const { Op } = require("sequelize");
const db = require("../models");
const { BASE_URL } = require("../config/urlimage.config.js");
const { broadcastMessage } = require("../services/lineApi");
const planItems = require("../services/planItems");
const broadcastQuota = require("../services/broadcastQuota");
const keywordCards = require("../services/keywordCards");
const { default: PromotionFlex } = require("./function/promotion");
const { default: generateRandomFlex } = require("./function/game.js");
const { default: buildGameSetFlex, withoutFirstCard } = require("./function/game_set.js");
const { LATE_LIMIT_MS, MISSED, runAfterDue, pastUntil } = require("../services/broadcastRepeat");

// ─── helpers (เหมือนใน controller) ──────────────────────────────────────────

const buildImageUrl = (imgPath, baseUrl) => {
    const normalized = imgPath.replace(/\\/g, "/");
    return `${baseUrl}/${normalized}`;
};


// ─── core function ────────────────────────────────────────────────────────────

const processBroadcast = async (broadcastRecord) => {
    const {id: broadcastId, lineId, ownerId, name } = broadcastRecord;

    // 1-3. channel_access_token, OwnerData (ใช้สำหรับ PromotionFlex / generateRandomFlex) และ
    // broadcast_items ไม่ขึ้นต่อกัน จึงดึงพร้อมกัน
    const [lineData, OwnerData, broadcastItemData] = await Promise.all([
    db.line.findOne({
        where: { id: lineId },
        attributes: ["id", "channel_access_token"],
    }),
    db.owners.findOne({
        attributes: [
            "id", "img_logo", "img_icon", "img_firstcard",
            "header_txt", "contant_txt", "url_login", "url_register",
            "theme_color", "language", "subscription_status", "subscription_expires_at",
        ],
        where: { id: ownerId, status: 0 },
        include: [
            { model: db.button, as: "buttonLogin" },
            { model: db.button, as: "buttonRegis" },
        ],
    }),
    // broadcast_items: เรียง order ASC และใช้แค่ตัวแรก เหมือน controller เดิม
    db.broadcast_items.findAll({
        where: { broadcastId:broadcastId },
        order: [["order", "ASC"]],
        limit: 1,
    }),
    ]);
    if (!lineData?.channel_access_token) {
        throw new Error(`No channel_access_token for lineId=${lineId}`);
    }

    if (!broadcastItemData?.length) {
        throw new Error(`No broadcast_items for broadcastId=${broadcastId}`);
    }

    const msg = broadcastItemData[0];
    // Content the customer's plan no longer covers, or a deleted keyword, stays saved but is not sent.
    const planCode = String(OwnerData?.subscription_status || "").trim();
    const overPlan = (await broadcastQuota.contentCheck(ownerId, planCode))(msg);
    if (overPlan) throw new Error(overPlan);
    let broadcastItemDataToLine = [];

    switch (msg.type) {
        case "text":
            broadcastItemDataToLine.push({ type: "text", text: `${msg.text_message}` });
            break;

        case "promotion": {
            const PromotionData = await planItems.openPromotions(ownerId, planCode);
            broadcastItemDataToLine.push(
                PromotionFlex({
                    items: PromotionData,
                    OwnerData,
                    data: { altText: name },
                    BASE_URL,
                })
            );
            break;
        }

        case "gameTime": {
            const GameScheduleData = await db.owner_game_schedule.findAll({
                include: [
                    {
                        model: db.games,
                        as: "game",
                        attributes: ["game_name", "img_game", "hex_color"],
                        include: [
                            {
                                model: db.game_providers,
                                as: "game_provider",
                                attributes: ["img_provider", "provider_name"],
                            },
                        ],
                    },
                ],
                where: { gameTimeId: msg.gameTimeId },
                order: [["order", "ASC"]],
            });
            if (GameScheduleData.length > 0) {
                const gameFlex =
                    generateRandomFlex({
                        items: GameScheduleData,
                        data: {
                            img_provider: GameScheduleData[0].game.game_provider.img_provider,
                            // altText: `BONUSTIME_${(
                            //     GameScheduleData[0].game.game_provider.provider_name ?? ""
                            // ).toUpperCase()}`,
                            altText: name ?? "",
                        },
                        BASE_URL,
                        OwnerData,
                    });
                // The "show first card" switch: off leaves out the first card only.
                broadcastItemDataToLine.push(msg.first_card === false ? withoutFirstCard(gameFlex) : gameFlex);
            }
            break;
        }

        case "gameSet":
            broadcastItemDataToLine.push(
                await buildGameSetFlex({ gameSetId: msg.gameSetId, ownerId, OwnerData, BASE_URL, altText: name ?? "", firstCard: msg.first_card !== false })
            );
            break;

        case "keyword":
            broadcastItemDataToLine.push(await keywordCards.broadcastOf(msg.keywordId, ownerId, name));
            break;

        case "image":
            broadcastItemDataToLine.push({
                type: "flex",
                altText: name??"",
                contents: {
                    type: "bubble",
                    hero: {
                        type: "image",
                        url: buildImageUrl(msg.img_message, BASE_URL),
                        size: "full",
                        aspectRatio: "1:1",
                        aspectMode: "cover",
                    },
                },
            });
            break;

        default:
            throw new Error(`Unsupported message type: ${msg.type}`);
    }

    // 4. ส่ง broadcast ไปยัง LINE
    await broadcastMessage(lineData.channel_access_token, broadcastItemDataToLine);
};

// ─── daily broadcasts ─────────────────────────────────────────────────────────

// One run of a daily broadcast. The record is moved on to its next run *before* sending, and only
// when it still holds the run we read: a second tick, or a slow send, can never send the same run twice.
// blockedBy: why the plan does not let it go out (services/broadcastQuota.js), or undefined. The run is
// then recorded as not sent and the broadcast keeps its place, so it goes on by itself after a renewal.
const processDaily = async (rec, now, blockedBy) => {
    const due = new Date(rec.scheduled_at);

    // The last allowed day was moved earlier than this run: the broadcast has ended.
    if (pastUntil(due, rec.repeat_until)) {
        await db.broadcast.update({ status: 0 }, { where: { id: rec.id, status: 1 } });
        return;
    }

    const next = runAfterDue(due, now);
    const ended = pastUntil(next, rec.repeat_until);
    const [claimed] = await db.broadcast.update(
        ended ? { scheduled_at: next, status: 0 } : { scheduled_at: next },
        { where: { id: rec.id, status: 1, paused: false, scheduled_at: rec.scheduled_at } }
    );
    if (!claimed) return;

    let status = 0;
    let error = null;
    if (now.getTime() - due.getTime() > LATE_LIMIT_MS) {
        // The server was not running at the time. A late promotion is worse than none: skip it.
        status = 2;
        error = MISSED;
    } else if (blockedBy) {
        status = 2;
        error = blockedBy;
    } else {
        try {
            await processBroadcast(rec);
        } catch (err) {
            status = 2;
            error = String(err.message || err).slice(0, 250);
        }
    }

    const ranAt = new Date();
    await db.broadcast_runs.create({ broadcastId: rec.id, ran_at: ranAt, status, error });
    await db.broadcast.update(
        {
            run_count: db.Sequelize.literal("run_count + 1"),
            last_run_at: ranAt,
            last_run_status: status,
            last_run_error: error,
        },
        { where: { id: rec.id } }
    );
    console.log(`[BroadcastScheduler] ${status === 0 ? "✅" : "❌"} Daily broadcast id=${rec.id} ${error || "sent"}; next ${ended ? "none (ended)" : next.toISOString()}`);
};

// ─── cron job: ทุก 1 นาที ─────────────────────────────────────────────────────

// How many broadcasts are sent at the same time. Many customers often pick the same minute (20:00);
// without a limit they would all queue on the database pool at once, ahead of the webhook.
const CONCURRENCY = 10;
const eachLimited = async (items, limit, fn) => {
    let next = 0;
    const worker = async () => {
        while (next < items.length) {
            const item = items[next++];
            await fn(item);
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
};

// A tick still sending when the next minute starts: the next tick is skipped. (Each send is claimed
// first, so an overlap could not send twice anyway; this only saves the duplicate work.)
let running = false;

cron.schedule("* * * * *", async () => {
// cron.schedule("*/10 * * * * *", async () => {
    if (running) {
        console.log("[BroadcastScheduler] Previous run still busy, skipping this minute.");
        return;
    }
    running = true;

    try {
        const now = new Date();

        // หา broadcasts ที่ status=1 และ scheduled_at ถึงเวลาแล้ว (ข้ามรายการส่งทุกวันที่หยุดชั่วคราว)
        const pendingBroadcasts = await db.broadcast.findAll({
            where: {
                status: 1,
                paused: false,
                scheduled_at: { [Op.lte]: now }, // scheduled_at <= ตอนนี้
            },
        });

        if (!pendingBroadcasts.length) return;

        console.log(`[BroadcastScheduler] Found ${pendingBroadcasts.length} broadcast(s) to send.`);

        // Read once, before any is claimed: a broadcast sent in this minute still counts as taking its slot.
        const blocked = await broadcastQuota.blocked(pendingBroadcasts.map((b) => b.ownerId));

        // ประมวลผลแต่ละ broadcast แยกกัน (ไม่ให้ error ของอันนึงหยุดอันอื่น)
        await eachLimited(pendingBroadcasts, CONCURRENCY, async (broadcastRecord) => {
            try {
                if (broadcastRecord.repeat_mode === "daily") {
                    try {
                        await processDaily(broadcastRecord, now, blocked.get(broadcastRecord.id));
                    } catch (err) {
                        console.error(`[BroadcastScheduler] ❌ Daily broadcast id=${broadcastRecord.id}:`, err.message);
                    }
                    return;
                }
                // Claim it first (waiting → sent): another tick, a second server or an edit cannot take
                // it any more. Only the row still waiting at the time read above is claimed.
                const [claimed] = await db.broadcast.update(
                    { status: 0 },
                    { where: { id: broadcastRecord.id, status: 1, scheduled_at: broadcastRecord.scheduled_at } }
                );
                if (!claimed) return;
                try {
                    const blockedBy = blocked.get(broadcastRecord.id);
                    if (blockedBy) throw new Error(blockedBy);
                    await processBroadcast(broadcastRecord);
                    console.log(`[BroadcastScheduler] ✅ Broadcast id=${broadcastRecord.id} sent.`);
                } catch (err) {
                    // ส่งไม่สำเร็จ → อัปเดต status=2, เก็บ error
                    await db.broadcast.update(
                        { status: 2, error: err.message },
                        { where: { id: broadcastRecord.id } }
                    );
                    console.error(
                        `[BroadcastScheduler] ❌ Broadcast id=${broadcastRecord.id} failed:`,
                        err.message
                    );
                }
            } catch (err) {
                // One broadcast's error never stops the others.
                console.error(`[BroadcastScheduler] ❌ Broadcast id=${broadcastRecord.id}:`, err.message);
            }
        });
    } catch (err) {
        console.error("[BroadcastScheduler] Fatal error:", err.message);
    } finally {
        running = false;
    }
});

console.log("[BroadcastScheduler] Cron job started — checking every minute.");