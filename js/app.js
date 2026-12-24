/* 畫面：把收工單、五張貼文、核對接在一起 */
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const KEYS = Object.keys(CHANNELS);
  const TICKS = ["M4 19c3 3 5 7 7 11C15 19 23 9 34 2", "M3 21c4 1 6 5 8 8C14 20 21 8 31 4", "M5 18c2 4 4 8 5 12C15 21 25 10 35 5"];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 存在手機裡的資料 ---------- */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 無痕模式存不了也能用 */ } }
  };
  // 網址加 ?now=2026-12-29T23:30 可以假裝是那個時間，測試用
  const fake = Date.parse((new URLSearchParams(location.search).get("now") || "") + "+08:00");
  const today = () => Dates.businessDay(isNaN(fake) ? Date.now() : fake);

  const biz = today();
  let shop = { ...DEFAULT_SHOP, ...store.get("sgd-shop") };
  // 一打開就先勾好這三件事
  const fresh = () => ({ today: ["很冷"], sold: ["藥膳"], cat: ["睡整天"], off: [], dish: "", quote: "", note: "" });
  const saved = store.get("sgd-day");
  const same = saved && saved.biz === biz;
  let sheet = same ? { ...fresh(), ...saved.sheet } : fresh();
  /* 每張貼文：text 現在的字、auto 上次自動寫的字、v 第幾種說法、
     undo 剛被蓋掉的手寫版，可以拿回來、
     stale 收工單改過但這張沒跟上、keep 老闆說要留著的那一版、ask 正在問要不要蓋掉 */
  const tickets = {};
  KEYS.forEach((k) => { tickets[k] = { v: 0, text: "", auto: "", left: [], slides: [], seen: "", stale: false, keep: "", ask: false, undo: "", ...(same && saved.tickets[k]) }; });
  let current = "ig";
  const edited = (t) => t.text !== t.auto;
  const save = () => store.set("sgd-day", { biz, sheet, tickets });

  /* ---------- 收工單 ---------- */
  let n = 0;
  document.querySelectorAll(".opts").forEach((box) => {
    box.dataset.items.split(",").forEach((name) => {
      const label = el("label", { className: "opt" });
      label.innerHTML = `<input type="checkbox" name="${box.dataset.group}" value="${name}"><span class="box"><svg viewBox="0 0 36 34" aria-hidden="true"><path d="${TICKS[n++ % 3]}"/></svg></span>${name}`;
      box.append(label);
    });
  });
  const fillSheet = () => {
    document.querySelectorAll(".opts input").forEach((i) => { i.checked = sheet[i.name].includes(i.value); });
    ["dish", "quote", "note"].forEach((k) => { $("f-" + k).value = sheet[k]; });
    drawOff();
  };
  $("sheet").addEventListener("submit", (e) => e.preventDefault());
  $("sheet").addEventListener("input", (e) => {
    const i = e.target;
    if (i.type === "checkbox") sheet[i.name] = [...document.querySelectorAll(`.opts input[name=${i.name}]:checked`)].map((x) => x.value);
    else if (i.name) sheet[i.name] = i.value;
    // 打字時只換文字，勾選時單子才晃
    refresh(i.type === "checkbox");
  });
  $("wipe").addEventListener("click", () => {
    sheet = { today: [], sold: [], cat: [], off: [], dish: "", quote: "", note: "" };
    fillSheet(); drawCal(); refresh(true);
  });

  /* 店休月曆：一次看五週 */
  let page = 0;
  const drawOff = () => {
    const blocks = Dates.closures(biz, shop, sheet.off), b = $("off-btn");
    b.classList.toggle("on", blocks.length > 0);
    b.textContent = blocks.length ? blocks.map((x) => Dates.label(x.start, biz) + (x.days.length > 1 ? `到 ${Dates.label(x.end, biz)}` : "")).join("、") : "選日期";
  };
  const drawCal = () => {
    const cal = $("cal"), focus = document.activeElement?.dataset?.d;
    cal.replaceChildren();
    const first = Dates.add(biz, -Dates.weekday(biz) + page * 35), last = Dates.add(first, 34);
    const ym = (d) => `${+d.slice(0, 4)}/${+d.slice(5, 7)}`;
    const title = ym(first) === ym(last) ? ym(first) : `${ym(first)} 到 ${ym(last)}`;
    const go = (t, step, off) => el("button", { type: "button", textContent: t, disabled: off, onclick: () => { page += step; drawCal(); } });
    cal.append(el("div", { className: "cal-head" }, go("前五週", -1, page === 0), el("span", { textContent: title }), go("後五週", 1, page === 3)));
    const grid = el("div", { className: "cal-grid" });
    [...Dates.WEEK].forEach((w) => grid.append(el("span", { textContent: w })));
    for (let i = 0; i < 35; i++) {
      const d = Dates.add(first, i), day = +d.slice(8), weekly = Dates.isWeeklyOff(d, shop), on = sheet.off.includes(d);
      const b = el("button", { type: "button", disabled: d < biz });
      b.innerHTML = `<svg viewBox="0 0 46 46" aria-hidden="true" preserveAspectRatio="none"><path d="M30 5C14 1 3 12 4 25C5 38 17 44 28 41C41 37 45 22 38 11C33 4 22 2 13 8"/></svg>${day === 1 || i === 0 ? `${+d.slice(5, 7)}/${day}` : day}${weekly ? "<small>公休</small>" : ""}`;
      b.dataset.d = d;
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", Dates.label(d, biz) + (weekly ? "，本來就公休" : "") + (on ? "，店休" : ""));
      b.onclick = () => { sheet.off = on ? sheet.off.filter((x) => x !== d) : [...sheet.off, d].sort(); drawOff(); drawCal(); refresh(true); };
      grid.append(b);
    }
    cal.append(grid);
    Dates.closures(biz, shop, sheet.off).forEach((b) => {
      const p = Copy.closureParts(b, biz);
      cal.append(el("p", { textContent: [p.range, p.last, p.reopen && `${p.reopen}開`].filter(Boolean).join("，") + "。" }));
    });
    if (focus) cal.querySelector(`[data-d="${focus}"]`)?.focus();
  };
  $("off-btn").addEventListener("click", () => {
    const open = $("cal").hidden;
    $("cal").hidden = !open; $("off-btn").setAttribute("aria-expanded", open);
    if (open) drawCal();
  });

  /* ---------- 五張貼文 ---------- */
  const ui = {};
  KEYS.forEach((k) => {
    const c = CHANNELS[k];
    const stub = el("button", { type: "button", className: `stub ${{ white: "w", yellow: "y", rose: "r" }[c.paper]}` });
    stub.onclick = () => { show(k, true); };
    $("stubs").append(stub);
    const card = el("article", { className: `ticket ${{ white: "w", yellow: "y", rose: "r" }[c.paper]}` });
    card.dataset.ch = k; card.setAttribute("aria-labelledby", "h-" + k);
    card.innerHTML = `<header class="t-head"><h2 id="h-${k}">${c.name}</h2><span class="code">密語<b>「${c.code}」</b></span><span class="mark" aria-live="polite"></span></header>
      ${k === "ig" ? '<ul class="slides" aria-label="輪播圖"></ul>' : ""}
      <textarea class="post" aria-label="${c.name}貼文，可以直接改" spellcheck="false" rows="3"></textarea>
      <p class="meta"></p><ul class="issues" hidden></ul><div class="ask" hidden></div>
      <div class="acts"><button class="btn again" type="button">換個說法</button><button class="btn main copy" type="button">複製這張</button>${k === "ig" ? '<button class="btn save" type="button">存輪播圖</button>' : ""}</div>`;
    $("tickets").append(card);
    const q = (s) => card.querySelector(s);
    ui[k] = { stub, card, mark: q(".mark"), post: q(".post"), meta: q(".meta"), issues: q(".issues"), ask: q(".ask"), copy: q(".copy"), again: q(".again"), slides: q(".slides"), save: q(".save") };
    const t = tickets[k], u = ui[k];
    u.post.addEventListener("input", () => { t.text = u.post.value; t.ask = false; t.undo = ""; draw(k); save(); });
    u.again.onclick = () => {
      // 手動改過的不能直接蓋掉，先問
      if (edited(t)) { t.ask = true; draw(k); u.ask.querySelector("button").focus(); return; }
      t.v++; rewrite(k); swing(k);
    };
    u.copy.onclick = () => copyText(t.text, u.copy, "複製好了");
    if (u.save) u.save.onclick = () => saveImages(pictures);
  });

  /* 照現在的勾選寫一張 */
  const compose = (k) => Copy.write(k, sheet, shop, biz, tickets[k].v);
  const rewrite = (k) => {
    const t = tickets[k], r = compose(k);
    Object.assign(t, { text: r.text, auto: r.text, left: r.left, stale: false, keep: "", ask: false, seen: "", undo: "" });
    if (k === "ig") { t.slides = Copy.slides(sheet, shop, biz); drawSlides(); }
    draw(k); save();
  };

  /* 收工單改了：沒動過的跟著重寫，手動改過的留著並問老闆 */
  const refresh = (move) => {
    const changed = [];
    KEYS.forEach((k) => {
      const t = tickets[k], next = compose(k).text;
      if (edited(t)) { t.stale = next !== t.auto && next !== t.keep; draw(k); return; }
      const pics = k === "ig" && JSON.stringify(Copy.slides(sheet, shop, biz)) !== JSON.stringify(t.slides);
      if (next !== t.auto || pics) { rewrite(k); changed.push(k); }
    });
    save();
    if (move) changed.forEach((k, i) => setTimeout(() => swing(k), i * 45));
  };

  const play = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); node.addEventListener("animationend", () => node.classList.remove(cls), { once: true }); };
  const swing = (k) => { if (calm.matches) return; play(ui[k].stub, "sway"); play(ui[k].card, "hang"); };

  const grow = (area) => { area.style.height = "auto"; area.style.height = Math.max(60, Math.ceil(area.scrollHeight / 30) * 30) + "px"; };
  const STAMP = '<svg class="stamp" viewBox="0 0 92 43" role="img" aria-label="已核對"><g filter="url(#rough)"><rect x="2.5" y="2.5" width="87" height="38" fill="none" stroke="currentColor" stroke-width="3"/><text x="47" y="30" text-anchor="middle" font-family="Noto Serif TC,PMingLiU,serif" font-weight="900" font-size="23" letter-spacing="2" fill="currentColor">已核對</text></g></svg>';

  const draw = (k) => {
    const t = tickets[k], u = ui[k], c = CHANNELS[k];
    if (u.post.value !== t.text) u.post.value = t.text;
    grow(u.post);
    const all = Check.run(k, t.text, { shop, biz, off: sheet.off, typed: [sheet.dish, sheet.quote, sheet.note].join(" "), slides: t.slides });
    const looks = all.filter((i) => i.level === "look").map((i) => i.msg).join("|");
    const issues = all.filter((i) => i.level === "fix" || looks !== t.seen); // 老闆說看過了，就不再提醒同一件
    const fixes = issues.filter((i) => i.level === "fix").length;

    // 蓋章，或寫出還有幾處
    const state = issues.length ? (fixes ? `要改 ${fixes} 處` : "再看一次") : "ok";
    if (u.mark.dataset.state !== state) {
      const was = u.mark.dataset.state;
      u.mark.dataset.state = state;
      u.mark.className = "mark" + (issues.length ? " todo" : "");
      u.mark.innerHTML = issues.length ? state : STAMP;
      if (was && !issues.length && !calm.matches) play(u.mark.firstChild, "press");
      u.stub.innerHTML = `${c.name.split(" ")[0]}<i class="${issues.length ? "no" : ""}">${issues.length ? (fixes ? "要改" : "再看") : "核"}</i>`;
      u.stub.setAttribute("aria-label", `${u.stub.innerText.replace(/\s+/g, " ").trim()}，${issues.length ? state : "已核對"}`);
    }
    u.issues.hidden = !issues.length;
    u.issues.replaceChildren(...issues.map((i) => {
      const li = el("li", {}, el("span", { textContent: i.msg }));
      const at = i.find ? t.text.indexOf(i.find) : -1;
      if (at >= 0) li.append(el("button", { type: "button", className: "mini", textContent: "找到它", onclick: () => { u.post.focus(); u.post.setSelectionRange(at, at + i.find.length); } }));
      return li;
    }));
    if (issues.length && !fixes) u.issues.append(el("li", {}, el("span"), el("button", { type: "button", className: "mini", textContent: "看過了，沒問題", onclick: () => { t.seen = looks; draw(k); save(); u.copy.focus(); } })));

    // 字數、沒寫進去的事
    const count = c.maxLines ? `${t.text.split("\n").filter((l) => l.trim()).length} 行，上限 ${c.maxLines} 行` : c.maxChars ? `${countChars(t.text)} 字，上限 ${c.maxChars} 字` : `${countChars(t.text)} 字`;
    u.meta.textContent = count + "。" + (t.left.length && !edited(t) ? `${k === "line" ? "LINE 只講最重要的一件事" : "放不下"}，沒寫：${t.left.join("、")}。` : "");

    // 改過的單子要不要重寫，由老闆決定
    u.ask.hidden = !(t.stale || t.ask || t.undo);
    const btn = (textContent, onclick) => el("button", { type: "button", className: "mini", textContent, onclick });
    if (t.undo && !t.stale && !t.ask) {
      u.ask.replaceChildren(el("p", { textContent: "重寫好了。" }), el("div", {}, btn("拿回我改的", () => { t.text = t.undo; t.undo = ""; draw(k); save(); u.post.focus({ preventScroll: true }); })));
    } else if (!u.ask.hidden) {
      const mine = t.text;
      const over = () => {
        if (t.ask) t.v++;
        rewrite(k); t.undo = mine; draw(k); save(); swing(k);
        u.ask.querySelector("button").focus({ preventScroll: true });
      };
      const keep = () => { t.keep = compose(k).text; t.stale = t.ask = false; draw(k); save(); u.copy.focus({ preventScroll: true }); };
      u.ask.replaceChildren(el("p", { textContent: t.ask ? "這張你改過，換說法會蓋掉你寫的。" : "收工單改了，這張你自己改過，所以沒動它。" }),
        el("div", {}, btn(t.ask ? "蓋掉，換說法" : "照新的重寫", over), btn("留著我寫的", keep)));
    }
  };

  /* 手機上切換單子 */
  const show = (k, jump) => {
    current = k;
    KEYS.forEach((x) => { ui[x].card.classList.toggle("on", x === k); x === k ? ui[x].stub.setAttribute("aria-current", "true") : ui[x].stub.removeAttribute("aria-current"); });
    grow(ui[k].post);
    if (!jump) return;
    const y = ui[k].card.getBoundingClientRect().top + scrollY - $("rail").offsetHeight;
    scrollTo({ top: y, behavior: calm.matches ? "auto" : "smooth" });
    swing(k);
  };

  /* ---------- 輪播圖 ---------- */
  let pictures = [], job = 0, timer = 0;
  const drawSlides = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const mine = ++job, list = tickets.ig.slides, made = await Slides.render(list, shop);
      if (mine !== job) return; // 畫到一半又改了，丟掉舊的
      pictures.forEach((p) => URL.revokeObjectURL(p.url));
      pictures = made.map((p, i) => ({ ...p, url: URL.createObjectURL(p.blob), name: `收工單-${biz}-${i + 1}.png` }));
      ui.ig.slides.replaceChildren(...pictures.map((p, i) => el("li", {}, el("button", { type: "button", onclick: () => view(i) }, el("img", { src: p.url, alt: p.alt, width: 1080, height: 1350 })))));
      ui.ig.save.textContent = `存 ${pictures.length} 張輪播圖`;
    }, 180);
  };
  let at = 0;
  const view = (i) => {
    at = (i + pictures.length) % pictures.length;
    $("viewer-img").src = pictures[at].url; $("viewer-img").alt = pictures[at].alt;
    if (!$("viewer").open) $("viewer").showModal();
  };
  $("viewer-prev").onclick = () => view(at - 1);
  $("viewer-next").onclick = () => view(at + 1);
  $("viewer-close").onclick = () => $("viewer").close();
  $("viewer-save").onclick = () => saveImages([pictures[at]]);
  $("viewer").addEventListener("click", (e) => { if (e.target === $("viewer")) $("viewer").close(); });

  /* 手機用分享選單存進相簿，電腦直接下載 */
  const saveImages = async (list) => {
    if (!list.length) return toast("圖還在畫，等一下");
    const files = list.map((p) => new File([p.blob], p.name, { type: "image/png" }));
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) {
      try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    for (const p of list) { const a = el("a", { href: p.url, download: p.name }); document.body.append(a); a.click(); a.remove(); await new Promise((ok) => setTimeout(ok, 250)); }
    toast(`存了 ${list.length} 張`);
  };

  /* ---------- 複製與提示 ---------- */
  let toastTimer = 0;
  const toast = (msg) => {
    const t = $("toast"); t.replaceChildren(msg); t.classList.add("on"); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2200);
  };
  const copyText = async (text, btn, done) => {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch {
      // 舊手機的做法
      const a = el("textarea", { value: text }); a.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(a); a.select();
      ok = document.execCommand("copy"); a.remove(); btn.focus();
    }
    toast(ok ? done : "複製不了，請長按文字自己選取");
  };
  $("polish").onclick = () => copyText(Copy.prompt(sheet, shop, biz, Object.fromEntries(KEYS.map((k) => [k, tickets[k].text]))), $("polish"), "指令複製好了，去 Claude 貼上");

  /* ---------- 店家資料 ---------- */
  const FIELDS = [["name", "店名"], ["address", "地址"], ["way", "怎麼來"], ["phone", "電話", "tel"],
    [["open", "晚上開門", "time"], ["close", "晚上打烊", "time"]], [["noonOpen", "中午開門", "time"], ["noonClose", "中午打烊", "time"]],
    ["noonDays", "中午加開", "days"], ["weeklyOff", "每週公休", "days"],
    [["price", "單人鍋（元）", "number"], ["fee", "內用清潔費（%）", "number"]], [["seats", "座位（個）", "number"], ["pots", "每天幾鍋", "number"]],
    ["soups", "湯底", "area"], [["volcanoPrice", "月見火山鍋（元）", "number"], ["volcanoLimit", "每日限量（份）", "number"]], ["story", "店的事", "area"]];
  const field = ([key, name, type]) => {
    if (type === "days") {
      const f = el("fieldset", { className: "f" }, el("legend", { textContent: name })), d = el("div", { className: "days" });
      [1, 2, 3, 4, 5, 6, 0].forEach((i) => d.append(el("label", {}, el("input", { type: "checkbox", name: key, value: i, checked: shop[key].includes(i) }), Dates.WEEK[i])));
      f.append(d); return f;
    }
    const i = type === "area" ? el("textarea", { rows: 3 }) : el("input", { type: type === "number" ? "text" : type || "text" });
    if (type === "number") i.inputMode = "numeric";
    i.name = key; i.value = shop[key]; i.dataset.type = type || "text";
    return el("label", { className: "f" }, el("span", { textContent: name }), i);
  };
  const drawShop = () => {
    $("shop-form").replaceChildren(...FIELDS.map((f) => (Array.isArray(f[0]) ? el("div", { className: "pair" }, ...f.map(field)) : field(f))),
      el("button", { type: "button", className: "mini", textContent: "改回原本的資料", onclick: () => { shop = { ...DEFAULT_SHOP }; store.set("sgd-shop", shop); drawShop(); changedShop(); toast("改回原本的資料了"); } }));
  };
  const changedShop = () => { drawOff(); if (!$("cal").hidden) drawCal(); refresh(false); KEYS.forEach(draw); };
  $("shop-form").addEventListener("submit", (e) => e.preventDefault());
  $("shop-form").addEventListener("change", (e) => {
    const i = e.target, wrap = i.closest(".f"); let v = i.value.trim(), err = "";
    wrap.querySelector(".f-err")?.remove(); i.removeAttribute("aria-invalid");
    if (i.type === "checkbox") {
      v = [...$("shop-form").querySelectorAll(`[name=${i.name}]:checked`)].map((x) => +x.value);
      if (i.name === "weeklyOff" && v.length === 7) err = "七天都公休就沒得開了。";
    } else if (!v) err = "這格不能空著，先用原本的。";
    else if (i.dataset.type === "number") { if (/^\d{1,5}$/.test(v)) v = +v; else err = "這格要填數字，先用原本的。"; }
    if (err) { if (i.type !== "checkbox") i.setAttribute("aria-invalid", "true"); wrap.append(el("span", { className: "f-err", role: "alert", textContent: err })); return; }
    shop = { ...shop, [i.name]: v }; store.set("sgd-shop", shop); changedShop();
  });

  /* ---------- 開店 ---------- */
  $("biz-day").textContent = Dates.label(biz);
  fillSheet(); drawShop();
  KEYS.forEach((k) => { if (!tickets[k].auto) rewrite(k); else draw(k); });
  drawSlides(); show(current); refresh(false);
  document.fonts.ready.then(() => KEYS.forEach((k) => grow(ui[k].post)));
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; KEYS.forEach((k) => grow(ui[k].post)); } });
  // 手機放著沒關、過了早上 6 點，再打開時換一張新的
  document.addEventListener("visibilitychange", () => { if (!document.hidden && today() !== biz) location.reload(); });
})();
