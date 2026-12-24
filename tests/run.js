/* 執行：node tests/run.js         規則測試（幾秒）
   node tests/run.js show    順便印出範例貼文
   node tests/run.js 2026-12-24   那個營業日的全部勾選組合
   後面再加 0 到 6 只跑其中一種店休，可以分開同時跑

   全部組合：每種勾法都產生一次，確認每張都通過自己的核對。 */
const arg = process.argv[2] || "";
const shard = /^\d{4}-/.test(arg) ? [arg] : [];
const assert = require("assert");
const Dates = require("../js/dates.js"), Copy = require("../js/copy.js"), Check = require("../js/check.js");
const { DEFAULT_SHOP: shop, CHANNELS, countChars } = require("../js/shop.js");
const S = (o = {}) => ({ today: [], sold: [], cat: [], off: [], dish: "", quote: "", note: "", ...o });
const typed = (s) => [s.dish, s.quote, s.note].join(" ");
const audit = (ch, text, s, biz) => Check.run(ch, text, { shop, biz, off: s.off, typed: typed(s) });
const subsets = (a) => a.reduce((r, x) => [...r, ...r.map((s) => [...s, x])], [[]]);

// 日期
const at = (t) => Dates.businessDay(Date.parse(t + "+08:00"));
assert.equal(at("2026-12-25T01:10:00"), "2026-12-24");
assert.equal(at("2026-12-25T05:59:00"), "2026-12-24");
assert.equal(at("2026-12-25T06:00:00"), "2026-12-25");
assert.equal(at("2027-01-01T01:00:00"), "2026-12-31");
const [b] = Dates.closures("2026-12-24", shop, ["2026-12-31"]);
assert.deepEqual([b.start, b.end, b.lastOpen, b.reopen], ["2026-12-30", "2026-12-31", "2026-12-29", "2027-01-01"]);
const [y] = Dates.closures("2026-12-24", shop, ["2026-12-31", "2027-01-01", "2027-01-02"]);
assert.deepEqual([y.days.length, y.lastOpen, y.reopen], [4, "2026-12-29", "2027-01-03"]);
assert.equal(Dates.closures("2026-12-24", shop, ["2026-12-29", "2026-12-31"]).length, 1, "公休夾在中間要接起來");

// 全部組合
const seen = new Set(); // 一模一樣的貼文核對一次就好
let n = 0; const bad = new Map(), longest = {};
const offs = [[], ["2026-12-25"], ["2026-12-31"], ["2026-12-24"], ["2026-12-30"], ["2026-12-31", "2027-01-01", "2027-01-02"], ["2026-12-26", "2026-12-31"]];
for (const biz of shard)
for (const off of process.argv[3] ? [offs[process.argv[3]]] : offs) for (const today of subsets(["很冷", "下雨", "客滿", "很安靜"])) for (const sold of subsets(["藥膳", "蒙古", "麻辣", "月見火山鍋"]))
for (const cat of subsets(["睡整天", "討貓條", "誰都不理"])) for (const extra of [{}, { dish: "剝皮辣椒雞鍋", quote: "湯很好喝，下次帶媽媽來", note: "電話整天占線，抱歉" }]) {
  const s = S({ off: off.filter((d) => d >= biz), today, sold, cat, ...extra });
  for (const ch in CHANNELS) for (let v = 0; v < 3; v++) {
    const { text } = Copy.write(ch, s, shop, biz, v); n++;
    const key = ch + s.off + (extra.dish || "") + text; if (seen.has(key)) continue; seen.add(key);
    longest[ch] = Math.max(longest[ch] || 0, countChars(text));
    const is = audit(ch, text, s, biz);
    if (is.length || /[{}]|undefined|null|。。|，，|，。|。，/.test(text)) { const k = ch + is.map((i) => i.msg).join("|"); if (!bad.has(k)) bad.set(k, text); }
  }
  const c = Copy.slides(s, shop, biz).length; assert(c >= 3 && c <= 5);
}
if (shard.length) console.log(arg, "店休", process.argv[3] || "全部", "組合", n, "不重複", seen.size, "最長", longest, "沒過的種類", bad.size);
[...bad].slice(0, 8).forEach(([k, t]) => console.log("✗", k, "\n" + t + "\n"));

// 該抓的要抓、不該抓的不要抓
const ctx = S(), biz = "2026-12-24";
const has = (t, re, lv, ch = "ig") => assert(audit(ch, t + "酒酒", ctx, biz).some((i) => i.level === lv && re.test(i.msg)), "該抓：" + t);
const ok = (t) => assert.deepEqual(audit("ig", t + "酒酒", ctx, biz), [], "誤抓：" + t);
has("喝了可以治 療感冒", /治療/, "fix"); has("改善失眠", /失眠/, "fix"); has("增強免疫力", /免疫/, "fix"); has("降血壓", /降血壓/, "fix");
has("冬天就是要養生", /養生/, "look"); has("補氣活血", /活血/, "look");
has("單人鍋 280 元", /280/, "fix"); has("月見火山鍋 290 元", /389/, "fix"); has("單人鍋三百元", /三百/, "fix"); has("內用加收 15% 清潔費", /10%/, "fix");
has("開到凌晨 2 點", /2 點/, "fix"); has("晚上十二點打烊", /十二點/, "fix"); has("17:00 打烊", /17:00/, "fix"); has("18:00 開", /18:00/, "fix");
has("每週二公休", /週二/, "fix"); has("週三有開", /週三/, "fix"); has("明天公休", /明天/, "fix"); has("12/30（三）有開", /沒開/, "fix");
has("12/31（五）見", /週四/, "fix"); has("12/26（六）店休", /有開/, "fix"); has("2/30 見", /沒有/, "fix"); has("12/26（六）有開，中午 11:30", /中午沒開/, "fix");
has("電話 0916-449-306", /電話/, "fix");
["單人鍋兩百九十元", "單人鍋 290 元", "開到凌晨一點", "早一點來", "今天有一點冷", "週三公休", "明天有開", "12/30（三）公休", "晚上五點開", "月見火山鍋 389 元", "一點打烊", "每日限量 3 份", "藥膳湯底", "中午 11:30–13:30"].forEach(ok);

// 抽樣讀讀看
const show = (title, s, bz = biz, v = 0) => { console.log(`\n==== ${title}`); for (const ch in CHANNELS) { const r = Copy.write(ch, s, shop, bz, v); console.log(`〔${ch} ${countChars(r.text)}〕${r.text}${r.left.length ? "\n   沒寫：" + r.left : ""}`); } };
if (arg === "show") {
  show("預設", S({ today: ["很冷"], sold: ["藥膳"], cat: ["睡整天"] })); show("預設 換說法", S({ today: ["很冷"], sold: ["藥膳"], cat: ["睡整天"] }), biz, 1);
  show("只勾客滿", S({ today: ["客滿"] })); show("都不勾", S()); show("都不勾，隔天公休", S(), "2026-12-29", 1);
  show("全勾", S({ today: ["很冷", "下雨", "客滿", "很安靜"], sold: ["藥膳", "蒙古", "麻辣", "月見火山鍋"], cat: ["睡整天", "討貓條", "誰都不理"], off: ["2026-12-31"], dish: "剝皮辣椒雞鍋", quote: "湯很好喝", note: "電話占線抱歉" }));
  show("跨年連休", S({ off: ["2026-12-31", "2027-01-01", "2027-01-02"], sold: ["藥膳"] }), "2026-12-29", 1);
}
assert.equal(bad.size, 0, "有組合沒通過核對");
console.log("全部通過");
