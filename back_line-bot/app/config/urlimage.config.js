const { required } = require("./env");

// The public https address of this server, from PUBLIC_URL in back_line-bot/.env.
// LINE loads every image in a Flex message from it, so it must be reachable from the internet
// over https (a tunnel such as cloudflared while testing on this machine). No trailing slash.
module.exports = {
    BASE_URL: required("PUBLIC_URL").replace(/\/+$/, ""),
};
