// inline.mjs — ইনলাইন টেক্সট রেন্ডারার (escape → bold/italic → ফুটনোট-রেফ)
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

/** ASCII সংখ্যা → বাংলা ডিজিট (0x09E6–0x09EF) */
export function bnNum(n) {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ESC[c]);
}

/**
 * মাস্টারের প্রমিত ইনলাইন মার্কআপ: **bold**, *italic*, [^fn-id]
 * @param {string} text   র JSON টেক্সট (raw)
 * @param {string} unitId ইউনিট সংকেত (অ্যাংকর-স্কোপ)
 * @param {Map<string, number>} fnIndex ফুটনোট-ক্রম (id → নম্বর)
 */
export function inlineRender(text, unitId, fnIndex) {
  let s = esc(text);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[«\s("'—-])\*([^*\n]+)\*(?=[»,.;:!?"'।)\s]|$)/g, "$1<em>$2</em>");
  s = s.replace(/\[\^([A-Za-z0-9_-]+)\]/g, (m, id) => {
    const num = fnIndex?.get(id);
    return `<sup class="fnref" data-fn="${esc(id)}"><a href="#fn-${esc(unitId)}-${esc(id)}" id="fnref-${esc(unitId)}-${esc(id)}">[${num ?? "*"}]</a></sup>`;
  });
  return s;
}

/** ইউনিটের ফুটনোট ক্রম (রেফ-আবির্ভাব-ক্রমে) গণনা */
export function footnoteOrder(footnotes, blocks) {
  const order = new Map();
  const seen = [];
  const scan = (t) => {
    if (!t) return;
    const re = /\[\^([A-Za-z0-9_-]+)\](?!:)/g;
    let m;
    while ((m = re.exec(t))) if (!seen.includes(m[1])) seen.push(m[1]);
  };
  for (const b of blocks) for (const f of ["text", "bn", "intro"]) scan(b[f]);
  seen.forEach((id, i) => order.set(id, i + 1));
  return order;
}
