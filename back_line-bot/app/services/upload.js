// One size limit for every picture a person uploads, checked by multer while the file streams in.
// The panels check the same number before sending (front_line-bot/src/ui/upload.js).
const IMAGE_MAX_MB = 10;
const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;

// A multer middleware whose refusals answer 400 with a code, instead of falling through to Express's
// error page. multer has already removed any file it stored for the request.
const refuseKindly = (upload) => (req, res, next) =>
    upload(req, res, (err) => {
        if (!err) return next();
        const big = err.code === "LIMIT_FILE_SIZE";
        return res.status(400).send({
            status: 400,
            code: big ? "IMAGE_TOO_BIG" : "BAD_UPLOAD",
            message: big ? `รูปใหญ่เกิน ${IMAGE_MAX_MB} MB` : err.message,
        });
    });

module.exports = { IMAGE_MAX_MB, IMAGE_MAX_BYTES, refuseKindly };
