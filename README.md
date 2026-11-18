# 計畫日記

一個溫柔的個人計畫＋心情日記 App。加到 iPhone 主畫面就是全螢幕 App，資料存在**你自己的** Cloudflare，免費、私密、不用寫程式也能架起來。

> 給有完美主義、容易排太滿、又容易拖延的人：每個時段只能排幾件事；沒做完的事會溫和地「順延」，你可以排到別天，也可以放掉。放掉也是一種完成。

## 功能

- **計畫**：每天分上午／下午／晚上，每個時段有上限（預設 3 件，可調），打勾完成。
- **順延**：沒做完的事會一直出現在「順延」，直到你決定「排入」別天或「放掉」，不會默默消失。
- **放掉的事**：回顧你放下了哪些事、拖了幾天、順延幾次，看看自己真正不想做的是什麼。
- **習慣打卡**：自訂想養成的習慣。
- **心情與身體**：可以多選，用像 IG 限動的 emoji slider 標出程度；也可以自訂標籤。
- **睡眠與日記**：幾點睡、幾點起、睡得好不好；日記可以寫很長。
- **生理週期**（可關閉）：標示月經期、濾泡期、排卵期、黃體期，附上當天的小提醒。
- **專案**：行事曆本身沒有結束日，可以一直用下去；也可以把一段期間取名成專案（例如「特休一個月」），在總覽切換只看那段。
- **複製本週摘要**：一鍵整理成文字，貼給 Claude 或其他 AI 幫你回顧這一週。
- 深色模式、離線也能記錄（連上網後自動補存）、手機和電腦自動同步。

## 隱私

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

## 授權

[MIT](LICENSE)
