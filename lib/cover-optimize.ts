import sharp from "sharp";
import { deleteObject, readObject, writeObject } from "@/lib/storage";

// Cover photos come straight from a phone or camera, often 3–10 MB and 4000+ pixels wide.
// Visitors only ever see them up to about 1600 pixels wide, so right after the upload the photo is
// turned around the right way, resized and saved as WebP (usually 100–250 KB), and the original is removed.

const MAX_WIDTH = 1600;

/**
 * Returns the key of the small version of an uploaded cover (or the same key if it isn't an uploaded
 * cover, or if anything goes wrong: then the original is kept, so saving never fails because of this).
 */
export async function optimizeCover(key: string): Promise<string> {
  if (!key.startsWith("covers/")) return key;
  try {
    const original = await readObject(key);
    const small = await sharp(original, { failOn: "none" })
      .rotate() // follow the phone's orientation flag, then drop it
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    const smallKey = key.toLowerCase().endsWith(".webp") ? key.replace(/\.webp$/i, "-small.webp") : key.replace(/\.[^./]+$/, "") + ".webp";
    await writeObject(smallKey, small, "image/webp", { cacheForever: true });
    if (smallKey !== key) await deleteObject(key);
    return smallKey;
  } catch (e) {
    console.error("Could not shrink the cover photo; keeping the original:", key, e);
    return key;
  }
}
