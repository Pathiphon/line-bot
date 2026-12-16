// The starter card templates. Sample texts and pictures are only shown in the panel: the customer
// replaces them, and a part left empty is not sent. Pictures named "sample:..." live in the panel
// (front_line-bot/public/card-samples). Greys are see-through, so they follow any card colour.
const flex = require("../../app/services/flexCard");

const BG = "#1d2b4f";
const BTN = "#ffb020";
const FG = "#ffffff";
const DIM = "#c5cad5";
const SOFT = "#ffffff1a";
const LINE = "#47536f";
const ON = "#111111";

const T = (text, p = {}) => ({ type: "text", text, wrap: true, ...p });
const B = (layout, contents, p = {}) => ({ type: "box", layout, contents: contents.filter(Boolean), ...p });
const go = { uri: (v) => ({ type: "uri", uri: "https://" + v }), msg: (v) => ({ type: "message", text: v }), copy: (v) => ({ type: "clipboard", clipboardText: v }), tel: (v) => ({ type: "uri", uri: "tel:" + v }) };
const btn = (label, action, main) =>
    B("vertical", [T(label, { size: "15px", weight: "bold", align: "center", color: main ? ON : FG, wrap: false })], {
        height: "44px", justifyContent: "center", paddingStart: "12px", paddingEnd: "12px", cornerRadius: "10px", backgroundColor: main ? BTN : SOFT, action,
    });
// The first button carries the colour; any the customer adds after it are quiet.
const btns = (list, margin = "18px", main = true) => B("vertical", list.map(([l, a], i) => btn(l, a, main && i === 0)), { spacing: "8px", margin });
const pic = (name, aspectRatio) => ({ type: "image", url: "sample:" + name, size: "full", aspectRatio, aspectMode: "cover" });
const bubble = (hero, body, { size = "mega", footer } = {}) => ({
    type: "bubble",
    size,
    ...(hero ? { hero } : {}),
    body: B("vertical", body, { paddingAll: "18px", backgroundColor: BG }),
    ...(footer ? { footer: B("vertical", [footer], { paddingAll: "18px", paddingTop: "0px", backgroundColor: BG }) } : {}),
});
const head = (t, p = {}) => T(t, { size: "18px", weight: "bold", color: FG, ...p });
const note = (t, p = {}) => T(t, { size: "14px", color: DIM, margin: "6px", ...p });

const menuItem = (label) =>
    B("horizontal", [T(label, { size: "15px", weight: "bold", color: FG, wrap: false }), T("›", { size: "18px", color: DIM, flex: 0, margin: "8px", wrap: false })], {
        backgroundColor: SOFT, cornerRadius: "10px", paddingStart: "14px", paddingEnd: "14px", height: "46px", alignItems: "center", action: go.msg(label),
    });
const step = (text, i) =>
    B("horizontal", [
        B("vertical", [T(String(i + 1), { size: "13px", weight: "bold", align: "center", color: ON, wrap: false })], { width: "24px", height: "24px", cornerRadius: "12px", backgroundColor: BTN, justifyContent: "center" }),
        T(text, { size: "15px", color: FG, flex: 1, margin: "12px" }),
    ]);
const row = ([k, v]) => [
    { type: "separator", color: LINE },
    B("horizontal", [T(k, { size: "14px", color: DIM, flex: 4 }), T(v, { size: "14px", weight: "bold", color: FG, flex: 5, align: "end", margin: "10px" })], { paddingTop: "10px", paddingBottom: "10px" }),
];
const slide = ([img, title, body, label, uri]) =>
    bubble(pic(img, "16:9"), [head(title, { size: "16px" }), note(body, { size: "13px", margin: "4px" })], { size: "kilo", footer: btn(label, go.uri(uri), true) });

// [name, one line about it, the card, names and limits of its parts in reading order]
const MORE = { label: "ปุ่ม", many: true, min: 0, max: 3, start: 1 };
const TITLE = { label: "หัวข้อ", max: 60, opt: false };
const BODY = (max = 300, label = "รายละเอียด") => ({ label, max, opt: true });
const LIST = [
    ["รูปกับรายละเอียด", "ประกาศ แนะนำบริการ",
        bubble(pic("shop.svg", "16:9"), [head("ย้ายสำนักงานใหม่"), note("ตั้งแต่วันจันทร์นี้ พบกันที่สาขาใหม่ใจกลางเมือง"), btns([["ดูแผนที่", go.uri("www.example.com/map")], ["ติดต่อแอดมิน", go.msg("ติดต่อ")]])]),
        [{ label: "รูป", opt: true }, TITLE, BODY(), MORE]],
    ["แบนเนอร์", "รูปเต็มใบ มีปุ่มด้านล่าง",
        bubble(pic("gift.svg", "1:1"), [btns([["ดูรายละเอียด", go.uri("www.example.com")], ["ติดต่อแอดมิน", go.msg("ติดต่อ")]], "0px")]),
        [{ label: "รูป", opt: false }, MORE]],
    ["เมนู", "รวมทุกเรื่องให้กดเลือก",
        bubble(null, [head("เมนูหลัก"), note("กดเรื่องที่ต้องการได้เลย"), B("vertical", ["ฝากเงิน", "วิธีสมัคร", "ติดต่อแอดมิน"].map(menuItem), { spacing: "8px", margin: "16px" })]),
        [TITLE, BODY(120), { label: "ปุ่มในเมนู", many: true, min: 1, max: 8, start: 3 }]],
    ["บัญชีรับโอน", "มีปุ่มคัดลอกเลขบัญชีให้",
        bubble(null, [
            head("โอนเงินมาที่บัญชีนี้"),
            B("vertical", [T("ธนาคารตัวอย่าง", { size: "14px", color: DIM }), T("123-4-56789-0", { size: "24px", weight: "bold", color: FG, margin: "2px", wrap: false }), T("บริษัท ตัวอย่าง จำกัด", { size: "14px", color: FG, margin: "2px" })], { backgroundColor: SOFT, cornerRadius: "12px", paddingAll: "14px", margin: "14px" }),
            B("vertical", [btn("คัดลอกเลขบัญชี", go.copy("1234567890"), true)], { margin: "12px" }),
            note("โอนแล้วส่งสลิปในแชทนี้ได้เลย", { margin: "12px" }),
        ]),
        [TITLE, { label: "ธนาคาร", max: 40, opt: false }, { label: "เลขบัญชี", max: 20, opt: false }, { label: "ชื่อบัญชี", max: 60, opt: false }, { label: "ปุ่มคัดลอก", on: false, many: false }, BODY(200, "หมายเหตุ")]],
    ["ขั้นตอน", "วิธีสมัคร วิธีฝาก ทีละข้อ",
        bubble(null, [head("วิธีสมัครสมาชิก"), B("vertical", ["กดปุ่มสมัครด้านล่าง", "กรอกเบอร์โทรและตั้งรหัสผ่าน", "กลับมาแจ้งแอดมินในแชทนี้"].map(step), { spacing: "12px", margin: "16px" }), btns([["สมัครสมาชิก", go.uri("www.example.com/register")], ["ติดต่อแอดมิน", go.msg("ติดต่อ")]])]),
        [TITLE, { label: "ขั้นตอน", many: true, min: 1, max: 8, start: 3, inner: [{ label: "สิ่งที่ต้องทำ", max: 120, opt: false }] }, MORE]],
    ["ติดต่อเรา", "รูป ชื่อ เวลาตอบ และช่องทาง",
        bubble(null, [
            B("vertical", [B("vertical", [pic("face.svg", "1:1")], { width: "76px", height: "76px", cornerRadius: "38px" })], { alignItems: "center" }),
            head("แอดมินฝ่ายบริการ", { align: "center", margin: "12px" }), note("ตอบทุกวัน 09:00 ถึง 24:00", { align: "center", margin: "2px" }),
            btns([["โทรหาเรา", go.tel("020000000")], ["เปิดเว็บไซต์", go.uri("www.example.com")]]),
        ]),
        [{ label: "รูปหรือโลโก้", opt: true }, { label: "ชื่อ", max: 40, opt: false }, BODY(120, "เวลาตอบ หรือคำอธิบาย"), { label: "ช่องทางติดต่อ", many: true, min: 1, max: 4, start: 2 }]],
    ["ตารางข้อมูล", "เวลาทำการ อัตรา ยอดขั้นต่ำ",
        bubble(null, [head("เวลาทำการ"), B("vertical", [["จันทร์ ถึง ศุกร์", "09:00 – 22:00"], ["เสาร์ อาทิตย์", "10:00 – 20:00"], ["วันหยุด", "ปิดทำการ"]].flatMap(row), { margin: "12px" }), note("ติดต่อนอกเวลาได้ทางแชทนี้", { size: "13px" }), btns([["ติดต่อแอดมิน", go.msg("ติดต่อ")], ["เปิดเว็บไซต์", go.uri("www.example.com")]])]),
        [TITLE, { label: "รายการ", many: true, min: 1, max: 10, start: 3, inner: [{ label: "รายการ", max: 40, opt: false }, { label: "ข้อมูล", max: 60, opt: false }] }, BODY(200, "หมายเหตุ"), MORE]],
    ["การ์ดเลื่อนข้าง", "หลายเรื่องในครั้งเดียว 2 ถึง 10 ใบ",
        { type: "carousel", contents: [["shop.svg", "สาขาในเมือง", "ใกล้สถานีรถไฟ", "ดูแผนที่", "www.example.com/a"], ["phone.svg", "บริการออนไลน์", "ทำรายการได้ทุกที่", "เริ่มใช้งาน", "www.example.com/b"], ["gift.svg", "สะสมคะแนน", "ดูของรางวัลทั้งหมด", "ดูของรางวัล", "www.example.com/c"]].map(slide) },
        [{ label: "การ์ด", many: true, min: 2, max: 10, start: 2, inner: [{ label: "รูป", opt: true }, { label: "หัวข้อ", max: 60, opt: false }, { label: "รายละเอียด", max: 160, opt: true }, { label: "ปุ่ม", max: 30, opt: true }] }]],
];

module.exports = LIST.map(([name, detail, doc, names]) => {
    const marks = flex.guess(doc);
    const parts = flex.partsOf(doc);
    if (parts.length !== names.length) throw new Error(`card template ${name}: ${parts.length} parts, ${names.length} names`);
    parts.forEach((p, i) => {
        const { inner, ...mark } = names[i];
        Object.assign(marks[p.key], mark);
        (p.inner || []).filter((q) => q.kind !== "number").forEach((q, k) => {
            Object.assign(marks[q.key], { on: marks[p.key].on !== false }, (inner || [])[k]);
        });
    });
    // The copy button always copies the account number the customer typed.
    const no = parts.find((p) => marks[p.key].label === "เลขบัญชี");
    const copy = parts.find((p) => marks[p.key].label === "ปุ่มคัดลอก");
    if (no && copy) {
        const key = copy.inner ? copy.inner[0].key : copy.key;
        Object.assign(marks[key], { on: false, from: no.key });
    }
    const colors = Object.fromEntries(
        flex.colorsOf(doc).map((c) => [c.hex, c.hex === BG ? { on: true, label: "พื้นการ์ด", btn: false, theme: true } : { on: c.hex === BTN, label: "ปุ่ม", btn: true }])
    );
    return { name, detail, card: { doc, marks, colors } };
});
