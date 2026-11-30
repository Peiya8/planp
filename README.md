# Plan P

給 P 人（容易拖延、計畫常常會變的人）的計畫表＋心情日記 App。加到 iPhone 主畫面就是全螢幕 App，資料存在**你自己的** Cloudflare，免費、私密、不用寫程式也能架起來。

> 給有完美主義、容易排太滿、又容易拖延的人：每個時段只能排幾件事；沒做完的事會溫和地「順延」，你可以排到別天，也可以放下。放下也是一種完成。

## 功能

- **計畫**：每天分上午／下午／晚上，每個時段有上限（預設 3 件，可調），打勾完成。
- **順延**：沒做完的事會一直出現在「順延」，直到你決定「排入」別天或「放下」，不會默默消失。
- **放下的事**：回顧你放下了哪些事、拖了幾天、順延幾次，看看自己真正不想做的是什麼。
- **習慣打卡**：自訂想養成的習慣。
- **心情與身體**：可以多選，用像 IG 限動的 emoji slider 標出程度；也可以自訂標籤。
- **睡眠與日記**：幾點睡、幾點起、睡得好不好；日記可以寫很長。
- **生理週期**（可關閉）：標示月經期、濾泡期、排卵期、黃體期，附上當天的小提醒。
- **專案**：行事曆本身沒有結束日，可以一直用下去；也可以把一段期間取名成專案（例如「特休一個月」），在總覽切換只看那段。
- **靈感、意外完成**：還不知道哪天做的事先放「靈感」；沒照計畫、跑去做的事記在「意外完成」，一樣算你完成的事。
- **搭配你自己的 AI**：「匯入計畫 → 複製給 AI 的說明」，貼給 ChatGPT、Claude 等一起排計畫，再把結果貼回來；「複製本週摘要」把這一週整理好，貼給 AI 陪你回顧。
- **生理週期小指南**：各時期適合做的事寫在 [`public/cycle-guide.md`](public/cycle-guide.md)，App 和 AI 說明都會參考。
- **使用說明**：總覽左上角的問號，點「在哪裡」會直接帶你去看那個功能。
- 深色模式、離線也能記錄（連上網後自動補存）、手機和電腦自動同步。

## 兩種用法

1. **用 Plan P 測試站**（https://planp.pages.dev ，需要邀請碼）：註冊一個帳號就能用，不用自己架。
2. **部署自己的一份**：資料放在你自己的 Cloudflare，用一組通行碼保護。做法在下面。

兩種用的是同一份程式碼。

## 隱私

### Plan P 測試站：端對端加密

- 你寫的計畫、日記、心情、設定，會先在**你的手機上**用你的密碼鎖起來（AES-GCM，鑰匙由密碼經 PBKDF2 60 萬次算出），才存到雲端。雲端上只有密文。
- 密碼不會傳到伺服器，所以做這個 App 的 Peiya、存放資料的雲端服務 Cloudflare，都打不開你的內容。
- Peiya 看得到的只有：帳號名稱、哪幾天有紀錄（日期）、你主動送出的意見回饋（這部分不加密，畫面上有寫）。
- 忘記密碼時沒有人能重設，只能用註冊時拿到的救援碼救回。
- 想自己確認：加解密在 [`public/index.html`](public/index.html) 的 `api()`、`keysFrom()`、`seal()`，伺服器端在 [`functions/api/`](functions/api/)、[`lib/multi.js`](lib/multi.js)。

### 部署自己的一份

- 每個人部署**自己的一份**：程式碼是公開的，但資料存在你自己的 Cloudflare 資料庫，別人（包括這個專案的作者）都看不到。
- App 用通行碼保護，只有知道通行碼的人能打開。
- 這個 repo 裡沒有任何人的日記或資料。

## 需要準備

- [GitHub](https://github.com) 帳號
- [Cloudflare](https://dash.cloudflare.com) 帳號（免費方案就夠：一天一筆資料，一年也不到 1 MB）
- 一台電腦（Mac 或 Windows），裝好 [Node.js](https://nodejs.org)

## 架設自己的一份

### 不會寫程式：請 Claude Code 幫你

1. 在 GitHub 這個頁面右上角按 **Fork**，複製一份到你的帳號。
2. 把你的那份下載到電腦，用 [Claude Code](https://claude.com/claude-code) 打開那個資料夾（桌面 App 或終端機都可以）。
3. 跟 Claude 說：

   > 請照 CLAUDE.md 的「第一次部署」幫我把這個 App 部署到我的 Cloudflare。需要我登入或按允許的時候，請一步一步告訴我要做什麼。

4. 過程中它會請你登入 Cloudflare、在 Cloudflare 網站上點幾個按鈕，並請你自己設定一組**通行碼**。完成後它會給你網址。

### 會用終端機：自己來

```bash
npm install
npx wrangler login
npx wrangler d1 create <資料庫名稱>          # 把回傳的 database_id 填進 wrangler.toml
npx wrangler d1 migrations apply <資料庫名稱> --remote
git commit -am "使用我的資料庫" && git push
```

接著到 Cloudflare 網站：**Workers & Pages → Create application → 最下面的「Continue to Pages」**（新版畫面要點這個連結）→ Import an existing Git repository → 選你的 repo。Framework preset 選 None，Build command 留空，Build output directory 填 `public`，按 Save and Deploy。

最後設定通行碼，並重新部署一次讓它生效：

```bash
npx wrangler pages secret put APP_PASSCODE --project-name <Pages 專案名稱>
```

## 加到 iPhone 主畫面

1. 用 **Safari** 打開你的網址。
2. 點下方的「**分享**」→「**加入主畫面**」→「新增」。
3. 從主畫面打開，輸入通行碼（每台裝置只要輸入一次）。
4. 到「**總覽 → 左上角齒輪**」設定成你的樣子：App 名稱、專案、習慣、每個時段上限、生理週期。

## 更新到最新版

作者更新之後，到你 fork 的 GitHub 頁面按 **Sync fork → Update branch**，Cloudflare 會自動部署。你的資料和設定都在你的 Cloudflare，不會受影響。手機上把 App 關掉再打開就是新版。

如果新版加了資料庫的表（`migrations/` 裡多了檔案），請先跑一次：

```bash
npx wrangler d1 migrations apply <資料庫名稱> --remote
```

## 本機開發

```bash
cp .dev.vars.example .dev.vars
npx wrangler d1 migrations apply <資料庫名稱> --local
npx wrangler pages dev --port 8788
```

打開 http://localhost:8788 。本機測試站不用通行碼，資料跟正式站是分開的。

整個前端在 `public/index.html`（單一檔案），API 在 `functions/api/`，資料庫結構在 `migrations/`。給 AI 助手看的詳細說明在 `CLAUDE.md`。

## Plan P 測試站怎麼架（給維護者）

同一份程式加上環境變數 `MODE=multi` 就是多人模式。設定在 [`planp/`](planp/)，細節見 `CLAUDE.md` 的「Plan P 測試站」。

## 授權

[MIT](LICENSE)
