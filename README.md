# তাফসীরে কাবীর — পাঠ-ওয়েবসাইট (Astro স্ট্যাটিক)

প্ল্যান: `.kilo/plans/1797517917662-tafsir-razi-website-plan.md` · মাস্টার read-only গ্রাহক

## কাঠামো

```
web/
├─ src/content/          ← tools/web_content_ingest.py-জনিত JSON (generated)
│  ├─ index.json         ← ১১৪ সূরার কার্ড (স্ট্যাটাস ব্যাজসহ)
│  ├─ ingest-report.json ← QA অ্যাসার্শন-রিপোর্ট
│  └─ surahs/{NN}/       ← meta.json + rNN.json (রুকু) / cNN.json (ফাতিহার অধ্যায়)
├─ src/pages/
│  ├─ index.astro                     ← / (১১৪-গ্রিড)
│  ├─ surah/[nn]/index.astro          ← সূরা-ওভারভিউ
│  └─ surah/[nn]/[kind]/[num]/[p]/    ← পাঠ-পৃষ্ঠা (/surah/02/ruku/16/, বৃহৎ রুকুতে অংশ-পেজিনেশন)
├─ src/components/        ← SurahGrid, AyahBlock, ArabicSegment, FootnotePanel, TocRail,
│                           ReaderToolbar, PhaseBanner, PrevNext, BlockContent, UnitPage…
├─ src/layouts/Reader.astro
├─ src/lib/               ← content.mjs, units.mjs (অংশ-বিভাজন), inline.mjs (রেন্ডারার)
└─ scripts/               ← ingest.config.mjs, validate.mjs (প্ল্যান §৮ চেকলিস্ট)
```

## কমান্ড (web/ ডিরেক্টরি থেকে)

```bash
npm run ingest          # মাস্টার → JSON; QA অ্যাসার্শন ব্যর্থ হলে exit != 0
npm run build           # ফেজ-ক (PHASE=bilingual) → dist/
npm run build:reader    # ফেজ-খ (PHASE=reader) → dist-reader/ (ar_class=prose বিল্ড-টাইমে বাদ)
npm run validate        # dist স্ক্যান; reader ফেজে --compare dist বিল্ট-ইন
node scripts/validate.mjs dist --compare dist-reader   # আয়াত-প্যারিটি যাচাই
```

## ফেজ-নীতি

- `ar_class` শ্রেণি-ট্যাগ ইনজেস্টে স্থায়ী: `ayah | hadith | dua | poetry | linguistic | kitab-quote | prose`
- ফেজ-খ অপসারণ **বিল্ড-টাইমেই** (`BlockContent.astro`) — CSS `display:none` কখনো নয়; মাস্টার কখনো সম্পাদিত হয় না।
- দুই ফেজে ইউনিট-বিভাজন অভিন্ন (`src/lib/units.mjs`), তাই URL-সেট অপরিবর্তিত।
- তাহকীকী পাদটীকা-স্তর ডিফল্ট-লুকান; "গবেষণা পাঠ" টগল (localStorage-স্থায়ী)।

## যাচাই-স্ট্যাটাস (M4)

- ইনজেস্ট: ৯ সূরার আয়াত-কভারেজ (২৮৬/২০০/১৭৬/১২০/১৬৫/২০৬/৭৫/১২৯) + পাদটীকা refs=defs + মায়িদা ৩৩২ ব্লক — সবুজ
- রেন্ডার: ৭৫২৮ আয়াত-ব্লক ইনজেস্ট↔HTML অবিকল; ফেজ-খে prose=০; orphan-রেফ=০; সব আরবী `dir="rtl"`; সব পেজ ≤ 500KB; লিংক-ইন্টিগ্রিটি সবুজ
- `astro check` বর্তমানে আপস্ট্রিম `@astrojs/language-server` অসঙ্গতির কারণে বিচ্যুত — কাস্টম `validate.mjs` ক্রলার §৮.৬ কভার করে।
