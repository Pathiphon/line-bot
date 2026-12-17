// One size limit for every picture a person uploads. The server refuses anything bigger
// (back_line-bot/app/services/upload.js), so the panels say so before sending.
export const IMAGE_MAX_MB = 10;
export const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;
export const tooBig = (file) => !!file && file.size > IMAGE_MAX_BYTES;
