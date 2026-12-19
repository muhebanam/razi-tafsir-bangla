#!/usr/bin/env node
// build-search-index.mjs — প্রকাশিত সূরাসমূহের অনন্য আয়াত থেকে হালকা public/search_index.json তৈরি করে
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { partBoundaries, partUrl } from "../src/lib/units.mjs";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(WEB, "src", "content");
const SURAH_ROOT = path.join(CONTENT, "surahs");
const OUT = path.join(WEB, "public", "search_index.json");

function nn(n) {
  return String(n).padStart(2, "0");
}

function stripFootnotes(s) {
  if (!s) return "";
  return s
    .replace(/\[\^[A-Za-z0-9_-]+\]/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const indexData = JSON.parse(fs.readFileSync(path.join(CONTENT, "index.json"), "utf8"));
const published = indexData.surahs.filter((s) => s.status === "published");

const items = [];
const seen = new Set();

for (const s of published) {
  const dir = path.join(SURAH_ROOT, nn(s.n));
  if (!fs.existsSync(dir)) continue;
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^[rc]\d{2}\.json$/.test(f))
    .sort();

  for (const f of files) {
    const unit = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    const bs = partBoundaries(unit.blocks);
    const segs = bs.map((end, i) => ({
      unit,
      from: i === 0 ? 0 : bs[i - 1],
      to: end,
      part: i + 1,
      total: bs.length,
    }));

    for (const seg of segs) {
      const url = partUrl(s.n, seg);
      const pBlocks = unit.blocks.slice(seg.from, seg.to);
      for (const blk of pBlocks) {
        if (blk.t !== "ayah" || !blk.n) continue;
        const key = `${s.n}:${blk.n}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const ar = stripFootnotes(blk.ar || "").slice(0, 180);
        const bn = stripFootnotes(blk.bn || "").slice(0, 220);
        items.push({
          s: s.n,
          sn: s.name_bn,
          r: unit.num,
          ut: unit.title,
          k: unit.kind,
          a: blk.n,
          u: `${url}#ay-${blk.n}`,
          ar,
          bn,
        });
      }
    }
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const json = JSON.stringify(items);
fs.writeFileSync(OUT, json, "utf8");
const kb = (Buffer.byteLength(json, "utf8") / 1024).toFixed(1);
console.log(`✔ search_index.json তৈরি হয়েছে: ${items.length}টি অনন্য আয়াত (${kb} KB)`);
