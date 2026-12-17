const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

// Shrinks only: keeps the picture's own ratio and never enlarges, so nothing is cropped.
const INSIDE = { fit: "inside", withoutEnlargement: true };

// Largest size each catalogue image is ever shown at (LINE Flex hero 16:9, provider tile 1:1).
const GAME_MAX = { width: 1280, height: 720 };
const PROVIDER_MAX = { width: 512, height: 512 };
// Login / register buttons sit in a Flex header roughly 250 px wide.
const BUTTON_MAX = { width: 600, height: 300 };

const shrink = (instance, max) => instance.resize(max.width, max.height, INSIDE);

// Pictures are read into memory first. Given a file name, sharp on Windows keeps the file open
// (so it cannot be deleted or rewritten) and libvips may answer later reads from its cache.
const readImage = (filePath) => fs.promises.readFile(filePath);

// An animated PNG (APNG) carries an acTL chunk before its first image data.
const isAnimatedPng = async (filePath) => {
    const handle = await fs.promises.open(filePath, "r");
    try {
        const { buffer, bytesRead } = await handle.read(Buffer.alloc(64 * 1024), 0, 64 * 1024, 0);
        const head = buffer.subarray(0, bytesRead);
        const actl = head.indexOf("acTL");
        const idat = head.indexOf("IDAT");
        return actl > 0 && (idat < 0 || actl < idat);
    } finally {
        await handle.close();
    }
};

const isAnimated = async (filePath, meta) =>
    (meta.pages || 1) > 1 || (meta.format === "png" && (await isAnimatedPng(filePath)));

// WebP uploads are stored as uploaded, so an oversized one is rewritten in place.
// Animated WebP is left untouched: re-encoding it here would drop the animation.
const shrinkWebpInPlace = async (filePath, max) => {
    try {
        const input = await readImage(filePath);
        const meta = await sharp(input).metadata();
        if ((meta.pages || 1) > 1) return;
        if (meta.width <= max.width && meta.height <= max.height) return;
        const out = await shrink(sharp(input), max).webp().toBuffer();
        await fs.promises.writeFile(filePath, out);
    } catch (err) {
        // Keep the original upload if it cannot be processed.
    }
};

// Same idea for any still picture kept under its upload name (buttons): shrinks an oversized
// one in its own format. Animated PNG / WebP / GIF are never touched.
const shrinkStillInPlace = async (filePath, max) => {
    try {
        const input = await readImage(filePath);
        const meta = await sharp(input).metadata();
        if (await isAnimated(filePath, meta)) return;
        if (meta.width <= max.width && meta.height <= max.height) return;
        let out = shrink(sharp(input).rotate(), max);
        if (meta.format === "png") out = out.png({ compressionLevel: 9 });
        else if (meta.format === "webp") out = out.webp({ quality: 85 });
        else out = out.jpeg({ quality: 85, mozjpeg: true });
        await fs.promises.writeFile(filePath, await out.toBuffer());
    } catch (err) {
        // Keep the original upload if it cannot be processed.
    }
};

// Crops an upload to width x height, stores it in <upload folder>/resized and removes the
// upload. Returns the path saved in the database (app\images\<folder>\resized\<name>), or
// null when there is no file or it cannot be read.
// Format: WebP stays WebP; a picture without transparency becomes JPEG; one with
// transparency stays a palette PNG as before. (Before, photos were palette PNGs too, sometimes
// under a .jpg name: about 2-3 times larger than the JPEG and with visible colour banding.)
// noWebp: store a WebP upload as JPEG / PNG instead (LINE documents JPEG and PNG for Flex images).
const saveCover = async (file, { folder, width, height, noWebp = false }) => {
    if (!file) return null;
    try {
        const input = await readImage(file.path);
        const resized = () => sharp(input).rotate().resize(width, height, { fit: "cover", position: "center" });
        let output;
        let ext;
        if (!noWebp && path.extname(file.originalname).toLowerCase() === ".webp") {
            output = await resized().webp({ quality: 80 }).toBuffer();
            ext = ".webp";
        } else if ((await sharp(input).stats()).isOpaque) {
            output = await resized().flatten({ background: "#ffffff" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
            ext = ".jpg";
        } else {
            output = await resized().png({ palette: true, quality: 60 }).toBuffer();
            ext = ".png";
        }
        const name = path.parse(file.filename).name + ext;
        await fs.promises.writeFile(path.resolve(file.destination, "resized", name), output);
        return `app\\images\\${folder}\\resized\\${name}`;
    } catch (err) {
        return null;
    } finally {
        await fs.promises.unlink(file.path).catch(() => {});
    }
};

// Catalogue picture (game / provider): shrunk to fit max, never cropped, stored in
// <upload folder>/resized. A WebP upload is re-encoded too (JPEG, or PNG when it has
// transparency): LINE documents JPEG and PNG for Flex images. Other uploads keep the earlier
// behaviour (PNG data under the upload name, pngQuality as before). Returns the path saved in
// the database, or null when there is no file or it cannot be read.
const saveCatalogImage = async (file, { folder, max, pngQuality }) => {
    if (!file) return null;
    try {
        const input = await readImage(file.path);
        const resized = () => shrink(sharp(input).rotate(), max);
        let name = file.filename;
        let output;
        if (path.extname(file.originalname).toLowerCase() === ".webp") {
            const opaque = (await sharp(input).stats()).isOpaque;
            output = opaque
                ? await resized().flatten({ background: "#ffffff" }).jpeg({ quality: 85, mozjpeg: true }).toBuffer()
                : await resized().png({ compressionLevel: 9 }).toBuffer();
            name = path.parse(file.filename).name + (opaque ? ".jpg" : ".png");
        } else {
            output = await resized().png({ quality: pngQuality }).toBuffer();
        }
        await fs.promises.writeFile(path.resolve(file.destination, "resized", name), output);
        return `app\\images\\${folder}\\resized\\${name}`;
    } catch (err) {
        return null;
    } finally {
        await fs.promises.unlink(file.path).catch(() => {});
    }
};

// A picture in a keyword card: the whole picture, at most what LINE draws (1024 x 1024), as JPEG, or PNG
// when it has transparency. Returns { src, w, h } with the path the card keeps (forward slashes), or
// null when it cannot be read.
const CARD_MAX = { width: 1024, height: 1024 };
const saveCardImage = async (file, folder) => {
    try {
        const input = await readImage(file.path);
        const resized = shrink(sharp(input).rotate(), CARD_MAX);
        const opaque = (await sharp(input).stats()).isOpaque;
        const { data, info } = await (opaque
            ? resized.flatten({ background: "#ffffff" }).jpeg({ quality: 85, mozjpeg: true })
            : resized.png({ palette: true, quality: 90 })
        ).toBuffer({ resolveWithObject: true });
        const name = path.parse(file.filename).name + (opaque ? ".jpg" : ".png");
        await fs.promises.writeFile(path.resolve(file.destination, "resized", name), data);
        return { src: `app/images/${folder}/resized/${name}`, w: info.width, h: info.height };
    } catch (err) {
        return null;
    } finally {
        await fs.promises.unlink(file.path).catch(() => {});
    }
};

// The picture that takes another's place: null when the form only removes the old one. A file that was sent
// but cannot be read is an error, so the old picture stays instead of being lost.
const replacement = async (store, file, spec) => {
    if (!file) return null;
    const saved = await store(file, spec);
    if (!saved) throw new Error("the picture could not be read");
    return saved;
};

// Deletes a stored picture. Pass only a path read from the database (app\images\... as saved on
// Windows, or app/images/...), never one from a request. Anything that resolves outside app/images
// is refused. Returns true when a file was removed; a missing file is not an error.
const PROJECT_ROOT = path.resolve(__dirname, "../..");
const IMAGES_DIR = path.join(PROJECT_ROOT, "app", "images");
const removeStoredImage = async (imgPath) => {
    if (!imgPath || typeof imgPath !== "string") return false;
    const abs = path.resolve(PROJECT_ROOT, imgPath.replace(/\\/g, "/"));
    if (!abs.startsWith(IMAGES_DIR + path.sep)) return false;
    try {
        await fs.promises.unlink(abs);
        return true;
    } catch (err) {
        if (err.code === "ENOENT") return false;
        throw err;
    }
};

// For cleanup after the database change is already saved: a file left behind is harmless, so a
// failure is only logged.
const removeStoredImages = (paths) =>
    Promise.all(
        paths.map((p) =>
            removeStoredImage(p).catch((err) => console.error("[image] could not remove", p, err.message))
        )
    );

module.exports = {
    shrink, shrinkWebpInPlace, shrinkStillInPlace, saveCover, saveCatalogImage, saveCardImage, replacement, removeStoredImage, removeStoredImages,
    GAME_MAX, PROVIDER_MAX, BUTTON_MAX,
};
