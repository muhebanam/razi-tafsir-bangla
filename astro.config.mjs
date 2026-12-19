// @ts-check
import { defineConfig } from "astro/config";

// ফেজ-ফ্ল্যাগ (প্ল্যান §৩): PHASE=bilingual (ডিফল্ট) | PHASE=reader
// 'reader' মোডে বিল্ড-টাইমে ar_class=prose ব্লক বাদ যায় — CSS display:none কখনো নয়।
const phase = (process.env.PHASE ?? "bilingual").toLowerCase();
if (phase !== "bilingual" && phase !== "reader") {
  throw new Error(`অজানা PHASE: ${phase} (bilingual|reader)`);
}

export default defineConfig({
  site: "https://tafseerkabeer.example",
  trailingSlash: "always",
  // দ্বিভাষিক বিল্ড dist/, ফেজ-খ (reader) বিল্ড dist-reader/ — আর্কাইভ-সংরক্ষণ ও প্যারিটি-যাচাইয়ের জন্য
  outDir: phase === "reader" ? "./dist-reader" : "./dist",
  vite: {
    define: {
      "import.meta.env.PHASE": JSON.stringify(phase),
    },
  },
});
