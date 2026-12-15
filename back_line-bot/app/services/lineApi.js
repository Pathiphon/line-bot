// One place for calls to the LINE Messaging API.
// The timeout matters: without it a slow or unreachable LINE endpoint keeps the request
// (and its database connection and memory) open indefinitely.
const axios = require("axios");
const { assertSendable } = require("./lineLimits");

const line = axios.create({
    baseURL: "https://api.line.me/v2/bot/message",
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
});

const auth = (accessToken) => ({ headers: { Authorization: `Bearer ${accessToken}` } });
const list = (messages) => (Array.isArray(messages) ? messages : [messages]);

const replyMessage = (accessToken, replyToken, messages) =>
    line.post("/reply", { replyToken, messages: list(messages) }, auth(accessToken));

// axios says only "Request failed with status code 400"; LINE's answer says which field and why.
// The status text stays first so existing readers of the error still recognise the code.
const withLineReason = (err) => {
    const data = err.response && err.response.data;
    if (!data || !data.message) return err;
    const details = (data.details || []).map((d) => `${d.property ? d.property + ": " : ""}${d.message}`).join("; ");
    const out = new Error(`${err.message} · LINE: ${data.message}${details ? " · " + details : ""}`);
    out.response = err.response;
    return out;
};

// Checked against LINE's limits first, so a message LINE would refuse fails here with the reason.
const broadcastMessage = async (accessToken, messages) => {
    assertSendable(list(messages));
    try {
        return await line.post("/broadcast", { messages: list(messages) }, auth(accessToken));
    } catch (err) {
        throw withLineReason(err);
    }
};

module.exports = { replyMessage, broadcastMessage };
