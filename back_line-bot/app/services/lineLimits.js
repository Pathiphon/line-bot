// LINE Messaging API limits that a broadcast can break, checked before the request goes out so the
// owner reads which card and what to fix instead of LINE's bare "400". LINE does not download images
// when it accepts a message: picture count and file size never make a send fail; these limits do.
// https://developers.line.biz/en/reference/messaging-api/#message-objects

const LIMITS = {
    messages: 5, // per request
    text: 5000, // text message
    altText: 400, // flex alt text
    flexBytes: 50 * 1024, // one flex message's contents
    bubbleBytes: 30 * 1024, // one bubble
    bubbles: 12, // cards in a carousel
    actionText: 300, // the text a message action sends
    uri: 1000, // uri action
    imageUrl: 2000, // image component url
};

// How many promotion cards a message carries: the plan cap (Pro: 10), under the carousel's 12.
const PROMOTION_CARDS = 10;

const PREFIX = "LINE_LIMIT: ";
const bytes = (v) => Buffer.byteLength(JSON.stringify(v), "utf8");
const kb = (n) => `${Math.ceil(n / 1024)}KB`;
const len = (s) => [...String(s ?? "")].length; // characters as people count them, not UTF-16 units

// Every action and image inside one bubble.
const walk = (node, visit) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((n) => walk(n, visit));
    visit(node);
    for (const v of Object.values(node)) if (v && typeof v === "object") walk(v, visit);
};

const checkBubble = (bubble, where, out) => {
    if (bytes(bubble) > LIMITS.bubbleBytes) out.push(`${where}ใหญ่ ${kb(bytes(bubble))} (LINE รับการ์ดละไม่เกิน 30KB)`);
    walk(bubble, (n) => {
        if (n.type === "image" && typeof n.url === "string") {
            if (!/^https:\/\//i.test(n.url)) out.push(`${where}ลิงก์รูปต้องขึ้นต้นด้วย https://`);
            else if (n.url.length > LIMITS.imageUrl) out.push(`${where}ลิงก์รูปยาวเกิน ${LIMITS.imageUrl} ตัวอักษร`);
        }
        const a = n.action;
        if (!a || typeof a !== "object") return;
        if (a.type === "message") {
            const t = String(a.text ?? "").trim();
            if (!t) out.push(`${where}ข้อความบนปุ่มว่าง`);
            else if (len(a.text) > LIMITS.actionText) out.push(`${where}ข้อความบนปุ่มยาว ${len(a.text)} ตัวอักษร (LINE รับไม่เกิน ${LIMITS.actionText})`);
        } else if (a.type === "uri") {
            const u = String(a.uri ?? "");
            if (!/^(https?:\/\/|line:\/\/|tel:)/i.test(u)) out.push(`${where}ลิงก์ของปุ่มไม่ถูกต้อง`);
            else if (u.length > LIMITS.uri) out.push(`${where}ลิงก์ของปุ่มยาวเกิน ${LIMITS.uri} ตัวอักษร`);
        }
    });
};

// Problems in Thai, one per broken limit; empty when the messages can go.
const checkMessages = (messages) => {
    const list = Array.isArray(messages) ? messages : [messages];
    const out = [];
    if (!list.length) out.push("ไม่มีข้อความให้ส่ง");
    if (list.length > LIMITS.messages) out.push(`ส่งได้ครั้งละไม่เกิน ${LIMITS.messages} ข้อความ`);
    list.forEach((m) => {
        if (!m) return;
        if (m.type === "text") {
            if (!String(m.text ?? "").trim()) out.push("ข้อความว่าง");
            else if (len(m.text) > LIMITS.text) out.push(`ข้อความยาว ${len(m.text)} ตัวอักษร (LINE รับไม่เกิน ${LIMITS.text})`);
            return;
        }
        if (m.type !== "flex") return;
        if (!String(m.altText ?? "").trim()) out.push("หัวข้อแจ้งเตือนว่าง");
        else if (len(m.altText) > LIMITS.altText) out.push(`หัวข้อแจ้งเตือนยาวเกิน ${LIMITS.altText} ตัวอักษร`);
        const c = m.contents || {};
        if (bytes(c) > LIMITS.flexBytes) out.push(`ข้อความทั้งชุดใหญ่ ${kb(bytes(c))} (LINE รับไม่เกิน 50KB)`);
        if (c.type === "carousel") {
            const cards = c.contents || [];
            if (!cards.length) out.push("ไม่มีการ์ดให้ส่ง");
            if (cards.length > LIMITS.bubbles) out.push(`มี ${cards.length} การ์ด (LINE รับไม่เกิน ${LIMITS.bubbles})`);
            cards.forEach((b, i) => checkBubble(b, `การ์ดที่ ${i + 1}: `, out));
        } else {
            checkBubble(c, "", out);
        }
    });
    return [...new Set(out)];
};

class LineLimitError extends Error {
    constructor(problems) {
        // Stored as the run's error (250 characters): the first few problems carry the point.
        super(PREFIX + problems.slice(0, 3).join(" · ") + (problems.length > 3 ? ` · และอีก ${problems.length - 3} ข้อ` : ""));
        this.code = "LINE_LIMIT";
        this.problems = problems;
        this.status = 400;
    }
}

const assertSendable = (messages) => {
    const problems = checkMessages(messages);
    if (problems.length) throw new LineLimitError(problems);
};

module.exports = { LIMITS, PROMOTION_CARDS, checkMessages, assertSendable, LineLimitError };
