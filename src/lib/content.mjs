// content.mjs — জেনারেটেড JSON কনটেন্ট-লোডার (build-time)
// স্ট্যাটিক বিল্ডে পেজ-মডিউল process.cwd() = web/ — তাই পাথ সেখান থেকে নির্ধারিত।
import fs from "node:fs";
import path from "node:path";

const CONTENT_ROOT = path.resolve(process.cwd(), "src", "content");

export function nn(n) {
  return String(n).padStart(2, "0");
}

const SURAH_ROOT = path.join(CONTENT_ROOT, "surahs");

export function indexCards() {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_ROOT, "index.json"), "utf8")).surahs;
}

export function publishedSurahs() {
  return indexCards()
    .filter((s) => s.status === "published")
    .map((c) => ({
      ...c,
      meta: JSON.parse(fs.readFileSync(path.join(SURAH_ROOT, nn(c.n), "meta.json"), "utf8")),
    }));
}

export function surahUnits(n) {
  const dir = path.join(SURAH_ROOT, nn(n));
  return fs
    .readdirSync(dir)
    .filter((f) => /^[rc]\d{2}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}
