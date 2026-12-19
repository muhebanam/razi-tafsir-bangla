#!/usr/bin/env node
// validate.mjs — ভ্যালিডেশন চেকলিস্ট (প্ল্যান §৮) — dist বিল্ড আউটপুটের স্ট্যাটিক স্ক্যান
// ব্যবহার: node scripts/validate.mjs [distDir] [--compare distBilingual]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const distArg = args.find((a) => !a.startsWith("--"));
const cmpArgIdx = args.indexOf("--compare");
const cmpDir = cmpArgIdx >= 0 ? path.resolve(WEB, args[cmpArgIdx + 1]) : null;
const DIST = path.resolve(WEB, distArg ?? (fs.existsSync(path.join(WEB, "dist-reader")) ? "dist-reader" : "dist"));
const isReader = path.basename(DIST) === "dist-reader";

let failures = 0;
const fail = (m) => { failures++; console.error("✖", m); };
const ok = (m) => console.log("✔", m);

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

const files = [...walk(DIST)];
console.log(`স্ক্যান: ${DIST} — ${files.length} পেজ (ফেজ: ${isReader ? "reader" : "bilingual"})`);

let proseBlocks = 0, ayahBlocks = 0, arDivs = 0, arDivsRtl = 0, orphanRefs = 0, oversized = 0;
const internalLinks = new Set();

for (const f of files) {
  const html = fs.readFileSync(f, "utf8");
  const rel = path.relative(DIST, f);

  // §৮.৪ ফেজ-খ অ্যাসার্শন: prose ব্লক = 0
  proseBlocks += (html.match(/data-ar-class="prose"/g) || []).length;

  // আয়াত-ব্লক গণনা (আউটার div)
  ayahBlocks += (html.match(/<div class="ayah"/g) || []).length;

  // §৮.৩ বিডি: প্রতিটি .ar ডিভ dir="rtl" বহন করে
  arDivs += (html.match(/<div class="ar"/g) || []).length;
  arDivsRtl += (html.match(/<div class="ar" dir="rtl"/g) || []).length;

  // §৮.২ পাদটীকা অখণ্ডতা: প্রতিটি fnref টার্গেট একই পেজে আছে
  for (const m of html.matchAll(/href="#(fn-[A-Za-z0-9_-]+)"/g)) {
    if (!html.includes(`id="${m[1]}"`)) { orphanRefs++; console.error(`   orphan: ${m[1]} @ ${rel}`); }
  }

  // §৮.৫ পার্ফ: পেজ ≤ ~500KB
  if (Buffer.byteLength(html) > 500 * 1024) { oversized++; fail(`আকার > 500KB: ${rel} (${Math.round(Buffer.byteLength(html) / 1024)}KB)`); }

  // §৮.৬ লিংক-ইন্টিগ্রিটি: অভ্যন্তরীণ লিংক সংগ্রহ
  for (const m of html.matchAll(/href="(\/[^"#]*?)(#[^"]*)?"/g)) {
    internalLinks.add(m[1] === "/" || m[1] === "" ? "/" : m[1].replace(/\/$/, ""));
  }
}

if (isReader && proseBlocks > 0) fail(`PHASE=reader বিল্ডে prose ব্লক = ${proseBlocks} (শূন্য হতে হবে)`);
else if (isReader) ok(`ফেজ-খ: prose ব্লক = 0 (দীর্ঘ আরবী গদ্য সম্পূর্ণ বাদ)`);
else console.log(`• ফেজ-ক: prose ব্লক = ${proseBlocks} (দ্বিভাষিক ধাপে উপস্থিত — স্বাভাবিক)`);

if (arDivs !== arDivsRtl) fail(`বিডি: ${arDivs - arDivsRtl}টি আরবী ডিভ dir="rtl" ছাড়া`);
else ok(`বিডি: সব ${arDivs} আরবী খণ্ড dir="rtl" আইসোলেটেড`);

if (orphanRefs > 0) fail(`অরফান পাদটীকা-রেফ = ${orphanRefs}`);
else ok(`পাদটীকা: orphan ref = 0`);

if (oversized === 0) ok(`পার্ফ: সব পেজ ≤ 500KB`);

// লিংক রেজলিউশন: পেজ (index.html / .html) বা প্লেইন অ্যাসেট (css/js/svg/…) হিসেবে
let broken = 0;
for (const l of internalLinks) {
  const rel = l.replace(/^\//, "");
  const candidates = [
    path.join(DIST, rel, "index.html"),
    path.join(DIST, rel + ".html"),
    path.join(DIST, rel),
  ];
  if (!candidates.some((c) => fs.existsSync(c))) { broken++; fail(`লিংক ভাঙা: ${l}`); }
}
if (broken === 0) ok(`লিংক-ইন্টিগ্রিটি: ${internalLinks.size} অভ্যন্তরীণ লিংক সমাধানযোগ্য`);

// §৮.৪ আয়াত-ব্লক প্যারিটি: reader বিল্ডে RETAIN-ক্লা অক্ষুণ্ণ (বিল্ড-গেট প্রমাণ)
if (cmpDir && fs.existsSync(cmpDir)) {
  let biAyah = 0;
  for (const f of walk(cmpDir)) {
    biAyah += (fs.readFileSync(f, "utf8").match(/<div class="ayah"/g) || []).length;
  }
  if (biAyah !== ayahBlocks) fail(`আয়াত-ব্লক প্যারিটি ভাঙা: bilingual=${biAyah} reader=${ayahBlocks}`);
  else ok(`আয়াত-ব্লক প্যারিটি: ${ayahBlocks} (RETAIN নীতির প্রমাণ)`);
}

// ইনজেস্ট-রিপোর্টের সাথে সমন্বয় (bilingual বিল্ডে সমগ্র উসমানী ব্লক সংখ্যা)
if (!isReader) {
  const rptPath = path.join(WEB, "src", "content", "ingest-report.json");
  const rpt = JSON.parse(fs.readFileSync(rptPath, "utf8"));
  const expected = Object.values(rpt.surahs).reduce((a, s) => a + s.usmani_blocks_total, 0);
  if (expected !== ayahBlocks) fail(`রেন্ডার্ড আয়াত-ব্লক ${ayahBlocks} ≠ ইনজেস্ট ${expected}`);
  else ok(`ইনজেস্ট↔রেন্ডার: ${ayahBlocks} আয়াত-ব্লক অবিকল`);
}

if (failures > 0) { console.error(`\n✖ ভ্যালিডেশন ব্যর্থ: ${failures} অমিল`); process.exit(1); }
console.log("\n✔ সব ভ্যালিডেশন সবুজ");
