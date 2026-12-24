/* 核對：關鍵字初篩，不是法律判定
   level "fix"  = 一定要改，不蓋章
   level "look" = 請老闆再看一次，按「看過了」就會蓋章 */
const Check = (() => {
  if (typeof require !== "undefined" && typeof window === "undefined") {
    globalThis.Dates = require("./dates.js");
    Object.assign(globalThis, require("./shop.js"));
  }

  const MEDICAL = ["治療", "治癒", "根治", "醫治", "療效", "療癒失眠", "改善失眠", "失眠", "助眠", "安眠", "好睡", "增強免疫", "提升免疫", "提高免疫", "免疫力",
    "抗癌", "防癌", "減肥", "減重", "瘦身", "燃脂", "降血壓", "降血糖", "降血脂", "降膽固醇", "高血壓", "糖尿病", "排毒", "解毒", "消炎", "抗發炎", "止痛", "止咳", "化痰",
    "預防感冒", "治感冒", "抗病毒", "壯陽", "補腎", "固腎", "護肝", "保肝", "改善體質", "調整體質", "調理體質", "袪濕", "祛濕", "去濕", "袪寒", "祛寒", "通血路",
    "促進循環", "促進血液循環", "促進新陳代謝", "消水腫", "經痛", "痛風", "關節炎", "抗老", "抗氧化", "延年益壽"];
  const TONIC = ["補氣", "活血", "養生", "滋補", "補血", "進補", "補身", "溫補", "食補", "氣血", "調理", "驅寒", "顧胃", "養胃", "元氣", "感冒", "過敏"];

  const D = "一二兩三四五六七八九十〇零";
  const PRICE = new RegExp(`(?:NT\\$|\\$)\\s*(\\d[\\d,]*)|(\\d[\\d,]*|[${D}百千]+)\\s*(?:元|塊)(?!豆|肉)`, "g");
  const CLOCK = new RegExp(`(凌晨|半夜|早上|上午|中午|下午|傍晚|晚上)?\\s*(\\d{1,2}|[${D}]{1,3})\\s*點(半|鐘|整)?`, "g");
  const byLength = (list) => list.sort((a, b) => b.length - a.length);
  byLength(MEDICAL); byLength(TONIC);
  /* 中文數字轉數字，只處理千以內，例：兩百九十、三百、十二 */
  const zhNum = (s) => {
    if (/^\d+$/.test(s)) return +s;
    const v = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 零: 0, "〇": 0 };
    let total = 0, n = 0, lastUnit = 0;
    for (const c of s) {
      const u = { 十: 10, 百: 100, 千: 1000 }[c];
      if (u) { total += (n || 1) * u; n = 0; lastUnit = u; } else { n = v[c]; if (c === "零" || c === "〇") lastUnit = 0; }
    }
    return total + (lastUnit >= 100 && n ? n * (lastUnit / 10) : n); // 「兩百九」是 290
  };
  const mins = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

  /* 找出文字裡的日期，沒寫年份就挑離營業日最近的那一年 */
  const findDates = (text, biz) => {
    const re = /(?:(\d{4})\s*[\/年]\s*)?(?<![\d\/])(\d{1,2})\s*(?:\/|月)\s*(\d{1,2})(?![\d\/])\s*(?:日|號)?\s*(?:[（(]\s*(?:週|星期|禮拜)?([日天一二三四五六])\s*[）)])?/g;
    const out = [];
    for (const m of text.matchAll(re)) {
      const [raw, y, mo, d, w] = m;
      const pad = (n) => String(n).padStart(2, "0");
      const real = (yy) => {
        const s = `${yy}-${pad(mo)}-${pad(d)}`;
        const t = Date.parse(s + "T00:00:00Z");
        return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === s ? s : null;
      };
      const by = +biz.slice(0, 4);
      const options = (y ? [+y] : [by - 1, by, by + 1]).map(real).filter(Boolean);
      options.sort((a, b) => Math.abs(Dates.diff(biz, a)) - Math.abs(Dates.diff(biz, b)));
      out.push({ raw: raw.trim(), date: options[0] || null, week: w === "天" ? "日" : w, index: m.index });
    }
    return out;
  };

  const run = (ch, text, { shop, biz, off = [], typed = "", slides = [] }) => {
    const rule = CHANNELS[ch], issues = [];
    const add = (level, msg, find = "") => { if (!issues.some((i) => i.msg === msg)) issues.push({ level, msg, find }); };
    const bare = text.replace(/[\s\u200b-\u200d\u2060\ufeff]/g, "");
    if (!bare) { add("fix", "這張是空的。"); return issues; }

    // 1. 療效字眼。先拿掉空白再比對，寫成「治 療」也抓得到；長的先比，避免重複列
    const words = (src, list) => {
      let rest = src; const hit = [];
      for (const w of list) if (rest.includes(w)) { hit.push(w); rest = rest.split(w).join("　"); }
      return { hit, rest };
    };
    const med = words(bare, MEDICAL);
    med.hit.forEach((w) => add("fix", `「${w}」像在宣稱療效，要拿掉。`, w));
    words(med.rest, TONIC).hit.forEach((w) => add("look", `「${w}」容易被當成療效，再看一次。`, w));
    slides.forEach((s, i) => {
      const inner = [...(s.lines || []), ...(s.small || []), ...(s.sheet ? [s.sheet.dish, s.sheet.quote, s.sheet.note] : [])].join("　").replace(/\s/g, "");
      const m = words(inner, MEDICAL);
      m.hit.forEach((w) => add("fix", `輪播圖第 ${i + 1} 張有「${w}」，回收工單改掉，再重寫這張。`));
      words(m.rest, TONIC).hit.forEach((w) => add("look", `輪播圖有「${w}」，再看一次。`));
    });

    // 2. 字數和行數
    if (rule.maxChars && countChars(text) > rule.maxChars) add("fix", `超過 ${countChars(text) - rule.maxChars} 個字，上限 ${rule.maxChars} 字。`);
    const lines = text.split("\n").filter((l) => l.trim()).length;
    if (rule.maxLines && lines > rule.maxLines) add("fix", `現在 ${lines} 行，要在 ${rule.maxLines} 行內。`);

    const clauses = text.split(/[，。；！？!?,;\n]/).map((c) => c.trim()).filter(Boolean);

    // 3. 價格
    const typedPlain = typed.replace(/\s/g, "");
    for (const c of clauses) {
      for (const m of c.matchAll(PRICE)) {
        const n = zhNum((m[1] || m[2]).replace(/,/g, "")), raw = m[0].trim();
        const volcano = /月見|火山/.test(c), pot = /單人鍋|一人鍋|藥膳鍋|蒙古鍋|麻辣鍋/.test(c);
        const want = volcano ? [+shop.volcanoPrice] : pot ? [+shop.price] : [+shop.price, +shop.volcanoPrice];
        if (want.includes(n)) continue;
        if (typedPlain.includes(raw.replace(/\s/g, ""))) add("look", `「${raw}」是你在收工單寫的，店家資料沒有這個價錢，再看一次。`, raw);
        else add("fix", `「${raw}」跟店家資料不合，${volcano ? "月見火山鍋" : pot ? "單人鍋" : "價錢"}是 ${want.join(" 或 ")} 元。`, raw);
      }
      const fee = c.match(/(\d+)\s*[%％]/);
      if (fee && +fee[1] !== +shop.fee && /加收|清潔費|服務費/.test(c)) add("fix", `「${fee[0]}」跟店家資料不合，清潔費是 ${shop.fee}%。`, fee[0]);
      const lim = c.match(/限量\s*(\d+)\s*份/);
      if (lim && +lim[1] !== +shop.volcanoLimit && /月見|火山/.test(c)) add("fix", `月見火山鍋是每日限量 ${shop.volcanoLimit} 份。`, lim[0]);
    }

    // 4. 營業時間
    const opens = [shop.open, shop.noonOpen].map(mins), closes = [shop.close, shop.noonClose].map(mins);
    const known = [...opens, ...closes];
    const hoursText = `${shop.noonOpen}–${shop.noonClose}、${shop.open}–${shop.close}`;
    let saysNoon = false;
    for (const c of clauses) {
      const found = [];
      for (const m of c.matchAll(/(\d{1,2})\s*[:：]\s*(\d{2})/g)) found.push({ raw: m[0], list: [(+m[1] % 24) * 60 + +m[2]], end: m.index + m[0].length });
      for (const m of c.matchAll(CLOCK)) {
        const before = c[m.index - 1] || "", after = c.slice(m.index + m[0].length);
        const digit = /\d/.test(m[2]);
        // 「早一點來」「有一點冷」不是時間
        if (!m[1] && !digit && !m[3] && (/[早晚快慢有差多大小久]/.test(before) || !/^(打烊|關|收|開|才|就|前|後)/.test(after))) continue;
        if (/^點/.test(after)) continue;
        const h = zhNum(m[2]); if (h > 24) continue;
        const half = m[3] === "半" ? 30 : 0;
        const am = (h % 12) * 60 + half, pm = am + 720;
        const list = /凌晨|半夜|早上|上午/.test(m[1]) ? [am] : /下午|傍晚/.test(m[1]) ? [pm]
          : m[1] === "晚上" ? (h % 12 < 5 ? [am] : [pm]) : m[1] === "中午" ? [h < 11 ? pm : h * 60 + half]
          : h > 12 ? [(h % 24) * 60 + half] : [am, pm];
        found.push({ raw: m[0].trim(), list, end: m.index + m[0].length });
      }
      for (const t of found) {
        const near = c.slice(t.end, t.end + 5), prev = c.slice(0, t.end - t.raw.length);
        const isClose = /^\s*(打烊|關門|關店|收店|收工|休息)/.test(near) || /(打烊|開到|營業到|賣到)[^\d]{0,5}$/.test(prev);
        const isOpen = !isClose && /^\s*(才|就)?開(?!到)/.test(near);
        const ok = isClose ? closes : isOpen ? opens : known;
        if (!t.list.some((v) => ok.includes(v))) add("fix", `「${t.raw}」跟營業時間不合，店家資料是 ${hoursText}。`, t.raw);
        if (t.list.some((v) => v === mins(shop.noonOpen) || v === mins(shop.noonClose))) saysNoon = true;
      }
    }

    // 5. 日期、星期、公休
    const closedWord = /公休|店休|連休|休息|休假|沒開|不開|沒有開|不營業|沒營業|休[一二兩三四五六七八九十\d]+天/;
    const openWord = /有開|照常|營業|恢復|開店|回來|再開|見$|再見|開$|來吃|最後一天/;
    const mood = (c) => {
      if (/休前|最後一天/.test(c)) return "open";
      const no = closedWord.test(c), yes = openWord.test(c.replace(/沒有開|不營業|沒營業|沒開|不開/g, ""));
      return no && !yes ? "closed" : yes && !no ? "open" : "";
    };
    const openDates = [];
    for (const c of clauses) {
      const m = mood(c);
      for (const f of findDates(c, biz)) {
        if (!f.date) { add("fix", `沒有「${f.raw}」這一天。`, f.raw); continue; }
        const real = Dates.WEEK[Dates.weekday(f.date)];
        if (f.week && f.week !== real) { add("fix", `「${f.raw}」星期寫錯，那天是週${real}。`, f.raw); continue; }
        const shut = Dates.isClosed(f.date, shop, off);
        if (m === "open" && shut) add("fix", `「${f.raw}」那天沒開，跟公休或店休不合。`, f.raw);
        if (m === "closed" && !shut) add("fix", `「${f.raw}」那天有開，收工單沒有勾店休。`, f.raw);
        if (!shut && f.date > biz) openDates.push(f.date);
      }
      for (const [w, n] of [["明天", 1], ["後天", 2]]) if (c.includes(w) && !findDates(c, biz).length) {
        const d = Dates.add(biz, n), shut = Dates.isClosed(d, shop, off);
        if (m === "open" && shut) add("fix", `${w}是 ${Dates.label(d, biz)}，沒有開。`, w);
        if (m === "closed" && !shut) add("fix", `${w}是 ${Dates.label(d, biz)}，有開。`, w);
      }
      // 每週幾公休
      const weekly = [...c.matchAll(/(?<![（(])(?:週|星期|禮拜|周)([日天一二三四五六])/g)];
      if (/每(週|周|星期|禮拜)|固定|公休/.test(c) || (weekly.length && m && !findDates(c, biz).length)) for (const k of weekly) {
        const day = Dates.WEEK.indexOf(k[1] === "天" ? "日" : k[1]), off7 = shop.weeklyOff.includes(day);
        const want = shop.weeklyOff.map((i) => "週" + Dates.WEEK[i]).join("、") || "沒有固定公休";
        if (m === "closed" && !off7 && !(off.some((d) => Dates.weekday(d) === day) && !/公休|每/.test(c))) add("fix", `「${k[0]}」不是公休日，店家資料是${want}公休。`, k[0]);
        if (m === "open" && off7) add("fix", `「${k[0]}」是公休日。`, k[0]);
      }
    }
    if (saysNoon && openDates.length && !openDates.some((d) => Dates.hasNoon(d, shop))) add("fix", `${Dates.label(openDates[0], biz)}中午沒開，只有 ${shop.open}–${shop.close}。`, shop.noonOpen);

    // 6. 電話和地址
    const tel = text.match(/0\d[\d\- ]{7,10}\d/);
    if (tel && tel[0].replace(/\D/g, "") !== shop.phone.replace(/\D/g, "")) add("fix", `電話不對，是 ${shop.phone}。`, tel[0]);
    const road = text.match(/自立路\s*\d+\s*巷\s*\d+\s*號/);
    if (road && !shop.address.replace(/\s/g, "").includes(road[0].replace(/\s/g, ""))) add("fix", `地址不對，是${shop.address}。`, road[0]);

    // 7. 密語、Google 的語氣
    if (!text.includes(rule.code)) add("look", `密語「${rule.code}」不見了，會不知道客人從哪裡來。`);
    if (ch === "google" && /酒酒|哈哈|呵呵|XD/i.test(text)) add("look", "Google 商家只講資訊，玩笑和酒酒留給別張。", "酒酒");
    return issues;
  };

  return { run, zhNum };
})();
if (typeof module !== "undefined") module.exports = Check;
