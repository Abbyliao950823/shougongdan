# 收工單

給川魚堂藥膳火鍋老闆用的打烊工具。勾今天發生的事，IG、Threads、FB、LINE、Google 商家五張貼文會跟著寫好，每張都能改、能複製。

學生參賽作品，非川魚堂官方網站。製作：廖鈺瑄，使用 Claude 協助製作。

## 檔案

| 檔案 | 做什麼 |
|---|---|
| `index.html` | 頁面結構 |
| `css/style.css` | 樣式，先手機再電腦 |
| `js/shop.js` | 店家資料預設值、五張單子的規則 |
| `js/dates.js` | 營業日、下次營業、連休計算 |
| `js/copy.js` | 每句話的說法與組合方式 |
| `js/check.js` | 療效字眼、價格、時間、公休日核對（關鍵字初篩，不是法律判定） |
| `js/slides.js` | 把輪播圖畫成 1080×1350 圖檔 |
| `js/app.js` | 把上面幾塊接到畫面 |
| `tests/run.js` | 測試，用 `node tests/run.js` 執行 |

不用安裝，直接打開 `index.html` 就能用。網址後面加 `?now=2026-12-29T23:30` 可以假裝是那個時間。

## 隱私與授權

所有內容只存在使用者自己的瀏覽器（localStorage），沒有後端、沒有追蹤、沒有金鑰。字型從 Google Fonts 載入：Iansui、Noto Serif TC、Noto Sans TC，皆為 SIL Open Font License 1.1。
