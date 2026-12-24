/* 產生貼文
   做法：每件事（店休、新菜、賣完…）各寫 2 到 3 種說法，
   再依重要順序和字數上限組合起來。沒有整篇寫好的範例。 */
const Copy = (() => {
  if (typeof require !== "undefined" && typeof window === "undefined") {
    globalThis.Dates = require("./dates.js");
    Object.assign(globalThis, require("./shop.js"));
  }

  const NUM = ["", "一", "兩", "三", "四", "五", "六", "七", "八", "九", "十"];
  const zh = (n) => NUM[n] || ` ${n} `;
  const clean = (s) => (s || "").trim().replace(/\s+/g, " ");
  const unquote = (s) => clean(s).replace(/^[「『"“]+|[」』"”]+$/g, "");
  // 老闆自己寫的句子，結尾沒標點就補一個句號
  const sentence = (s) => (/[。！？!?～~…]$/.test(s) ? s : s + "。");
  // 第 v 種說法；用完就從頭輪
  const pick = (list, v) => list[v % list.length];

  /* 賣完的品項。湯底三種都賣完就講「三種湯底」 */
  const soldNames = (sold) => {
    const soups = ["藥膳", "蒙古", "麻辣"].filter((x) => sold.includes(x));
    const items = soups.length === 3 ? ["三種湯底"] : soups;
    if (sold.includes("月見火山鍋")) items.push("月見火山鍋");
    if (!items.length) return null;
    const many = items.length > 1 || soups.length === 3;
    const text = items.length > 1 ? items.slice(0, -1).join("、") + "和" + items.at(-1) : items[0];
    return { text, all: many ? "都" : "" };
  };

  /* 一段店休的幾個說法零件 */
  const closureParts = (b, biz) => {
    const L = (d) => Dates.label(d, biz);
    const n = b.days.length;
    const range = n === 1 ? `${L(b.start)}店休`
      : n === 2 ? `${L(b.start)}、${L(b.end)}連休兩天`
      : `${L(b.start)}到 ${L(b.end)}連休${zh(n)}天`;
    const last = b.lastOpen === biz ? "今天是休前最後一天"
      : b.lastOpen > biz ? `休前最後一天是 ${L(b.lastOpen)}` : "";
    return { range, last, reopen: b.reopen ? L(b.reopen) : "" };
  };
  const join = (...parts) => parts.filter(Boolean).join("，") + "。";

  /* 每個主題 × 每個平台的說法。
     {今天} 只會在整篇第一次出現時留下，後面的自動拿掉，讀起來才不會一直重複。 */
  const topics = {
    closure(s, x, ch) {
      if (!x.blocks.length) return null;
      const all = x.blocks.map((b) => closureParts(b, x.biz));
      const back = (p, t) => (p.reopen ? `${p.reopen}${t}` : "");
      const say = (lead, tail) => lead + all.map((p) => join(p.range, p.last, back(p, tail))).join("");
      // 字數少的平台：店休日期一定要講完，休前最後一天放得下才講
      if (ch === "line" || ch === "google") {
        const short = all.map((p) => join(p.range, back(p, ch === "line" ? "再開" : "恢復營業"))).join("");
        // 好幾段店休、還是太長時，只列日期
        const tiny = x.blocks.map((b) => Dates.label(b.start, x.biz) + (b.days.length > 1 ? `到 ${Dates.label(b.end, x.biz)}` : "")).join("、") + "店休。";
        return { tiny, list: [say("", ch === "line" ? "再開" : "恢復營業"), say("", "照常營業")], short };
      }
      if (ch === "threads") return { list: [say("", "回來開店"), say("先說，", "再見"), say("行事曆記一下，", "見")] };
      if (ch === "fb") return { list: [say("先跟大家報告，", "恢復營業"), say("要約吃鍋的看一下，", "回來開店")] };
      return { list: [say("先講店休：", "恢復營業"), say("要來的朋友記一下，", "照常營業"), say("跟大家說一聲，", "回來開店")] };
    },

    dish(s, x, ch) {
      const d = unquote(s.dish);
      if (!d) return null;
      return { list: {
        ig: [`新菜上了：「${d}」。`, `菜單多了一道「${d}」。`, `有新菜，叫「${d}」。`],
        threads: [`菜單多了「${d}」，來幫我吃吃看。`, `我弄了一道新菜，叫「${d}」。`],
        fb: [`有新菜「${d}」，熟客先來試。`, `菜單多了一道「${d}」，下次來點點看。`],
        line: [`新菜「${d}」上了。`, `店裡有新菜「${d}」。`],
        google: [`新菜「${d}」供應中。`, `菜單新增「${d}」。`]
      }[ch] };
    },

    sold(s, x, ch) {
      const n = soldNames(s.sold);
      if (!n) return null;
      const t = n.text, a = n.all;
      return { list: {
        ig: [`{今天的}${t}${a}賣完了。`, `${t}{今天}${a}賣完了，謝謝大家。`, `晚來的朋友抱歉，${t}${a}賣完了。`],
        threads: [`{今天的}${t}${a}賣完了，現在來我也變不出來。`, `${t}${a}賣完了，鍋子比我先下班。`],
        fb: [`{今天的}${t}${a}賣完了，沒吃到的下次早點來。`, `${t}${a}賣完了，撲空的熟客，抱歉。`],
        line: [`今天的${t}${a}賣完了。`, `${t}今天${a}賣完了，沒吃到的抱歉。`],
        google: [`今日${t}${a}已售完。`, `${t}今日${a}已售完。`]
      }[ch] };
    },

    quote(s, x, ch) {
      const q0 = unquote(s.quote);
      if (!q0 || ch === "google") return null;
      // 客人的話結尾沒標點時，後面補上逗號或句號
      const has = /[。！？!?～~…]$/.test(q0), q = q0 + "」" + (has ? "" : "。"), qc = q0 + "」" + (has ? "" : "，");
      return { list: {
        ig: [`有客人說：「${qc}我記下來了。`, `{今天}聽到客人說：「${q}`, `客人留了一句話：「${q}`],
        threads: [`{今天}有客人跟我說：「${q}`, `客人說：「${qc}我記住了。`],
        fb: [`{今天}有客人說：「${q}`, `客人跟我說：「${qc}我記著。`],
        line: [`今天有客人說：「${q}`, `客人說：「${q}`]
      }[ch] };
    },

    weather(s, x, ch) {
      if (ch === "google" || !s.today.length) return null;
      const has = (k) => s.today.includes(k);
      const cold = has("很冷"), rain = has("下雨"), full = has("客滿"), quiet = has("很安靜");
      const sky = cold && rain ? "外面又冷又下雨" : cold ? "外面很冷" : rain ? "外面下雨" : "";
      const crowd = full && quiet ? "店裡安靜過，也客滿過" : full ? "店裡客滿" : quiet ? "店裡很安靜" : "";
      if (sky && crowd) {
        const c = full && !quiet ? "店裡還是客滿" : crowd;
        return { list: {
          ig: [`{今天}${sky}，${c}。謝謝有來的你們。`, `${sky}，${c}，謝謝你們走這一趟。`],
          threads: [`{今天}${sky}，${c}。`, `${sky}，${c}，我先坐一下。`],
          fb: [`{今天}${sky}，${c}，謝謝你們。`, `${sky}，${c}，有來的都辛苦了。`],
          line: [`今天${sky}，${c}，謝謝你們。`, `${sky}，${c}，謝謝有來的你。`]
        }[ch] };
      }
      if (sky) return { list: {
        ig: [`${sky}，謝謝你們還是走過來吃鍋。`, `{今天}${sky}，謝謝有來的每一位。`, `${sky}，還願意出門吃鍋的，謝謝你們。`],
        threads: [`${sky}，適合吃鍋，不適合出門，謝謝你們選了前面那個。`, `{今天}${sky}，我站在鍋子旁邊不想走。`],
        fb: [`${sky}，謝謝老朋友還是來了。`, `{今天}${sky}，你們還是走過來，謝謝。`],
        line: [`今天${sky}，謝謝你還是來吃鍋。`, `${sky}，想吃鍋就過來。`]
      }[ch] };
      const thanks = full && quiet ? "一個晚上兩種樣子" : full ? "沒坐到的朋友，不好意思" : "可以慢慢吃";
      return { list: {
        ig: [`{今天}${crowd}，${thanks}。`, `${crowd}，謝謝有來的你們。`],
        threads: [`{今天}${crowd}，${full && !quiet ? "我現在很想坐下" : "我跟鍋子都有休息到"}。`, `${crowd}，${thanks}。`],
        fb: [`{今天}${crowd}，${thanks}。`, `${crowd}，謝謝老朋友捧場。`],
        line: [`今天${crowd}，${thanks}。`, `${crowd}，謝謝你們。`]
      }[ch] };
    },

    cat(s, x, ch) {
      if (ch === "google" || !s.cat.length) return null;
      const key = ["睡整天", "討貓條", "誰都不理"].map((k) => (s.cat.includes(k) ? "1" : "0")).join("");
      const calm = {
        "100": ["酒酒睡了一整天，沒有要幫忙的意思。", "店貓酒酒睡了一整天，牠的班算是上完了。"],
        "010": ["酒酒一直在討貓條，比我還認真。", "店貓酒酒的工作是討貓條，{今天}有上班。"],
        "001": ["酒酒誰都不理，我也沒有例外。", "店貓酒酒{今天}誰都不理，摸不到不要難過。"],
        "110": ["酒酒睡了一整天，醒來就討貓條。", "店貓酒酒只做兩件事，睡覺和討貓條。"],
        "101": ["酒酒睡了一整天，醒著的時候誰都不理。", "店貓酒酒睡了一整天，叫牠也不理。"],
        "011": ["酒酒討完貓條就誰都不理。", "店貓酒酒只認貓條，誰都不理。"],
        "111": ["酒酒睡醒就討貓條，討完誰都不理。", "睡整天、討貓條、誰都不理，酒酒三件事都做完了。"]
      }[key];
      const joke = {
        "100": ["酒酒睡了一整天，我站了一整天，我們店分工很清楚。", "酒酒睡了一整天，薪水照領。"],
        "010": ["酒酒討貓條比我招呼客人還勤快。", "酒酒整天都在討貓條，業績比我好。"],
        "001": ["酒酒誰都不理，我這個老闆也一樣。", "酒酒誰都不理，全店架子最大的就是牠。"],
        "110": ["酒酒睡了一整天，醒來第一件事是討貓條，當貓真好。", "酒酒整天就是睡覺跟討貓條，我羨慕。"],
        "101": ["酒酒睡了一整天，醒了也不理人，到底誰是老闆。", "酒酒不是在睡，就是在不理我。"],
        "011": ["酒酒討完貓條就不認人，誰都不理。", "酒酒只跟貓條熟，跟我不熟。"],
        "111": ["酒酒睡飽討貓條，討完誰都不理，這才叫收得了工。", "睡整天、討貓條、誰都不理，酒酒的班表我也想要。"]
      }[key];
      // FB 用另一句，才不會跟 IG 一模一樣
      return { list: ch === "threads" ? joke : ch === "fb" ? [...calm].reverse() : calm };
    },

    note(s) {
      const n = clean(s.note);
      return n ? { list: [sentence(n)] } : null;
    }
  };

  /* 重要順序：店休 > 新菜 > 賣完 > 客人說的話 > 天氣人潮 > 酒酒 > 備註 */
  const ORDER = ["closure", "dish", "sold", "quote", "weather", "cat", "note"];
  const TOPIC_NAME = { closure: "店休", dish: "新菜", sold: "賣完", quote: "客人說的話", weather: "天氣人潮", cat: "酒酒", note: "備註" };

  /* 把 {今天} 處理掉：整篇只留第一個 */
  const settle = (text) => {
    let used = false;
    return text.replace(/\{(今天的?)\}|今天/g, (m, w) => {
      if (!w) { used = true; return m; }
      if (used) return "";
      used = true;
      return w;
    });
  };

  /* 下次營業。tomorrow：明天有開；covered：明天剛好在上面講過的店休裡 */
  const context = (sheet, shop, biz) => {
    const off = sheet.off || [];
    const next = Dates.nextOpen(biz, shop, off);
    const tmr = Dates.add(biz, 1);
    const blocks = Dates.closures(biz, shop, off);
    return {
      biz, shop, off, next, tmr, blocks,
      tomorrow: next === tmr,
      covered: blocks.some((b) => b.days.includes(tmr)),
      noon: next && Dates.hasNoon(next, shop),
      nextLabel: next ? Dates.label(next, biz) : "",
      tmrLabel: Dates.label(tmr, biz)
    };
  };
  const slots = (x) => {
    const night = `${x.shop.open}–${x.shop.close}`;
    return x.noon ? `${x.shop.noonOpen}–${x.shop.noonClose}、${night}` : night;
  };
  const openAt = (x) => (x.noon ? x.shop.noonOpen : x.shop.open);

  const nextLine = (x, ch, v) => {
    if (!x.next) return "下次營業的日子會再公告。";
    const L = x.nextLabel;
    if (ch === "ig") {
      const head = x.tomorrow ? pick([`明天 ${L}有開`, `明天 ${L}照常營業`], v)
        : x.covered ? `下次營業是 ${L}`
        : `明天 ${x.tmrLabel}公休，下次營業是 ${L}`;
      return [head, x.noon && `中午 ${x.shop.noonOpen}–${x.shop.noonClose}`, `晚上 ${x.shop.open}–${x.shop.close}`].filter(Boolean).join("\n");
    }
    if (ch === "google") {
      if (x.covered && x.blocks.length === 1) return `當天營業時間 ${slots(x)}。`;
      return x.tomorrow || x.covered ? `${L}營業時間 ${slots(x)}。`
        : `${x.tmrLabel}公休，${L}營業時間 ${slots(x)}。`;
    }
    if (ch === "fb") {
      return x.tomorrow ? pick([`明天 ${L}有開，${slots(x)}。`, `明天 ${L}照常，${slots(x)}。`], v)
        : x.covered ? `回來那天 ${slots(x)}。`
        : `明天 ${x.tmrLabel}公休，${L}再開，${slots(x)}。`;
    }
    // Threads、LINE 用短的
    return x.tomorrow ? `明天 ${L}${openAt(x)} 開`
      : x.covered ? `回來那天 ${openAt(x)} 開`
      : `明天公休，${L}${openAt(x)} 開`;
  };

  const codeLine = {
    ig: ["進門跟我說「酒酒」，我就知道你是看 IG 來的。", "點餐時說一聲「酒酒」，我就知道你從 IG 來。"],
    threads: ["來了說「收工」我就懂。", "進門說「收工」，我會點頭。"],
    fb: ["進門說聲「老油條」，我就知道是你們。", "熟客來報「老油條」就好。"],
    line: ["來了說「老朋友」。", "進門說「老朋友」就好。"],
    google: ["來店請報「秀朗橋」。", "到店請說「秀朗橋」。"]
  };
  const TAGS = "#中和美食 #秀朗橋站 #中和火鍋 #藥膳火鍋 #寵物友善餐廳";

  /* 主要入口：回傳文字，和因為字數放不下而沒寫的事 */
  const write = (ch, sheet, shop, biz, v = 0) => {
    const x = context(sheet, shop, biz);
    const found = ORDER.map((k) => ({ k, t: topics[k](sheet, x, ch) })).filter((o) => o.t);
    // 每個主題錯開一格，換說法時組合比較不會重複
    const items = found.map((o, i) => ({ k: o.k, text: pick(o.t.list, v + (i % 2)), alts: o.t.list, short: o.t.short, tiny: o.t.tiny }));
    const code = pick(codeLine[ch], v), next = nextLine(x, ch, v);
    const left = (used) => items.filter((i) => !used.includes(i.k)).map((i) => TOPIC_NAME[i.k]);

    if (ch === "ig") {
      const body = items.length ? items.map((i) => i.text).join("\n") : pick(["今天收工了，謝謝有來的你們。", "今天到這裡，我們收工了。"], v);
      return { text: settle([body, `${next}\n${shop.address}\n${shop.way}`, `${code}\n${TAGS}`].join("\n\n")), left: [] };
    }

    if (ch === "threads") {
      // 三行：最重要的事、酒酒或第二件事、下次營業＋密語
      const first = items[0];
      const second = items.find((i) => i.k === "cat" && i !== first) || items[1];
      const lines = [first ? first.text : pick(["今天收工了，換我坐下。", "收工，今天的我就到這裡。"], v)];
      if (second) lines.push(second.text);
      lines.push(`${next}，${code}`.replace("。，", "，"));
      return { text: settle(lines.join("\n")), left: left([first, second].filter(Boolean).map((i) => i.k)) };
    }

    if (ch === "line") {
      // 只講一件事。店休那句已經有恢復營業的日子，就不再重複下次營業
      const build = (i) => (i.k === "closure" ? i.text + code : `${i.text}${next}，${code}`).replace("。，", "，");
      const empty = pick(["今天收工了。", "今天謝謝你們。"], v) + `${next}，${code}`;
      if (!items.length) return { text: empty, left: [] };
      const fits = (t) => countChars(t) <= CHANNELS.line.maxChars;
      const top = items[0];
      const tries = [top.text, ...top.alts, top.short, top.tiny].filter(Boolean).map((text) => build({ k: top.k, text }));
      return { text: settle(tries.find(fits) || tries.at(-1)), left: left([top.k]) };
    }

    // FB、Google：照重要順序一件一件放，超過字數就跳過
    const max = CHANNELS[ch].maxChars;
    const used = [], chosen = [];
    const make = (list) => {
      const body = list.map((i) => i.text);
      if (!body.length && ch === "fb") body.push(pick(["今天收工了，謝謝老朋友。", "收工了，今天也謝謝你們。"], v));
      const price = !list.length && ch === "google" ? `單人鍋 ${shop.price} 元，內用加收 ${shop.fee}% 清潔費。` : "";
      // 店休已經把恢復營業講完，而且字數很緊時，下次營業可以省
      return settle(ch === "fb" ? body.join("") + "\n" + next + "\n" + code : body.join("") + next + price + code);
    };
    for (const i of items) {
      if (i.k === "note" && used.length < items.length - 1) continue; // 前面有更重要的放不下，備註就不搶位子
      const options = [i.text, ...i.alts, i.short, i.tiny].filter(Boolean);
      const ok = options.find((text) => countChars(make([...chosen, { ...i, text }])) <= max);
      if (ok || i.k === "closure") { chosen.push({ ...i, text: ok || i.tiny || i.text }); used.push(i.k); }
    }
    let text = make(chosen);
    if (countChars(text) > max && used.includes("closure")) text = settle(chosen.map((i) => i.text).join("") + code);
    // 只有一件事、但老闆寫得太長：照放，讓核對去提醒，不偷偷刪他的字
    if (!chosen.length && items.length) { text = make([items[0]]); used.push(items[0].k); }
    return { text, left: left(used) };
  };

  /* 輪播圖內容：封面（整張收工單）＋最多三件事＋下次營業，共 3 到 5 張 */
  const slides = (sheet, shop, biz) => {
    const x = context(sheet, shop, biz);
    const out = [{ type: "cover", alt: "", sheet: JSON.parse(JSON.stringify(sheet)), biz }];
    const L = (d) => Dates.label(d, biz);
    const mid = [];
    x.blocks.forEach((b) => mid.push({ label: "店休", lines: [
      b.days.length === 1 ? L(b.start) : `${L(b.start)}到`, ...(b.days.length > 1 ? [L(b.end)] : []),
      b.days.length > 1 ? `連休${zh(b.days.length)}天` : "休一天"],
      small: [b.lastOpen >= biz && `休前最後一天 ${L(b.lastOpen)}`, b.reopen && `${L(b.reopen)}恢復營業`].filter(Boolean) }));
    const dish = unquote(sheet.dish), quote = unquote(sheet.quote), note = clean(sheet.note), n = soldNames(sheet.sold);
    if (dish) mid.push({ label: "新菜", lines: [dish] });
    if (n) mid.push({ label: "賣完", lines: [n.text, n.all + "沒了"] });
    if (quote) mid.push({ label: "客人說", lines: [`「${quote}」`] });
    if (sheet.today.length) {
      const t = sheet.today;
      mid.push({ label: "今天", lines: [t.includes("很冷") && t.includes("下雨") ? "又冷又下雨" : t.includes("很冷") ? "很冷" : t.includes("下雨") ? "下雨" : "",
        t.includes("客滿") && t.includes("很安靜") ? "安靜過，也客滿過" : t.includes("客滿") ? "客滿" : t.includes("很安靜") ? "店裡很安靜" : ""].filter(Boolean), small: ["謝謝有來的你們"] });
    }
    if (sheet.cat.length) mid.push({ label: "酒酒", cat: sheet.cat[0], lines: [sheet.cat.map((c) => ({ 睡整天: "睡了一整天", 討貓條: "討貓條", 誰都不理: "誰都不理" }[c])).join("、")] });
    if (note) mid.push({ label: "備註", lines: [note] });
    if (!mid.length) mid.push({ label: "湯底", lines: shop.soups.replace(/（[^）]*）/g, "").split("、") , small: [`單人鍋 ${shop.price} 元，內用加收 ${shop.fee}% 清潔費`] });
    out.push(...mid.slice(0, 3).map((m) => ({ type: "topic", small: [], ...m })));
    out.push({ type: "topic", label: x.tomorrow ? "明天" : "下次", lines: x.next ? [x.nextLabel, "有開"] : ["再公告"],
      small: [x.next && slots(x), shop.address, shop.way].filter(Boolean) });
    out.forEach((s, i) => {
      s.alt = s.type === "cover"
        ? `輪播圖第 ${i + 1} 張：${L(biz)}的手寫收工單，勾了${[...sheet.today, ...sheet.sold.map((k) => k + "賣完"), ...sheet.cat.map((k) => "酒酒" + k)].join("、") || "零項"}`
        : `輪播圖第 ${i + 1} 張，手寫字：${s.label}，${[...s.lines, ...s.small].join("，")}`;
    });
    return out;
  };

  /* 交給 Claude 潤稿的指令 */
  const prompt = (sheet, shop, biz, texts) => {
    const x = context(sheet, shop, biz);
    const list = (a) => (a.length ? a.join("、") : "沒有");
    const W = (a) => a.map((d) => "週" + Dates.WEEK[d]).join("、") || "無";
    return `你是火鍋店老闆的文字幫手。請把下面五張貼文潤得更像老闆本人講話，用臺灣繁體中文。

【今天的收工單】營業日 ${Dates.label(biz)}
今天：${list(sheet.today)}
賣完：${list(sheet.sold)}
新菜：${unquote(sheet.dish) || "沒有"}
店貓酒酒：${list(sheet.cat)}
店休：${x.blocks.map((b) => { const p = closureParts(b, biz); return join(p.range, p.last, p.reopen && p.reopen + "恢復營業"); }).join("") || "沒有"}
客人說的一句話：${unquote(sheet.quote) || "沒有"}
備註：${clean(sheet.note) || "沒有"}
下次營業：${x.next ? `${x.nextLabel} ${slots(x)}` : "未定"}

【店家資料】
${shop.name}，${shop.address}，${shop.way}，${shop.phone}
每天 ${shop.open}–${shop.close}，${W(shop.noonDays)}加開 ${shop.noonOpen}–${shop.noonClose}，${W(shop.weeklyOff)}公休
單人鍋 ${shop.price} 元，內用加收 ${shop.fee}% 清潔費，約 ${shop.seats} 個座位
湯底：${shop.soups}，每天約 ${shop.pots} 鍋
月見火山鍋 ${shop.volcanoPrice} 元，每日限量 ${shop.volcanoLimit} 份
${shop.story}

【規則】
1. 重要順序：店休、新菜、賣完、客人說的話、天氣人潮、酒酒。
2. IG 寫完整版，加 5 個在地標籤。Threads 三行內，像老闆在聊天，可以拿酒酒開玩笑。FB 150 字內，寫給熟客。LINE 60 字內，只講最重要的一件事。Google 商家 80 字內，只講資訊，不開玩笑。
3. 每張都要留住密語：IG「酒酒」、Threads「收工」、FB「老油條」、LINE「老朋友」、Google「秀朗橋」。
4. 不能宣稱療效，例如治療、改善失眠、增強免疫、減肥、降血壓。補氣、活血、養生、滋補也不要用。
5. 日期、價格、營業時間照上面寫，不要改。沒寫在這裡的事不要編，也不要編客人評價。
6. 不要用表情符號，不要用行銷口號。

【目前的五張】
${Object.keys(CHANNELS).map((k) => `〔${CHANNELS[k].name}〕\n${texts[k]}`).join("\n\n")}

請直接給我五張改好的貼文，每張前面標平台名稱。`;
  };

  return { write, slides, prompt, context, closureParts, unquote };
})();
if (typeof module !== "undefined") module.exports = Copy;
