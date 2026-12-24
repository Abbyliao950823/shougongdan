/* 日期計算
   所有日期都用「2026-12-31」這種文字表示，計算時一律用 UTC，
   就不會因為手機時區不同而差一天。 */
const Dates = (() => {
  const DAY = 86400000;
  const WEEK = "日一二三四五六";

  const toMs = (d) => Date.parse(d + "T00:00:00Z");
  const toStr = (ms) => new Date(ms).toISOString().slice(0, 10);
  const add = (d, n) => toStr(toMs(d) + n * DAY);
  const weekday = (d) => new Date(toMs(d)).getUTCDay(); // 0 是星期日
  const diff = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);

  /* 營業日：先換成台灣時間（+8），再往回推 6 小時。
     所以凌晨 6 點前都還算前一天。 */
  const businessDay = (nowMs) => toStr(nowMs + 8 * 3600000 - 6 * 3600000);

  /* 顯示成 12/31（四）。跟營業日不同年時，前面加上年份。 */
  const label = (d, base) => {
    const [y, m, day] = d.split("-").map(Number);
    const year = base && base.slice(0, 4) !== d.slice(0, 4) ? y + "/" : "";
    return `${year}${m}/${day}（${WEEK[weekday(d)]}）`;
  };

  const isWeeklyOff = (d, shop) => shop.weeklyOff.includes(weekday(d));
  const isClosed = (d, shop, off) => isWeeklyOff(d, shop) || off.includes(d);
  const hasNoon = (d, shop) => shop.noonDays.includes(weekday(d));

  /* 從 d 的隔天開始找，下一個有開的日子。找 120 天還沒有就回傳 null。 */
  const nextOpen = (d, shop, off) => {
    for (let i = 1; i <= 120; i++) if (!isClosed(add(d, i), shop, off)) return add(d, i);
    return null;
  };

  /* 把店休日期整理成一段一段的連休。
     前後碰到每週公休就接在一起，例：週四店休 + 週三公休 = 連休兩天。 */
  const closures = (biz, shop, off) => {
    const blocks = [];
    const picked = [...new Set(off)].filter((d) => d >= biz).sort();
    for (const d of picked) {
      const last = blocks[blocks.length - 1];
      if (last && d <= last.end) continue; // 已經包含在上一段裡
      let start = d, end = d;
      for (let i = 0; i < 60 && isClosed(add(start, -1), shop, off); i++) start = add(start, -1);
      for (let i = 0; i < 60 && isClosed(add(end, 1), shop, off); i++) end = add(end, 1);
      const days = [];
      for (let x = start; x <= end; x = add(x, 1)) days.push(x);
      blocks.push({
        start, end, days,
        weekly: days.filter((x) => isWeeklyOff(x, shop) && !off.includes(x)),
        lastOpen: add(start, -1),       // 休前最後一天
        reopen: nextOpen(end, shop, off) // 恢復營業
      });
    }
    return blocks;
  };

  return { add, weekday, diff, businessDay, label, isWeeklyOff, isClosed, hasNoon, nextOpen, closures, WEEK };
})();
if (typeof module !== "undefined") module.exports = Dates;
