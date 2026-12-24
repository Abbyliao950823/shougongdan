/* 店家資料的預設值。老闆在頁面上改過的，會存在他自己的手機裡。 */
const DEFAULT_SHOP = {
  name: "川魚堂藥膳火鍋",
  address: "新北市中和區自立路 58 巷 2 號",
  way: "捷運秀朗橋站 2 號出口走路約 4 分鐘",
  phone: "0916-449-305",
  open: "17:00", close: "01:00",
  noonOpen: "11:30", noonClose: "13:30",
  noonDays: [1, 2, 4, 5],   // 0 是星期日，1 是星期一
  weeklyOff: [3],
  price: 290, fee: 10, seats: 12,
  soups: "藥膳、大漢蒙古（奶香）、天香麻辣（不用牛油）", pots: 20,
  volcanoPrice: 389, volcanoLimit: 3,
  story: "老師傅退休時，老闆利用休假把湯底手藝學下來。寵物友善，店貓酒酒是暹羅貓。"
};

/* 五張單子的規則。code 是密語，用來知道客人從哪裡來。 */
const CHANNELS = {
  ig:      { name: "IG",         code: "酒酒",   paper: "white" },
  threads: { name: "Threads",    code: "收工",   paper: "yellow", maxLines: 3 },
  fb:      { name: "FB",         code: "老油條", paper: "rose",   maxChars: 150 },
  line:    { name: "LINE",       code: "老朋友", paper: "white",  maxChars: 60 },
  google:  { name: "Google 商家", code: "秀朗橋", paper: "yellow", maxChars: 80 }
};

/* 算字數：空白和換行不算，標點和數字都算一個字。 */
const countChars = (s) => [...s.replace(/\s/g, "")].length;

if (typeof module !== "undefined") module.exports = { DEFAULT_SHOP, CHANNELS, countChars };
