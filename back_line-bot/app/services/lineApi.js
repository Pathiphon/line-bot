// One place for calls to the LINE Messaging API.
// The timeout matters: without it a slow or unreachable LINE endpoint keeps the request
// (and its database connection and memory) open indefinitely.
const axios = require("axios");

const line = axios.create({
    baseURL: "https://api.line.me/v2/bot/message",
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
});

const auth = (accessToken) => ({ headers: { Authorization: `Bearer ${accessToken}` } });
const list = (messages) => (Array.isArray(messages) ? messages : [messages]);

const replyMessage = (accessToken, replyToken, messages) =>
    line.post("/reply", { replyToken, messages: list(messages) }, auth(accessToken));

const broadcastMessage = (accessToken, messages) =>
    line.post("/broadcast", { messages: list(messages) }, auth(accessToken));

module.exports = { replyMessage, broadcastMessage };
