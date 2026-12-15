
function buildFullUrl(url) {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://')) return url; // ← มีอยู่แล้ว ใช้เลย
    return `https://${url}`;
};
module.exports = { default: buildFullUrl };