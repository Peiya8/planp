# 計畫日記 — 個人計畫＋心情日記 PWA（開源）

給 Claude Code 看的專案說明。給人看的介紹在 `README.md`。
如果有 `CLAUDE.local.md`，裡面是**這台電腦的使用者**的個人資訊（部署網址、個人設定、溝通偏好），請一起遵守；它不進 git。

## 這是什麼
加到 iPhone 主畫面使用的個人 App：每天分上午／下午／晚上排事項並打勾、習慣打卡、心情和身體（多選＋程度）、睡眠、日記、可選的生理週期標示。
每個人部署自己的一份：網頁和 API 放 Cloudflare Pages，資料放自己的 Cloudflare D1，用通行碼保護。程式碼只有一份，個人化的東西都在 App 的設定頁（存在 D1）。

很多使用者**不會寫程式**。溝通預設用繁體中文、白話、少術語；需要他們操作的步驟（登入、按允許、輸入通行碼）要一步一步講清楚。

## 架構
- `public/index.html`：整個前端（單一 HTML，CSS／JS 都在裡面），iOS 原生風格，支援深色模式。
- `public/manifest.webmanifest`、`public/sw.js`、`public/icons/`：PWA（全螢幕、主畫面圖示、快取 App 外殼；`/api` 不快取，有網路時一律拿最新版）。
- `functions/api/`：Cloudflare Pages Functions
  - `_middleware.js`：每個 `/api` 請求都要 `Authorization: Bearer <APP_PASSCODE>`，不對回 401。本機測試站（`.dev.vars` 設 `DEV_NO_AUTH=1` 且網址是 localhost）才放行。
  - `GET /api/days` → 所有 day 物件的陣列；`PUT /api/days/:date` → 整筆覆寫一天
  - `GET/PUT /api/settings` → 整包設定
- `lib/json.js`：回應 JSON 的小工具。
- `migrations/`：D1 表結構（`days`、`settings`），用 `wrangler d1 migrations apply` 套用（都是 `IF NOT EXISTS`，重跑沒關係）。
- `wrangler.toml`：Pages 設定與 D1 綁定（binding `DB`）。**`database_id` 是 repo 主人自己的資料庫**；別人 fork 後要換成自己建的（見下方「第一次部署」）。這個 ID 公開也沒關係，沒有對方的 Cloudflare 登入就無法存取。
- 前端資料層：`mutate()` → `queueWrite()` → `flush()` 寫入；`pull()` 在打開、回到前景、恢復網路、每 60 秒重新拉；正在打字或有未送出的寫入時不覆蓋本地。資料快取在 localStorage（`cache_days`、`cache_settings`），沒存成功的放 `unsaved`，之後自動補存，狀態顯示「⚠︎ 未儲存」。

## 隱私（很重要）
- **使用者的資料只放在他自己的 Cloudflare D1，絕對不要把日記、匯出檔或任何資料檔放進 repo**，也不要寫進程式碼或文件當範例。需要備份就用 D1 的 Time Travel，或 `wrangler d1 export` 存到 repo 以外的地方，用完刪掉。
- 個人資訊（名字、網址、個人設定）放 `CLAUDE.local.md`，不放 CLAUDE.md 或 README。
- 通行碼只存在 Cloudflare 的密鑰 `APP_PASSCODE`，請使用者自己在終端機輸入，不要讓他貼在對話裡。

## 第一次部署（幫新使用者架自己的一份）
使用者需要：GitHub 帳號、Cloudflare 帳號（免費方案就夠）、這台電腦有 Node.js。全部用 Cloudflare：Pages（網頁＋Functions）＋D1（資料）。

1. `npm install`。
2. 登入 Cloudflare：`npx wrangler login`。會打開瀏覽器要使用者按「Allow」；有時間限制，逾時就重跑一次，並提醒他們用最新跳出的那個分頁。
3. 建資料庫：`npx wrangler d1 create <名稱>`，把回傳的 `database_id`（和 `database_name`）填進 `wrangler.toml`，binding 維持 `DB`。
4. 建表：`npx wrangler d1 migrations apply <名稱> --remote`。
5. 程式碼放到使用者自己的 GitHub（通常是 fork 後的 repo；沒有的話用 `gh repo create --private --source . --push`），commit `wrangler.toml` 的變更並 push。
6. 請使用者在 Cloudflare 網站把 Pages 接上 GitHub（這步只能在網站上點）：
   - Workers & Pages → Create application。**新版畫面要點最下面的「Continue to Pages」連結**，不要點上面的「Connect GitHub」（那會建成 Workers 專案，這個 App 跑不起來）。
   - Import an existing Git repository → Connect GitHub → 只選這個 repo → Begin setup。
   - Framework preset：None；Build command：留空；Build output directory：`public` → Save and Deploy。
7. 設通行碼：`npx wrangler pages secret put APP_PASSCODE --project-name <Pages 專案名稱>`，**讓使用者自己在終端機輸入**（可以用終端機分頁開給他）。設好之後要**重新部署一次才生效**（push 一個 commit 或在 Cloudflare 按 Retry deployment）。沒生效前 API 會回 500 `server_not_configured`。
8. 確認：`curl https://<網址>/api/days` 應該回 401（代表通行碼保護有開）。
9. 教使用者：iPhone 用 Safari 打開網址 → 分享 →「加入主畫面」→ 從主畫面打開 → 輸入通行碼（主畫面 App 和 Safari 的儲存是分開的，各要輸入一次）。
10. 第一次打開是通用預設（名稱「計畫日記」、沒有專案、生理週期關閉），請他到「總覽 → 左上角齒輪」設定成自己的樣子。

## 修改流程
1. 改完先用本機測試站確認：`.claude/launch.json` 的 `tekyu`（`node node_modules/wrangler/bin/wrangler.js pages dev --port 8788`），用 iPhone 尺寸（390×844）實際點過，包含深色模式。
   - 本機要有 `.dev.vars`（照 `.dev.vars.example`）。`DEV_NO_AUTH=1` 讓本機不用通行碼；正式站永遠要通行碼。
   - 本機資料庫：`npx wrangler d1 migrations apply <名稱> --local`。本機資料和正式資料是分開的。
2. 使用者確認後才 commit（訊息用中文簡述）→ push → Cloudflare 自動部署 → 告訴使用者「手機上關掉 App 再打開就是新版」。
3. 有新的 migration（`migrations/` 多了檔案）時，**push 前**先跑 `npx wrangler d1 migrations apply <名稱> --remote`。
4. 新增設定欄位時，前端 `DEFAULTS` 要給預設值，`normSettings()` 要能處理舊設定沒有這個欄位的情況。

## 設定（每個人在 App 裡自己改，存在 D1 的 `settings`，key `app`）
- 個人化的東西都放這裡，不要寫死在程式碼裡：`appName`、`projects`（`[{id,name,start,end}]`）、`habits`（`[{k,label,sub}]`）、`maxPer`（1–5）、`cycle`（`{on,start,len}`）、`moodTags`、`bodyTags`、`hiddenMood`、`hiddenBody`。預設值在 `index.html` 的 `DEFAULTS`。
- 總覽預設是開放式行事曆（沒有結束日，一直延續；打開時捲到今天附近）。「專案」是其中有名字的一段期間，總覽上方可切換「全部／某專案」。
- 設定頁入口：總覽左上角齒輪。

## 資料結構（一天一筆，存在 `days` 表的 body）
```json
{
  "date": "2026-01-05",
  "am": [{"id":"a1b2c3d","t":"寫企劃","done":false,"movedTo":"2026-01-07","from":"2026-01-04","origin":"2026-01-04","moves":1}],
  "pm": [], "ev": [],
  "habits": {"sleep": true, "move": false, "read": false},
  "mood": [{"t":"😐 普通","v":0.6},{"t":"焦慮","v":0.3}], "body": [{"t":"🤕 不舒服","v":0.8}],
  "sleepAt": "23:40", "wakeAt": "07:10", "sleepQ": "🙂 還行",
  "diary": "…",
  "updatedAt": 1767600000000
}
```
- `movedTo`：被順延到哪天（`"dropped"` = 放下）。有 `movedTo` 的事項不算進完成率，也不再出現在順延清單。
- `from`：從哪天順延過來的（可選）。`origin`：最早排在哪天（可選；舊資料用 `from` 或當天）。`moves`：被順延過幾次（可選）。`fromId`／`fromPer`：從順延排進來時，原本那件的 id 和時段（有這兩個才能拖回順延退回去）。`droppedAt`：放下的時間（毫秒，可選）。
- `habits` 的 key 對應設定裡 `habits[].k`（預設 `sleep`／`move`／`read`，新增的是亂數 id）。刪掉的習慣，舊紀錄保留。
- `mood` / `body`：多選＋程度，`[{t:選項文字, v:0~1}]`，沒選是 `null`。舊資料可能是單一字串，用 `entries()` 讀成 `[{t, v:0.5}]`。
- 內建選項文字（要完全一致）：
  - mood：`😊 好`、`😐 普通`、`😣 低落`、`🥰 充滿感恩`
  - body：`💪 有精神`、`🙂 普通`、`😮‍💨 累`、`🤕 不舒服`
  - sleepQ：`😴 睡飽`、`🙂 還行`、`🥱 睡不夠`、`🌀 早醒睡不回去`、`😵 太晚睡`

## 產品規則（改東西時不要弄壞）
- 每天分上午／下午／晚上三個時段，**每個時段有上限**（預設 3 件，設定頁可改 1–5；刻意的上限，防止排太滿）。
- **順延**：沒勾、也沒被排走／放下的事項，從那天 21:00 之後出現在「順延」，而且**一直順延直到使用者處理**（排入或放下），不會自動消失。只顯示在「今天」和「明天」的計畫頁。只是列點、不能勾，旁邊有「排入」（選日期＋時段，裡面也有「放下」）。
- **隨時放下**：點任何沒完成的事 → 編輯畫面有「放下」。放下的事進總覽的「放下的事」回顧頁（幾號排的、拖了幾天、順延幾次）。「刪除」則是當作沒排過。
- **心情／身體（像 IG 限動的 emoji slider）**：多選，每個有程度。**不用長按**（使用者覺得長按麻煩）。還沒選時顯示全部選項，點一下＝選取（50%）。選了之後只顯示已選的那幾列（emoji 在 slider 上的位置＝程度，純色底），其他選項隱藏；在那一列**直接左右拖**，emoji 放大（1.3 倍，不要更大）跟著手指走，上下滑仍是捲動；點 slider 上某處＝直接跳到那個位置；往左拉出最左邊（≤2%）並**停約 0.7 秒**（名稱顯示「停一下…」→ 變紅「放開移除」）再放開＝當天沒有這個感受，並出現「復原」；沒停夠就放開只會留在最低（5%），避免手滑誤刪。「＋」裡有剩下的選項、自訂新標籤，以及「管理選項」：內建和自訂的選項都能移除（內建的存成 settings 的 `hiddenMood`／`hiddenBody`，可以「恢復內建選項」），移除不影響已選過的日子。**選好心情或身體放開的瞬間會冒出該 emoji 的泡泡**（用 Web Animations 只動 transform／opacity，才會順），程度越高數量越多、飄越遠（高時滿版）；有開「減少動態效果」的人不顯示。睡眠品質是單選。
- 總覽每天顯示的 emoji：心情和身體裡程度最高的那一個（一樣高時心情優先）。
- **少用 emoji**：只有心情、身體、睡眠品質的選項有 emoji；時段標題、習慣、生理週期、按鈕、提示都不用。加號、勾勾等圖示用 SVG 畫（字型裡的「+」不會置中）。
- **順延也能拖**：順延區的事長按可以直接拖到當天的上午／下午／晚上（放開的位置就是順序），等於「排入當天」。從順延排進來的事，可以再拖回「順延」退回去（順延區已經空了的話，拖曳時會臨時出現一個「放回順延」的區塊）。
- **復原**：排入、放下、拖進時段、拖回順延之後，底部會出現約 6 秒的「復原」提示，按一下就回到操作前（用操作前的整天快照還原）。
- **左右滑換天**：計畫頁除了上排日期和底部分頁列，任何地方橫向滑（超過約 70px，或短但快）就換天：往右滑＝前一天、往左滑＝後一天，內容會跟著手指移動。直向滑是捲動，不會換天。
- **上排日期像尺**：前一週／這週／下一週並排在軌道上，拖的時候數字真的跟著手指移動，放開時超過 1/4 寬或滑得快就吸附到上／下一週，否則彈回。計畫頁和日記頁共用。
- **顏色**：主色 `--tint` #5C6700（深橄欖綠），主色底上的字和圖示是白色；淺綠 `--tint-soft` #CCD389（例如「排入」按鈕底）；習慣內圈 `--habit` #B3BC5F；**計畫分頁的主色是 #C35230**（body 加 `tab-plan` class 覆寫 `--tint`，淺色是同色 16% 透明），日記和總覽用預設的墨綠 #5C6700＋淺綠 #CCD389。生理週期點點：月經期 #C35230、濾泡期 #5C6700、排卵期 #FB9502、黃體期 #CCD389（標籤文字用加深的同色）。深色模式主色改用 #CCD389、底上的字用深色，因為深橄欖綠在黑底上太暗。底部分頁圖示用不透明的灰（#8E8E93），避免半透明線條重疊處變深。
- **往左滑刪除**：計畫頁的事項（包含已排走、已放下、留在原始那天的那一列）往左滑會露出上下置中的紅色垃圾桶（不寫字），點了刪除並出現「復原」。往右滑（沒打開時）照常是換前一天；點別處會收起來。順延區的列也能滑刪（刪的是原本那天的那件）。從順延排到別天的事被刪掉後，原始那天的那列預設保留，要刪也是往左滑。
- **刪除用圖示**：「移除／刪除」一律用紅底白色垃圾桶圖示（`trashSvg`），不寫字。
- **拖曳排序**：計畫頁長按事項（約 0.35 秒）會浮起來，可以上下拖改順序，也能拖到別的時段；目標時段已滿（達上限）就拖不進去。放開後不會誤觸打勾或編輯。已排走／放下的事不能拖。
- **左邊緣右滑返回**：總覽的內頁（單日、放下的事、設定）從螢幕最左邊往右滑，像 iOS 一樣把頁面推開、露出底下的總覽，滑超過約 1/3 或滑得快就返回。
- 計畫和日記分開（「計畫」只看規劃，感性的東西放「日記」）。日記要能寫很長、完整顯示。
- 總覽：每列日期寫「16 週一」；專案模式的週標題寫「11/16 第 1 週」（從專案第一週算），全部模式寫「11/16 – 11/22」；完成環是雙層：外圈＝事項完成率（#C35230）、內圈＝習慣達成率（#B3BC5F）；沒排程的日子也要顯示灰色雙環，還沒到的日子或還沒完成任何一項只畫灰色底圈。點某天進入唯讀的單日頁（習慣有做到只顯示綠色勾勾），右上角「到計畫編輯」才能改。
- 生理週期（可關閉）：從設定的第 1 天起算，1–5 天月經期、6–12 天濾泡期、13–16 天排卵期，之後黃體期（`phaseOf()`）。
- **語氣溫和、不責備**：例如「放下也是一種完成」「跟計畫不一樣不是失敗，是資料」。UI 文字不要製造罪惡感。
- 「複製本週摘要」：把那週每天的事項（含完成、順延、放下）、習慣、心情身體（含程度 %）、睡眠、日記整理成 Markdown，讓使用者貼給 Claude 分析。
- 日期一律用裝置本地時間。
