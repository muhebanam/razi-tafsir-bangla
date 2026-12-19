// units.mjs — রুকু/অধ্যায় সিকোয়েন্স ও অংশ-বিভাজন (ফেজ-নিরপেক্ষ)
import { surahUnits, nn } from "./content.mjs";

// ~440KB HTML ≈ ~120K অক্ষর (বাংলা/আরবী বাইট-ওভারহেড ও মডাল/স্ক্রিপ্টসহ) — ≤ 500KB গেটের নিচে
export const PART_CHAR_BUDGET = 120_000;

export function blockChars(b) {
  return (b.text?.length ?? 0) + (b.ar?.length ?? 0) + (b.bn?.length ?? 0) + (b.intro?.length ?? 0);
}

/** বিভাজন ফেজ-নিরপেক্ষ: পূর্ণ ব্লক-ধারা থেকে আয়াত-বাউন্ডারি অগ্রাধিকারে খণ্ড-সীমা গণনা */
export function partBoundaries(blocks) {
  const total = blocks.reduce((a, b) => a + blockChars(b), 0);
  if (total <= PART_CHAR_BUDGET) return [blocks.length];
  const bounds = [];
  let acc = 0, lastAyahBoundary = -1;
  for (let i = 0; i < blocks.length; i++) {
    acc += blockChars(blocks[i]);
    if (blocks[i].t === "ayah") lastAyahBoundary = i + 1;
    if (acc >= PART_CHAR_BUDGET) {
      const cut = lastAyahBoundary > Math.floor(i * 0.6) ? lastAyahBoundary : i + 1;
      bounds.push(cut);
      acc = 0; lastAyahBoundary = -1;
    }
  }
  if (!bounds.length || bounds[bounds.length - 1] !== blocks.length) bounds.push(blocks.length);
  return bounds;
}

/** সূরা-ভিত্তিক ফ্ল্যাট সিকোয়েন্স: [{unit, from, to, part, total}] */
export function unitSequence(n) {
  const flat = [];
  for (const u of surahUnits(n)) {
    const bs = partBoundaries(u.blocks);
    bs.forEach((end, i) => flat.push({ unit: u, from: i === 0 ? 0 : bs[i - 1], to: end, part: i + 1, total: bs.length }));
  }
  return flat;
}

export function partUrl(n, x) {
  const base = `/surah/${nn(n)}/${x.unit.kind}/${String(x.unit.num).padStart(2, "0")}/`;
  return x.part === 1 ? base : base + x.part + "/";
}
