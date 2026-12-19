// ingest.config.mjs — ইনজেস্ট ও কনটেন্ট-পাথের একক উৎস (প্ল্যান §৩)
export const CONTENT_DIR = new URL("./src/content/", import.meta.url);
export const SURAH_DIR = new URL("./src/content/surahs/", import.meta.url);
export const PHASE_DEFAULT = "bilingual";
