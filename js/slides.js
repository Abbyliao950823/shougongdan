/* 輪播圖：在瀏覽器裡用畫布畫成 1080×1350 的手寫收工單，不會上傳 */
const Slides = (() => {
  const W = 1080, H = 1350;
  const PINK = "#f8d0d6", RED = "#a51d2a", PEN = "#1d3c9c";
  const MING = '"Noto Serif TC","PMingLiU",serif', HAND = '"Iansui","LXGW WenKai TC","DFKai-SB",cursive', PRINT = '"Noto Sans TC","Microsoft JhengHei",sans-serif';
  const TICKS = ["M4 19c3 3 5 7 7 11C15 19 23 9 34 2", "M3 21c4 1 6 5 8 8C14 20 21 8 31 4", "M5 18c2 4 4 8 5 12C15 21 25 10 35 5"];

  /* 每張固定的假亂數，重畫時筆跡才不會跳來跳去 */
  const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const paper = (g, r) => {
    g.fillStyle = PINK; g.fillRect(0, 0, W, H);
    // 複寫紙的纖維和小墨點
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(165,29,42,.07)" : "rgba(255,255,255,.28)";
      g.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 1.5);
    }
  };
  const line = (g, x1, y1, x2, y2, w = 3) => { g.strokeStyle = RED; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const box = (g, x, y, w, h, lw = 6) => { g.strokeStyle = RED; g.lineWidth = lw; g.strokeRect(x, y, w, h); };
  const print = (g, t, x, y, size, { font = MING, weight = 700, align = "left", gap = 0 } = {}) => {
    g.fillStyle = RED; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = gap + "px";
    g.fillText(t, x, y);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  };
  /* 手寫：一個字一個字放，稍微歪一點 */
  const hand = (g, t, x, y, size, r) => {
    g.fillStyle = PEN; g.font = `400 ${size}px ${HAND}`; g.textAlign = "left"; g.textBaseline = "alphabetic";
    for (const c of t) {
      const w = g.measureText(c).width;
      g.save(); g.translate(x + w / 2, y + (r() - 0.5) * size * 0.06); g.rotate((r() - 0.5) * 0.07); g.fillText(c, -w / 2, 0); g.restore();
      x += w;
    }
    return x;
  };
  const stroke = (g, d, x, y, scale, width = 2.7) => {
    g.save(); g.translate(x, y); g.scale(scale, scale); g.strokeStyle = PEN; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); g.restore();
  };
  /* 依寬度換行；數字、英文、括號裡的星期不拆開 */
  const wrap = (g, text, size, max) => {
    g.font = `400 ${size}px ${HAND}`;
    const out = []; let cur = "";
    for (const w of text.match(/[\d\/:–.]+(?:（.）)?|[A-Za-z]+|./gu) || []) {
      const noHead = /^[，。、！？」』）：；]$/.test(w);
      if (cur && !noHead && g.measureText(cur + w).width > max) { out.push(cur); cur = ""; }
      cur += w;
    }
    if (cur) out.push(cur);
    return out;
  };

  /* 酒酒的塗鴉（原子筆線條）。暹羅貓的耳朵、臉、尾巴尖塗深 */
  const CAT = {
    睡整天: { line: ["M30 96C22 62 60 34 112 36C168 38 206 66 200 100C196 124 160 130 110 130C64 130 36 122 30 96Z", "M44 78C38 62 40 48 46 38L64 54C72 51 82 51 90 54L106 40C112 52 112 68 106 80C100 98 52 98 44 78Z", "M58 72c4 4 9 4 12 0M82 72c4 4 9 4 12 0", "M75 79l3 3 3-3M78 82v4", "M198 104C206 124 176 138 128 138C100 138 84 134 76 126", "M150 50c12 4 22 10 28 20M160 44c10 3 18 8 24 15"],
      dark: ["M46 38L64 54L46 62Z", "M106 40L90 54L108 62Z", "M76 126C84 134 96 137 110 138L108 130C96 130 86 128 80 122Z"], extra: ["M126 22h14l-14 14h14M150 4h18l-18 18h18"] },
    討貓條: { line: ["M84 140C66 118 70 88 86 76M150 140C166 116 160 88 146 76", "M78 62C72 44 74 26 80 14L98 30C108 26 122 26 132 30L150 14C156 28 158 46 150 62C142 84 88 84 78 62Z", "M94 50a4 5 0 1 0 8 0a4 5 0 1 0-8 0M126 50a4 5 0 1 0 8 0a4 5 0 1 0-8 0", "M111 60l4 4 4-4M115 64c-2 6-8 6-10 3M115 64c2 6 8 6 10 3", "M100 140c0-14 2-24 6-34M118 140c4-18 14-34 34-42c8-3 12 4 6 9c-12 8-18 18-20 33", "M84 140h66", "M178 60l26 40M186 54l26 40M178 60l8-6M204 100l8-6"],
      dark: ["M80 14L98 30L78 42Z", "M150 14L132 30L153 42Z", "M106 60h18l-4 12h-10Z"], extra: [] },
    誰都不理: { line: ["M76 138C62 104 78 74 98 62M154 138C168 104 152 74 132 62", "M86 46C82 32 84 18 88 8L102 22C110 19 122 19 130 22L144 8C148 20 150 34 144 48C136 66 94 66 86 46Z", "M76 138C96 144 134 144 154 138", "M150 128C176 134 196 124 194 104C192 92 180 94 182 104", "M115 72c-2 18-2 34 0 48"],
      dark: ["M88 8L102 22L86 32Z", "M144 8L130 22L147 32Z", "M194 104C192 92 180 94 182 104L186 112Z"], extra: ["M40 40h14M36 54h12M178 30h14M184 44h12"] }
  };
  const cat = (g, kind, x, y, s) => {
    const c = CAT[kind]; if (!c) return;
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = PEN; g.lineCap = g.lineJoin = "round"; g.lineWidth = 2.6;
    [...c.line, ...c.extra].forEach((d) => g.stroke(new Path2D(d)));
    // 塗深的地方用密密的斜線，像原子筆塗的
    c.dark.forEach((d) => { g.save(); g.clip(new Path2D(d)); g.lineWidth = 1.7; g.beginPath(); for (let i = -160; i < 260; i += 2.6) { g.moveTo(i, 0); g.lineTo(i + 60, 160); } g.stroke(); g.restore(); g.lineWidth = 2; g.stroke(new Path2D(d)); });
    g.restore();
  };

  const footer = (g, shop) => { print(g, shop.name, 70, 1290, 40, { weight: 900, gap: 3 }); print(g, "秀朗橋站", 1010, 1288, 34, { font: PRINT, weight: 500, align: "right" }); };

  /* 封面：整張收工單，勾了什麼就畫什麼 */
  const cover = (g, s, shop, r) => {
    print(g, "收工單", 66, 160, 104, { weight: 900, gap: 16 });
    print(g, "營業日", 600, 152, 40, { font: PRINT, weight: 500 }); hand(g, Dates.label(s.biz), 738, 154, 50, r); line(g, 600, 176, 1010, 176);
    const x0 = 70, x1 = 1010, col = 245, top = 210;
    const sh = s.sheet, base = s.biz;
    const rows = [["今天", ["很冷", "下雨", "客滿", "很安靜"], sh.today], ["賣完", ["藥膳", "蒙古", "麻辣", "月見火山鍋"], sh.sold], ["新菜", Copy.unquote(sh.dish)], ["酒酒", ["睡整天", "討貓條", "誰都不理"], sh.cat],
      ["店休", Dates.closures(base, shop, sh.off).map((b) => Dates.label(b.start, base) + (b.days.length > 1 ? `到 ${Dates.label(b.end, base)}` : "")).join("、")], ["客人說", Copy.unquote(sh.quote)], ["備註", (sh.note || "").trim()]];
    const h = 112; let y = top, k = 0;
    for (const [name, val, on] of rows) {
      const two = Array.isArray(val) && val.length === 4, rh = two ? h * 2 : h;
      if (y > top) line(g, x0, y, x1, y);
      print(g, name, (x0 + col) / 2, y + rh / 2 + 17, 46, { align: "center" });
      if (Array.isArray(val)) {
        const per = two ? 2 : 3, widths = two ? [382, 383] : [248, 248, 269]; let cx = col;
        val.forEach((t, i) => {
          if (i % per === 0) cx = col;
          const cy = y + Math.floor(i / per) * h, w = widths[i % per];
          if (i % per) line(g, cx, cy, cx, cy + h);
          if (two && i === 2) line(g, col, cy, x1, cy);
          g.strokeStyle = RED; g.lineWidth = 4; g.strokeRect(cx + 22, cy + h / 2 - 22, 44, 44);
          print(g, t, cx + 82, cy + h / 2 + 16, two ? 46 : 41, { font: PRINT, weight: 500 });
          if (on.includes(t)) stroke(g, TICKS[k++ % 3], cx + 14, cy + h / 2 - 54, 2.55);
          cx += w;
        });
      } else if (val) {
        let size = 60; const room = x1 - col - 40; let ls;
        while ((ls = wrap(g, val, size, room)).length > (size > 42 ? 1 : 2) && size > 34) size -= 2;
        if (ls.length > 2) ls = [ls[0], ls[1].slice(0, -1) + "…"];
        ls.forEach((t, i) => hand(g, t, col + 22, y + h / 2 + size * 0.35 + (i - (ls.length - 1) / 2) * size * 1.12, size, r));
      }
      y += rh;
    }
    box(g, x0, top, x1 - x0, y - top); line(g, col, top, col, y);
    footer(g, shop);
  };

  /* 內頁：一張只講一件事 */
  const topic = (g, s, shop, r) => {
    print(g, "收工單", 66, 138, 74, { weight: 900, gap: 11 });
    const x0 = 70, y0 = 190, x1 = 1010, y1 = 1215, col = 210;
    // 左欄標題直排
    const chars = [...s.label]; chars.forEach((c, i) => print(g, c, (x0 + col) / 2, (y0 + y1) / 2 + 26 + (i - (chars.length - 1) / 2) * 96, 72, { align: "center" }));
    const smallH = s.small.length ? 60 + s.small.length * 76 : 0, catH = s.cat ? 400 : 0;
    const areaH = y1 - y0 - smallH - catH, room = x1 - col - 90;
    let size = 176, ls, lonely;
    do { size -= 4;
      const parts = s.lines.map((t) => wrap(g, t, size, room));
      ls = parts.flat();
      lonely = size > 84 && parts.some((p) => p.length > 1 && [...p.at(-1)].length <= 2); // 別讓一兩個字自己一行
    } while ((lonely || ls.length * size * 1.45 > areaH || ls.some((t) => (g.font = `400 ${size}px ${HAND}`, g.measureText(t).width > room + size * 0.5))) && size > 44);
    const step = Math.max(size * 1.45, Math.min(areaH / (ls.length + 0.4), size * 1.8));
    let y = y0 + (areaH - ls.length * step) / 2;
    for (const t of ls) { y += step; line(g, col, y, x1, y, 2); hand(g, t, col + 44, y - step * 0.22, size, r); }
    if (s.cat) cat(g, s.cat, col + 150, y1 - catH - smallH + 10, 2.45);
    if (s.small.length) {
      let sy = y1 - smallH; line(g, col, sy, x1, sy); sy += 14;
      for (const t of s.small) { let z = 52; g.font = `400 ${z}px ${HAND}`; while (g.measureText(t).width > x1 - col - 60 && z > 28) g.font = `400 ${--z}px ${HAND}`; sy += 76; hand(g, t, col + 34, sy, z, r); }
    }
    box(g, x0, y0, x1 - x0, y1 - y0); line(g, col, y0, col, y1);
    footer(g, shop);
  };

  /* 畫成圖檔 */
  const render = async (list, shop) => {
    const text = JSON.stringify(list) + shop.name + "收工單營業日今天賣完新菜酒酒店休客人說備註很冷下雨客滿安靜藥膳蒙古麻辣月見火山鍋睡整天討貓條誰都不理秀朗橋站0123456789/（）…";
    // 等字型下載好再畫，斷線時就用手機內建的字
    const wait = Promise.all([`400 60px Iansui`, `700 60px "Noto Serif TC"`, `900 60px "Noto Serif TC"`, `500 60px "Noto Sans TC"`].map((f) => document.fonts.load(f, text))).catch(() => {});
    await Promise.race([wait, new Promise((ok) => setTimeout(ok, 6000))]);
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d"), r = rand(97 + i * 131);
      paper(g, r); (list[i].type === "cover" ? cover : topic)(g, list[i], shop, r);
      out.push({ alt: list[i].alt, blob: await new Promise((ok) => c.toBlob(ok, "image/png")) });
    }
    return out;
  };
  return { render };
})();
