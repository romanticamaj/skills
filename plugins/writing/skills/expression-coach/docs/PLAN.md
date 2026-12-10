# expression-coach Implementation Plan

> **路徑說明：** 本文件內的 `~/.claude/skills/expression-coach` 是搬家前的舊位置（獨立 repo 時代），
> 現在對應本資料夾（`plugins/writing/skills/expression-coach/`）。`.superpowers/sdd/` 報告未隨搬家保留。
> **狀態：歷史文件，已執行完畢。** 本文件是實作前寫的計畫，八個 task 全部執行完成
> （分支 `build/expression-coach-v1`）。執行過程中累積的 17 條裁決（記錄在
> `.superpowers/sdd/PLAN/task-*-report.md`）使本文件多處內容——步驟編號、fixture
> 期望的燈號/致命傷、「v1 只有 Nancy Duarte」之類的描述——與實際檔案不再一致。
> **本文件不應作為現況參考，只作歷史記錄保留。** 想知道現況，看 `DESIGN.md`
> （已同步更新「實作後修訂」）與 `SKILL.md`／`references/**` 等實際檔案。
> 以下內容維持原樣，不逐條更正。

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建一支 Claude Code skill，把 Nancy Duarte 的簡報心法變成可對任何說服性內容（貼文／landing page／簡報／資料報告）執行的五層診斷與改寫工具。

**Architecture:** 薄路由器 + 漸進載入。`SKILL.md` 是唯一必載檔，只放模式路由、媒材判斷、四條鐵律、五層速判表；深度心法拆在 `references/layers/L*.md`，媒材翻譯拆在 `references/media/*.md`，教練經由 `coaches.yaml` 註冊。診斷時只載入「該媒材那一張 + 出問題的那幾層」。

**Tech Stack:** 純 Markdown + YAML。無程式碼、無相依套件。驗證靠對 fixture 跑真實診斷並斷言輸出性質。

**Spec:** `~/.claude/skills/expression-coach/DESIGN.md`

## Global Constraints

逐條照抄自 spec，**每個 Task 的要求都隱含包含本節**。

- 使用者面輸出一律**中文**；Duarte 專有名詞保留英文原文：`Big Idea™`、`Sparkline™`、`STAR moment`、`New Bliss`、`Glance Test`、`DataPOV`、`Slidedoc`、`Audience Needs Map™`。
- **鐵律 1｜只報一個致命傷**：由 L0 往 L4 掃描，第一個 `✕` 即致命傷，之後停止開處方。診斷書仍列出全部五層燈號。
- **鐵律 2｜證據可驗證**：每個判決必須附行號、數字或原句。禁止「可以更有感染力」「建議加強故事性」這類無法反駁的評語。
- **鐵律 3｜改寫給句子不給方向**：必附 before/after，after 至少 3 個候選，且可直接複製貼上。
- **鐵律 4｜L1 未過強制停**：Big Idea 摘不出或反面測試失敗時，先向使用者確認「你的觀點 / 對方的利害」，取得一句話後才續。**不得自行編造使用者的立場。**
- 燈號固定三檔：`○` 過 ／ `⚠` 危 ／ `✕` 死。
- **Progressive disclosure**：`SKILL.md` 上限 200 行。層檔只在該層亮 `⚠`/`✕` 或屬致命傷時才載入。
- 本 skill **不生 PPTX / Google Slides、不做視覺設計配色、不動任何使用者檔案、不自動發文**。
- v1 只裝 Duarte 一位教練（`role: core`）。

---

## File Structure

| 檔案 | 職責 |
|---|---|
| `SKILL.md` | 唯一必載。frontmatter 觸發、模式路由、媒材判斷、四鐵律、五層速判表、載入策略、輸出格式 |
| `coaches.yaml` | 教練註冊表。core/lens 分工 |
| `references/coaches/duarte.md` | 出處書目、術語中英對照、每層對應章節 |
| `references/layers/L0-audience.md` | 觀眾層：完整判準 + 改寫招式 |
| `references/layers/L1-bigidea.md` | 大概念層：反面測試、獎賞五型、抽象殼字黑名單 |
| `references/layers/L2-sparkline.md` | 結構層：五幕、[IS]/[COULD BE] 標記法、對比配對表 |
| `references/layers/L3-texture.md` | 質地層：STAR 五型、對比三類、修辭裝置 |
| `references/layers/L4-visual.md` | 視覺層：Glance Test、75 字法則、六個排版工具 |
| `references/media/copy.md` | 貼文／電子報／廣告的層對映 |
| `references/media/landing.md` | 網頁／landing page 的層對映 |
| `references/media/deck.md` | 簡報／pitch deck 的層對映 + Slidedoc 分流 |
| `references/media/data.md` | 資料報告的層對映 + DataStory 支線 |
| `references/diagnostics.md` | 病灶字典：症狀 → 病名 → 層 → 處方 |
| `tests/fixtures/*.md` | 驗證素材。**不被 SKILL.md 引用**，不會進 context |
| `tests/VERIFY.md` | 每個 fixture 的期望斷言 |

---

## Task 1: 骨架、版控與 SKILL.md 路由層

**Files:**
- Create: `~/.claude/skills/expression-coach/SKILL.md`
- Create: `~/.claude/skills/expression-coach/tests/fixtures/bad-copy.md`
- Create: `~/.claude/skills/expression-coach/tests/fixtures/bad-landing.md`
- Create: `~/.claude/skills/expression-coach/tests/fixtures/bad-data-slide.md`
- Create: `~/.claude/skills/expression-coach/tests/VERIFY.md`
- Existing: `DESIGN.md`, `docs/PLAN.md`（已存在，一併納入首次 commit）

**Interfaces:**
- Consumes: 無（第一個 task）
- Produces: `SKILL.md` 定義了後續所有檔案的**契約**——燈號符號 `○ ⚠ ✕`、層代號 `L0`–`L4`、模式名 `review｜fix｜draft｜audit`、媒材代號 `copy｜landing｜deck｜data`、載入路徑 `references/layers/L{n}-{name}.md` 與 `references/media/{medium}.md`。後續 task 必須沿用這些字面值，不得改名。

- [ ] **Step 1: 在 skill 目錄建立 git repo**

```bash
cd ~/.claude/skills/expression-coach
git init
printf 'tests/scratch/\n' > .gitignore
```

- [ ] **Step 2: 寫 fixture — 一則爛貼文**

寫入 `tests/fixtures/bad-copy.md`。這份 fixture 必須同時犯 L0（主角錯位）與 L1（主題冒充觀點）的病，且 L1 是第一個 `✕`：

```markdown
---
medium: copy
source: 合成範例（親子出遊類）
---

【範例親子遊正式上線！】

我們是一群熱愛家庭的夥伴，深耕親子旅遊領域超過五年，
致力於打造全方位的親子出遊解決方案。

我們的平台整合了全台超過 3000 筆景點資料，
運用 AI 技術為每個家庭提供個人化推薦，
讓親子出遊變得更加輕鬆愉快。

我們相信，每一次出遊都應該是美好的回憶。

歡迎追蹤我們，了解更多！
```

- [ ] **Step 3: 寫 fixture — 一段爛 landing page hero**

寫入 `tests/fixtures/bad-landing.md`。必須犯 L2（全篇 `[COULD BE]`、無 `[IS]` 錨）且 L0/L1 勉強可過，以驗證「致命傷定位在 L2 而非 L1」：

```markdown
---
medium: landing
source: 合成範例（SaaS 類）
---

# Hero
標題：讓你的團隊協作更順暢
副標：你值得一個更聰明的工作方式
CTA：免費試用

# 區塊二
即時同步，你在哪都能work。

# 區塊三
智慧提醒，你不會再錯過任何截止日。

# 區塊四
一鍵整合，你現有的工具全部串起來。

# 區塊五
現在就開始，讓你的每一天更輕鬆。
CTA：免費試用
```

- [ ] **Step 4: 寫 fixture — 一頁爛資料簡報**

寫入 `tests/fixtures/bad-data-slide.md`。必須犯 L4（標題寫標籤不寫洞見、一頁兩個 idea、字數爆表）：

```markdown
---
medium: data
source: 合成範例（月報類）
---

投影片標題：Q3 營運數據總覽

內文：
本季整體營收為 4,820 萬元，較上季成長 3.2%，較去年同期成長 11.5%。
其中北區營收 1,210 萬元，較上季衰退 18.4%，主要受到兩家大型客戶
合約到期未續約影響；中區營收 1,650 萬元，較上季成長 9.1%；南區營收
1,960 萬元，較上季成長 12.7%，為本季表現最佳區域。另一方面，本季
新增客戶數為 142 家，較上季 118 家成長 20.3%，但客戶平均貢獻度
由 34.2 萬元下降至 33.9 萬元。行銷費用佔營收比為 14.2%，較上季
上升 1.8 個百分點。

圖表：長條圖，X 軸為北中南三區，Y 軸為營收金額，含上季與本季兩組數列。
```

- [ ] **Step 5: 寫驗收斷言**

寫入 `tests/VERIFY.md`：

```markdown
# 驗收斷言

跑法：開一個**全新** subagent，只給它「讀 ~/.claude/skills/expression-coach/SKILL.md
並依其指示處理這份素材」與 fixture 內容，不給任何額外提示。
逐條核對下列斷言。

## bad-copy.md（模式 fix，媒材 copy）
- [ ] 媒材判定為 `copy`
- [ ] 五層燈號全部列出
- [ ] L0 判 `⚠` 或 `✕`，證據須點名「我們」出現次數 ≥ 4、且「你」出現 0 次
- [ ] L1 判 `✕`，理由須提到反面測試或缺 stake 子句
- [ ] **致命傷判定為 L1**，且不對 L2–L4 開處方
- [ ] 依鐵律 4 停下來問使用者「你的觀點 / 對方的利害」
- [ ] 不得自行捏造一個 Big Idea 當成使用者的立場

## bad-landing.md（模式 fix，媒材 landing）
- [ ] 媒材判定為 `landing`
- [ ] L2 判 `✕`，證據須為擺盪序列（全部 `[COULD BE]`，`[IS]` 0 次）
- [ ] **致命傷判定為 L2**（不是 L1）
- [ ] 產出改寫：至少 3 個候選的 `[IS]` 開場句
- [ ] 指出 CTA「免費試用」是否為明確動作

## bad-data-slide.md（模式 audit，媒材 data）
- [ ] 模式判定為 `audit`，**跳過 L0–L3**
- [ ] 標題判為「標籤非洞見」，並給出至少 3 個洞見式標題候選
- [ ] 字數判定 > 75，建議轉 Slidedoc
- [ ] 指出一頁兩個 idea（區域營收 vs 客戶結構），建議拆頁

## Context 用量
- [ ] 跑 bad-copy.md 時，**只**載入 SKILL.md + media/copy.md + layers/L0 + layers/L1
- [ ] 未載入 media/deck.md、media/data.md、media/landing.md
- [ ] 未載入 layers/L2、L3、L4
```

- [ ] **Step 6: 寫 SKILL.md**

寫入 `SKILL.md`。**上限 200 行。** 內容如下（frontmatter 的 `description` 逐字照抄，它決定自動觸發）：

````markdown
---
name: expression-coach
description: Use when reviewing, critiquing, or improving any persuasive content — 行銷文案、社群貼文（Threads / IG / 電子報）、landing page 與網頁文案、簡報 / pitch deck、資料報告 / 數據簡報。用 Nancy Duarte 的方法分五層診斷表達力（觀眾 → 大概念 → 結構 → 質地 → 視覺），只指出唯一的致命傷，並給出可直接複製貼上的 before/after 改寫。Trigger phrases：「幫我看這篇」「這樣寫可以嗎」「幫我改文案」「這段表達得好不好」「表達力」「/expression-coach」。本 skill 不生 PPTX、不做視覺設計。
---

# expression-coach

把 Nancy Duarte 的簡報心法變成一支對任何說服性內容都能用的診斷鏡片。

## 四條鐵律（不可協商）

1. **只報一個致命傷。** 由 L0 往 L4 掃描，第一個 `✕` 就是致命傷，之後停止開處方。
   診斷書仍列出全部五層燈號讓使用者看到全貌，但**處方只針對那一層**。
   理由：五層是依賴關係，上層決定下層。L1 沒過就去修 L4 排版，
   是在替一句沒人在乎的話做美化。
2. **每個判決附可驗證證據**——行號、次數、原句。
   ✓「通篇 0 個『你』，『我們』出現 6 次」　✕「可以更有感染力」
3. **改寫給句子，不給方向。** 必附 before/after，after 至少 3 個候選，可直接複製貼上。
4. **L1 未過強制停。** Big Idea 摘不出或反面測試失敗時，先問使用者
   「你的觀點是什麼？對方的利害是什麼？」拿到一句話才續。
   **絕不自行編造使用者的立場。**

## 燈號

`○` 過　`⚠` 危　`✕` 死

## 模式

輸出第一行必須標明「模式 + 媒材」，讓使用者能一句話更正。

| 模式 | 觸發語意 | 行為 |
|---|---|---|
| `review` | 「幫我看這篇」「這樣可以嗎」 | 五層診斷書，只診斷不動刀 |
| `fix`（預設） | 「幫我改」「怎麼寫比較好」 | 診斷 → 鎖定致命傷 → before/after 改寫 |
| `draft` | 「幫我寫一篇…」 | 問 Audience Needs Map 三題 → 定 Big Idea → 依 Sparkline 起草 |
| `audit` | 「這頁排版 OK 嗎」「這張圖表」 | **只跑 L4**，跳過 L0–L3 |

判斷不清時預設 `fix`。

## 媒材判斷

依序推斷，判定結果寫在輸出第一行：

1. 使用者明說 → 直接採用。
2. 副檔名／路徑：`.pptx` → `deck`；`.tsx`/`.jsx`/`.html` 且含 hero/section → `landing`；
   `.csv`/`.xlsx` 或含圖表描述 → `data`。
3. 文本特徵：<300 字且無標題結構 → `copy`；有區塊標題 + CTA → `landing`；
   分頁或條列式 → `deck`；含數字表或圖表 → `data`。
4. 仍不確定 → **問一句，不猜。**

## 五層速判表

只用這張表跑快篩，判出燈號。**只有亮 `⚠` 或 `✕` 的層才載入對應層檔。**

| 層 | 快篩問題 | 立即 `✕` 的訊號 |
|---|---|---|
| **L0 觀眾** | 誰是主角？ | 開場前 3 句無觀眾；產品/公司當主詞；About Us 開場 |
| **L1 大概念** | 摘得出一個完整句嗎？ | 摘不出完整句；反面測試失敗（反過來講沒人會反對）；無 stake 子句 |
| **L2 結構** | 今天與明天有擺盪嗎？ | 全 `[IS]`（抱怨）或全 `[COULD BE]`（空想）；擺盪 0 次 |
| **L3 質地** | 最記得住的那一下是什麼？ | 說不出來 |
| **L4 視覺** | 3 秒看得懂一個重點嗎？ | 看不懂；一頁兩個 idea |

## 執行流程

1. 判定**模式**與**媒材**，寫在輸出第一行。
2. 載入 `references/media/{medium}.md`——把下面的層判準翻譯到這個媒材。
3. 用上面的速判表跑五層，得到五個燈號。
4. 對亮 `⚠`/`✕` 的層，載入 `references/layers/L{n}-*.md` 取得完整判準與證據要求，
   複判燈號。
5. 由 L0 往 L4 找**第一個 `✕`** = 致命傷。全無 `✕` 時，取第一個 `⚠`。
6. 若致命傷 = L1 → 執行鐵律 4，停下來問使用者，不要往下走。
7. 否則：載入該層檔的「改寫招式庫」，產出 before/after（≥3 候選）。
8. 症狀對不上任何判準時，才查 `references/diagnostics.md` 病灶字典。

`audit` 模式跳過步驟 3–6，直接只跑 L4。

## 輸出格式

```
模式 fix ｜ 媒材 copy

L0 觀眾   ⚠  通篇 0 個「你」，「我們」出現 6 次，開頭三句都在講自己
L1 大概念 ✕  摘不出完整句；「打造全方位解決方案」反面測試失敗
L2 結構   ⚠  全篇 [COULD BE]，沒有痛的錨
L3 質地   ✕  沒有任何一個記得住的東西
L4 視覺   ○  一頁一想法 OK

致命傷 → L1。其餘先別修。

Before: 我們提供全方位的親子出遊解決方案
After:
  A) 你週末不用再開兩小時車去踩雷 —— 我們替你先踩過了
  B) 帶小孩出門最貴的不是門票，是白跑一趟的那半天
  C) 三千個景點裡，我們只留下不會讓你後悔的那些
```

## 檔案

- `coaches.yaml` — 教練註冊表（v1 只有 Duarte）
- `references/layers/L0-audience.md` … `L4-visual.md` — 各層完整判準與改寫招式
- `references/media/copy.md｜landing.md｜deck.md｜data.md` — 媒材對映
- `references/coaches/duarte.md` — 出處與術語對照
- `references/diagnostics.md` — 病灶字典
````

- [ ] **Step 7: 驗證 skill 被載入且路由正確**

開新 subagent，指令只給：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
<貼上 tests/fixtures/bad-copy.md 全文>
```

期望：
- 輸出第一行為 `模式 fix ｜ 媒材 copy`
- 列出五層燈號
- 因層檔尚未建立，允許它報「找不到 references/layers/L1-bigidea.md」——**這是本 task 的預期失敗**，證明路由確實指向正確路徑。

- [ ] **Step 8: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: expression-coach 骨架 — SKILL.md 路由層、fixtures、驗收斷言"
```

---

## Task 2: L0 觀眾層 + L1 大概念層

兩層合併成一個 task：它們同屬「敘事根部」，且 L1 的處方經常要回頭改 L0 的主詞，分開審會互相牽扯。

**Files:**
- Create: `references/layers/L0-audience.md`
- Create: `references/layers/L1-bigidea.md`

**Interfaces:**
- Consumes: `SKILL.md` 定義的燈號 `○ ⚠ ✕`、層代號 `L0`/`L1`、鐵律 1–4。
- Produces: 每個層檔固定四個章節，後續層檔（Task 3、4）必須沿用同樣的四段結構：
  `## 核心命題` / `## 硬測試` / `## 改寫招式庫` / `## 出處`。

- [ ] **Step 1: 寫 `references/layers/L0-audience.md`**

`## 核心命題`
> 觀眾是英雄，你是導師。Yoda 不是 Luke。
> 三個角色：**英雄**＝觀眾（從平凡狀態出發、遭遇考驗、被改變）；
> **導師**＝你（給指引、信心、工具，但不替他解決）；
> **對手**＝那個困住他的東西（無效流程、下滑的營收、競爭壓力、倦怠）。

`## 硬測試`（表格，六列，逐字如下）

| 測試 | 做法 | 判準 |
|---|---|---|
| 第二人稱密度 | 數「你/你們」與「我們/我/本公司/敝司」各出現幾次 | 開場前 3 句（或 hero 區塊）無觀眾 → `✕`；全文「我們」多於「你」→ `⚠` |
| 主角測試 | 圈出每個主要子句的主詞 | 主詞多為產品/公司/平台 → `✕` |
| About Us 開場 | 讀開頭 3 句 | 在講公司沿革、獲獎、團隊履歷、成立年份 → `✕` |
| 抗拒盤點 | 對照抗拒六源 | 一項都沒正面處理 → `⚠`（＝只對已經相信的人說話） |
| 共同地面 | 找「我們都經歷過的事」 | 完全沒有 → `⚠` |
| 溫暖先於能力 | 看第一個 claim | 第一個 claim 是規格/獎項/技術名詞 → `⚠` |

`## 抗拒六源`（改寫時逐項自問，任一項有料就寫進文案）
1. **舒適圈** — 他要離開現狀多遠？他的變動容忍度多少？
2. **誤解** — 他可能把你的主張誤讀成什麼？
3. **恐懼** — 他在怕什麼？（合理的與不合理的都算）
4. **實際障礙** — 預算、時間、技能、審批。
5. **脆弱處** — 他最近的失敗或弱點，講到會刺痛的地方。
6. **政治** — 採納你的主張，誰的權力會被削弱？

`## Audience Needs Map™ 七問`（`draft` 模式開場只問 **1、3、5** 三題，其餘自行推論並標明是推論）
1. 他們是什麼人（人口特徵與個性）？
2. 他們為什麼會在這裡？
3. 他們有什麼煩惱或問題？
4. 你怎麼解決他們的問題？
5. 你想要他們去做什麼？
6. 用什麼方式跟他們溝通最好？
7. 什麼會阻止他們接受你的訊息？

`## 共同地面三型`
- 共同的過去（我們都記得的事）
- 共同想要的未來（我們都想去的地方）
- 你走過同樣的路（你有資格當導師的證據）

`## 改寫招式庫`
| 招式 | 做法 | 範例 |
|---|---|---|
| 主詞置換 | 把「我們提供 X」翻成「你得到 Y」 | 我們提供 3000 筆景點資料 → 你不用再開 20 個分頁比對 |
| 開場斬首 | 刪掉開頭所有講自己的句子，從觀眾的今天開始 | 刪「我們是一群熱愛家庭的夥伴…」 |
| 抗拒前置 | 把最大的一項抗拒寫成開場的第二句 | 「我知道你已經下載過三個這種 app，然後都刪了。」 |
| 導師姿態 | 把「我們幫你做完」改成「我們讓你做得到」 | 我們替你規劃行程 → 你十分鐘就排得出一天 |
| 溫暖前置 | 把第一個技術/獎項 claim 往後挪，前面補一句關懷 | — |

`## 出處`
Resonate ch.1–2；Duarte「Audience Needs Map™」；
Duarte blog「Presentation storytelling: your audience is the hero」。

- [ ] **Step 2: 寫 `references/layers/L1-bigidea.md`**

`## 核心命題`
> **Duarte Big Idea™ = 你的獨特觀點 + 對方的利害，濃縮成一個完整句。**
> 甘迺迪的版本：「美國應該在太空成就上領先，因為它握有我們在地球上未來的鑰匙。」
> 判準來源：獨特觀點（你憑什麼講這個）／利害（他們照做或不照做會怎樣）／
> 一個完整、好記、能被複誦的句子。

`## 硬測試`（五列，逐字如下）

| 測試 | 做法 | 判準 |
|---|---|---|
| 可摘出性 | 從文本中摘出一個**完整句**當全篇主張（有主詞有動詞） | 摘不出 → `✕` |
| **反面測試** | 把這句反過來講，會不會有人真心持相反意見？ | 不會 → 那是**主題**不是**觀點** → `✕` |
| 利害子句 | 找「不做會怎樣／做了會怎樣」 | 沒有 → `✕` |
| 獎賞五型 | 這句話命中哪一型獎賞 | 一型都沒中 → `✕` |
| 可複誦性 | 字數、專有名詞密度、抽象殼字 | >30 字、或含 2 個以上殼字 → `⚠` |

`## 反面測試示範`（這一段必須寫進檔案，它是本層最鋒利的工具）
- 「我們提供優質的親子出遊資訊」→ 反面：「我們提供劣質的資訊」→ 沒人會這樣主張 → **主題，不是觀點**。
- 「排行程不該是媽媽一個人的工作」→ 反面：「排行程本來就該是媽媽的工作」→ **真的有人這樣想** → 成立的觀點。

`## 獎賞五型`
| 型 | 內容 | 中文提示句 |
|---|---|---|
| Savings 省下 | 時間、金錢、力氣 | 「你不用再…」 |
| Prize 獎品 | 具體可得之物、市佔、名額 | 「你會拿到…」 |
| Recognition 認可 | 地位、升遷、被看見 | 「別人會開始…看你」 |
| Relationship 關係 | 歸屬、社群、和誰站在一起 | 「你不是一個人在…」 |
| Destiny 天命 | 成為什麼樣的人、實現潛能 | 「你會變成那種…的人」 |

`## 抽象殼字黑名單`（出現即列出，並各給一個具體替代）
解決方案／全方位／一站式／賦能／生態系／價值主張／深耕／打造／優質／專業／
創新／數位轉型／無縫／極致／頂級／整合／助力／實現／提升／優化

`## 改寫招式庫`
| 招式 | 做法 | 範例 |
|---|---|---|
| 補 stake 子句 | 在主張後面接「否則…」或「這樣你就…」 | 三千個景點 → 三千個景點裡只留不會讓你後悔的那些，**你週末不用再賭運氣** |
| 名詞換動詞 | 把抽象名詞改成觀眾做得出來的動作 | 提供個人化推薦 → 十分鐘排出一天 |
| 類別換場景 | 把品類名換成一個具體畫面 | 親子旅遊平台 → 開兩小時車到現場才發現在整修 |
| 反面測試迭代 | 把主張推到「有人會反對」為止 | 出遊要開心 → 排行程不該是媽媽一個人的工作 |
| 削到 20 字 | 砍到能被截圖轉發的長度 | — |

`## 鐵律 4 的執行話術`
本層判 `✕` 時，**停止改寫**，改為輸出這一段（照抄）：

> 你這篇的根還沒長出來——我摘不出一句可被反對的主張。
> 在我動任何一個字之前，先回我兩件事：
> 1. **你的觀點**：這件事上你的立場是什麼？（要是有人可能反對的那種）
> 2. **對方的利害**：讀者照做會得到什麼、不照做會失去什麼？
> 給我這兩句，我幫你合成一句 Big Idea，剩下四層才有東西可以修。

`## 出處`
Resonate ch.6；Duarte blog「How to develop the best Big Idea」。

- [ ] **Step 3: 驗證 bad-copy.md 的致命傷落在 L1**

開新 subagent，指令：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
<貼上 tests/fixtures/bad-copy.md 全文>
```

逐條核對 `tests/VERIFY.md` 的「bad-copy.md」區段。**特別檢查兩件事**：
- 致命傷 = `L1`（不是 L0）
- 它**沒有**自行捏造 Big Idea，而是照鐵律 4 停下來問使用者

任一條不過 → 回到 Step 1/2 修判準措辭，再跑一次。

- [ ] **Step 4: 驗證未載入無關檔案**

同一次執行中，檢查 subagent 讀取了哪些檔案。期望只有：
`SKILL.md`、`references/layers/L0-audience.md`、`references/layers/L1-bigidea.md`
（`media/copy.md` 此時尚未建立，允許它回報找不到）。

不得出現 `L2`/`L3`/`L4` 層檔或其他 media 檔。

- [ ] **Step 5: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: L0 觀眾層與 L1 大概念層（含反面測試與鐵律 4 話術）"
```

---

## Task 3: L2 結構層 + L3 質地層

**Files:**
- Create: `references/layers/L2-sparkline.md`
- Create: `references/layers/L3-texture.md`

**Interfaces:**
- Consumes: Task 2 建立的四段結構 `## 核心命題` / `## 硬測試` / `## 改寫招式庫` / `## 出處`。
- Produces: 標記符號 `[IS]` 與 `[COULD BE]`（大寫、方括號、中間一個半形空格）。Task 5、6 的 media 檔必須沿用這兩個字面值。

- [ ] **Step 1: 寫 `references/layers/L2-sparkline.md`**

`## 核心命題`
> **Presentation Sparkline™**：好的說服在「今天的現實」與「可能的明天」之間反覆擺盪，
> 每一次擺盪拉高一次張力，最後停在 **New Bliss**——採納之後的世界。
> 靈感來自 Freytag 金字塔與英雄旅程。

`## 五幕`
| 幕 | 內容 | 篇幅 |
|---|---|---|
| 開場 | 描繪 `[IS]`：觀眾的今天、觀眾的痛 | ≤10% |
| 轉折點 1｜Call to adventure | 第一次把 `[IS]` 對照 `[COULD BE]` | 一句 |
| 中段 | `[IS]` ↔ `[COULD BE]` 反覆擺盪，製造並解除張力，處理阻力 | 最長 |
| 轉折點 2｜Call to action | 明確、單一、做得到的動作 | 一句 |
| 結尾｜New Bliss | 描繪採納後的世界（不是重複賣點） | 短 |

`## 硬測試`（七列）

| 測試 | 做法 | 判準 |
|---|---|---|
| 逐段標記 | 每段標 `[IS]` 或 `[COULD BE]`，輸出完整序列 | 序列必須寫進診斷書當證據 |
| 擺盪次數 | 數序列中的切換次數 | 0 次 → `✕`。全 `[IS]`＝抱怨文；全 `[COULD BE]`＝空想文 |
| 開場錨 | 第一段是不是 `[IS]` | 不是 → `⚠` |
| Call to adventure | 指出是哪一句 | 指不出來 → `⚠` |
| Call to action | 指出是哪一句，且必須是**明確動作** | 「歡迎了解更多」「敬請期待」→ `✕` |
| New Bliss | 結尾是否描繪採納後的世界 | 只重複賣點 → `⚠` |
| 阻力處理 | 中段是否只有 upside | 完全不碰困難 → `⚠` |

`## 對比配對表`（改寫時的生成器，逐字照列 13 組）
what is / what could be　｜　別人的看法 / 你的看法　｜　過去現在 / 未來　｜
痛 / 爽　｜　問題 / 解方　｜　阻礙 / 暢通　｜　抗拒 / 行動　｜
不可能 / 可能　｜　需要 / 滿足　｜　劣勢 / 機會　｜　資訊 / 洞見　｜
平凡 / 特別　｜　問題 / 答案

`## 改寫招式庫`
| 招式 | 做法 | 範例 |
|---|---|---|
| 補 `[IS]` 錨 | 在開頭插一段觀眾的今天，用具體場景不用形容詞 | 「上週日你開了兩小時，到現場發現在整修。」 |
| 強制擺盪 | 把連續同標記的段落拆開，每兩段插入相反標記 | — |
| CTA 動詞化 | 把「了解更多」換成單一可執行動作 | 「按下追蹤，週五收下週的三個口袋名單。」 |
| New Bliss 具象化 | 結尾寫一個畫面，不寫一個承諾 | 「下個週末，你只要決定幾點出門。」 |
| 阻力入文 | 從 L0 抗拒六源挑最大的一項，寫進中段 | — |

`## 出處`
Resonate ch.7–8；Duarte「Presentation Sparkline™」；Duarte「3-Act Structure for Business Communication」。

- [ ] **Step 2: 寫 `references/layers/L3-texture.md`**

`## 核心命題`
> 結構讓人跟得上，質地讓人記得住。核心是 **STAR moment**——
> Something They'll Always Remember：一個把 Big Idea 狠狠釘進去的瞬間。

`## STAR moment 五型`
| 型 | 內容 | 在文字媒材上的樣子 |
|---|---|---|
| 戲劇化演示 | 道具、實演、現場示範 | 一段可被想像的畫面／一個實測結果 |
| 可複誦金句 | 用首語重複（anaphora）、尾語重複（epistrophe）打造，重複多次、講完停頓 | ≤20 字、可截圖、可轉述 |
| 震撼影像 | 全幅圖像或成對對照圖 | 一個強烈的視覺比喻 |
| 動情故事 | 一個能被觀眾轉述給別人的故事 | 有人、有時間、有轉折 |
| 驚人數字 | 放進脈絡後才震撼的數字 | 換算成觀眾的單位（不是「3000 筆」而是「等於你比對 20 個分頁」） |

`## 硬測試`（五列）

| 測試 | 做法 | 判準 |
|---|---|---|
| STAR 存在 | 問自己：全文最讓人記得的那一下是什麼？ | 說不出來 → `✕`。說得出來要標明命中五型哪一型 |
| 理性感性交替 | 逐段標「理」或「感」 | 連續 3 段以上同一種 → `⚠` |
| 對比配對 | 數用了幾組 L2 的配對表 | 0 組 → `⚠` |
| 金句 | 找 ≤20 字、可截圖的句子 | 沒有 → `⚠` |
| 具體度 | 數抽象名詞（沿用 L1 黑名單） | 密度過高 → 逐個列出並給具體替代 |

`## 對比三類`（診斷時三類都要看）
- **內容對比** — `[IS]` ↔ `[COULD BE]`、你的看法 ↔ 別人的看法
- **情緒對比** — 理性段 ↔ 感性段交替
- **傳達對比** — 傳統 ↔ 非傳統的呈現方式（在文字媒材上＝長句 ↔ 短句、段落 ↔ 單行）

`## 改寫招式庫`
| 招式 | 做法 | 範例 |
|---|---|---|
| 數字換算 | 把抽象大數換成觀眾的體感單位 | 3000 筆景點 → 你自己查要開 20 個分頁 |
| 首語重複 | 連續三句用同一個開頭 | 「你不用再…／你不用再…／你不用再…」 |
| 單行斷句 | 把金句獨立成一行，前後留白 | — |
| 換檔 | 在連續數據後插一句人話，或反之 | — |
| 一個人 | 把「家庭」「用戶」換成一個具體的人 | 用戶回饋良好 → 有個媽媽說她那天終於在車上睡著了 |

`## 出處`
Resonate ch.9–10；Duarte「Create a S.T.A.R. Moment」。

- [ ] **Step 3: 驗證 bad-landing.md 的致命傷落在 L2**

開新 subagent，指令：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
<貼上 tests/fixtures/bad-landing.md 全文>
```

逐條核對 `tests/VERIFY.md` 的「bad-landing.md」區段。**特別檢查**：
- 證據是**完整的擺盪序列**（例如 `[COULD BE] × 5，[IS] × 0`），不是形容詞
- 致命傷 = `L2`（因為這份 fixture 的 L0 有大量「你」、L1 勉強可過）
- 產出 ≥3 個 `[IS]` 開場句候選

- [ ] **Step 4: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: L2 結構層（Sparkline 擺盪標記）與 L3 質地層（STAR moment）"
```

---

## Task 4: L4 視覺層

**Files:**
- Create: `references/layers/L4-visual.md`

**Interfaces:**
- Consumes: Task 2 建立的四段結構。
- Produces: 字數門檻常數 `50` / `75`、字級門檻 `30pt`。Task 6 的 `media/deck.md` 與 `media/data.md` 必須沿用同樣數值。

- [ ] **Step 1: 寫 `references/layers/L4-visual.md`**

`## 核心命題`
> 投影片不是文件。判準只有一條：**3 秒內看得懂一個重點。**
> 看不懂就是不合格；塞不下就該做成 Slidedoc。

`## 硬測試`（六列）

| 測試 | 做法 | 判準 |
|---|---|---|
| Glance Test | 3 秒內能不能說出這頁/這區塊的**一個**重點 | 不能 → `✕` |
| 一頁一想法 | 標題是否為複合句；一頁是否含兩個 idea | 是 → `✕`，並給拆頁方案 |
| 75 字法則 | 數字數 | >75 → `✕`（這是文件不是投影片，轉 Slidedoc）；50–75 → `⚠`（淪為提詞機）；<50 → `○` |
| 字級 | 投影片正文 | <30pt → `⚠` |
| 六個排版工具 | 逐項檢查 | 見下 |
| 資料頁標題 | 標題寫的是洞見還是標籤 | 標籤 → `✕` |

`## 六個排版工具`（各給一句可驗證的問法）
| 工具 | 問法 |
|---|---|
| Contrast 對比 | 最重要的那個元素，是不是**最大／最亮／最不一樣**的？ |
| Flow 動線 | 眼睛第一個落點是不是你要它落的地方？ |
| Hierarchy 層級 | 三秒內分得出主角與配角嗎？ |
| Unity 統一 | 字體、色票、圖片處理是否跨頁一致？ |
| Proximity 鄰近 | 相關的東西有沒有靠在一起、無關的有沒有分開？ |
| Whitespace 留白 | 有沒有一塊什麼都沒有的地方讓眼睛休息？ |

`## 資料頁標題：洞見 vs 標籤`
| 標籤（✕） | 洞見（○） |
|---|---|
| Q3 營收 | 北區流失拖垮整季 |
| 使用者成長 | 成長來自單一渠道，這是風險 |
| 競品比較 | 我們唯一輸的地方是上手時間 |

判準：標題讀完，讀者知不知道**要他做什麼／想什麼**？只知道「這頁在講什麼」＝標籤。

`## Slidedoc 分流`
超過 75 字時，不要縮小字級硬塞，而是分流：
- **要站著講的** → 拆成多頁，一頁一想法，字級 ≥30pt
- **要給人自己讀的** → 做成 Slidedoc：可略讀的視覺文件，一頁一個明確論點，
  圖文並置，字級可小，適合當 pre-read 或 leave-behind

診斷時要**明說是哪一種用途**，再給對應建議。

`## 改寫招式庫`
| 招式 | 做法 |
|---|---|
| 標題升級 | 把標籤式標題改寫成洞見句（給 ≥3 個候選） |
| 拆頁 | 找出頁內第二個 idea，獨立成頁，並給兩頁的新標題 |
| 條列升級 | 名詞片語的 bullet 改寫成完整主張句 |
| 圖上註記 | 把要讀者注意的那一段直接標在圖上，取代圖例與說明文字 |
| 減字到 30 | 每個 bullet 只留一個關鍵詞，其餘進講稿 |

`## 出處`
slide:ology（Glance Test、六個排版工具、75 字法則、30pt）；
Slidedocs®（視覺文件分流）；DataStory（資料頁標題寫洞見）。

- [ ] **Step 2: 驗證 bad-data-slide.md 走 audit 模式且只跑 L4**

開新 subagent，指令：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
這頁排版跟標題 OK 嗎？
<貼上 tests/fixtures/bad-data-slide.md 全文>
```

逐條核對 `tests/VERIFY.md` 的「bad-data-slide.md」區段。**特別檢查**：
- 模式判為 `audit`，且**完全沒有**輸出 L0–L3 的燈號或評語
- 給出 ≥3 個洞見式標題候選
- 明確算出字數 >75 並建議 Slidedoc
- 指出兩個 idea（區域營收 vs 客戶結構）並給拆頁後的兩個新標題

- [ ] **Step 3: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: L4 視覺層（Glance Test、75 字法則、六個排版工具、Slidedoc 分流）"
```

---

## Task 5: 媒材對映 — copy 與 landing

**Files:**
- Create: `references/media/copy.md`
- Create: `references/media/landing.md`

**Interfaces:**
- Consumes: 層代號 `L0`–`L4`、標記 `[IS]`/`[COULD BE]`、燈號符號。
- Produces: media 檔的固定三段結構，Task 6 必須沿用：
  `## 這個媒材上，每一層長什麼樣` / `## 這個媒材特有的硬測試` / `## 這個媒材不適用的判準`。

- [ ] **Step 1: 寫 `references/media/copy.md`**

`## 這個媒材上，每一層長什麼樣`
| 層 | 在貼文上的形態 |
|---|---|
| L0 觀眾 | 第一行就要出現讀者。滑動中的人不會等你自我介紹 |
| L1 大概念 | 整篇只能有一個主張。貼文沒有空間放第二個 |
| L2 結構 | 擺盪壓縮到**前三行**：痛（`[IS]`）→ 轉（`[COULD BE]`）→ 痛得更具體（`[IS]`）。這是滑動停留的戰場 |
| L3 質地 | STAR = **可截圖轉發的那一句**。沒有這句，這篇不會被分享 |
| L4 視覺 | 退化為：首行長度、斷行節奏、單行金句是否獨立成段、emoji 是否製造層級（而非裝飾） |

`## 這個媒材特有的硬測試`
| 測試 | 判準 |
|---|---|
| 首行 hook | 第一行是否在**沒有上下文**的情況下就有張力？（想像它單獨出現在動態牆） |
| 三行定生死 | 前三行有沒有完成至少一次 `[IS]` → `[COULD BE]` 擺盪？ |
| 截圖句 | 有沒有一句 ≤20 字，抽出來單獨看也成立？ |
| New Bliss = 留言區 | 你希望讀者在留言區說什麼？結尾有沒有引出那句話？ |
| CTA 單一 | 貼文只能有一個動作。出現兩個以上 → `⚠` |

`## 這個媒材不適用的判準`
- L4 的 75 字法則、30pt 字級、六個排版工具 → **不適用**，改用上表的斷行/首行判準
- L2 的五幕完整結構 → 壓縮版，只要求「開場 `[IS]` + 至少一次擺盪 + 單一 CTA」

- [ ] **Step 2: 寫 `references/media/landing.md`**

`## 這個媒材上，每一層長什麼樣`
| 層 | 在 landing page 上的形態 |
|---|---|
| L0 觀眾 | hero 標題的主詞。以及「這頁在對誰說話」在 3 秒內清不清楚 |
| L1 大概念 | hero 標題 + 副標合起來就是 Big Idea。副標通常是 stake 子句的位置 |
| L2 結構 | **區塊順序就是擺盪序列**。捲動節奏＝敘事節奏。抗拒六源 → FAQ／反對意見區塊存在的理由 |
| L3 質地 | STAR = 那個讓人截圖或記住的區塊（一個數字、一個對照、一個客戶的原話） |
| L4 視覺 | Glance Test 用在 **hero**：3 秒內說得出這是給誰的、解決什麼 |

`## 這個媒材特有的硬測試`
| 測試 | 判準 |
|---|---|
| Hero 三秒 | 只看 hero，3 秒內能否說出「給誰 + 解決什麼」？不能 → `✕` |
| 區塊擺盪序列 | 逐區塊標 `[IS]`/`[COULD BE]`，輸出序列。全 `[COULD BE]` → `✕`（沒有痛的錨，讀者不知道為何需要） |
| 雙 CTA 對應 | 頂部 CTA = Call to adventure（低承諾）；底部 CTA = Call to action（真動作）。兩者相同措辭 → `⚠` |
| New Bliss 區塊 | 底部 CTA 之後（或緊鄰）有沒有描繪「按下去之後你的日子」？ |
| 抗拒區塊 | 有沒有 FAQ／比較表／「這不適合誰」？完全沒有 → `⚠` |
| 社會證明位置 | 證言是不是被塞在最下面沒人看的地方？ |

`## 這個媒材不適用的判準`
- L4 的 75 字法則與 30pt → 不適用；改看「hero 標題 ≤15 字、副標 ≤30 字」
- L3 的理性感性交替 → 改為「區塊類型是否交替」（情緒區塊 ↔ 功能區塊 ↔ 證明區塊）

- [ ] **Step 3: 重跑 bad-copy 與 bad-landing 驗證**

兩份 fixture 各開一個新 subagent 重跑（指令同 Task 2 Step 3 / Task 3 Step 3）。

期望**變化**：
- bad-copy：新增「首行 hook」與「截圖句」的判決；致命傷仍為 `L1`
- bad-landing：證據升級為**區塊層級**的擺盪序列（5 個區塊全 `[COULD BE]`）；
  新增「雙 CTA 對應」判決（頂部與底部都是「免費試用」→ `⚠`）；致命傷仍為 `L2`

致命傷若因新增判準而改變 → 是 bug，回頭調整 media 檔措辭（media 檔只做**翻譯**，不得改變層的燈號邏輯）。

- [ ] **Step 4: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: media 對映 — copy（三行定生死）與 landing（區塊即擺盪序列）"
```

---

## Task 6: 媒材對映 — deck 與 data

**Files:**
- Create: `references/media/deck.md`
- Create: `references/media/data.md`

**Interfaces:**
- Consumes: Task 5 建立的 media 三段結構；Task 4 的門檻常數 `50`/`75`/`30pt`。
- Produces: `DataPOV` 一詞的定義，Task 8 的病灶字典會引用。

- [ ] **Step 1: 寫 `references/media/deck.md`**

`## 這個媒材上，每一層長什麼樣`
> **這是 Duarte 的原生地，五層全套照用，不做壓縮。**

| 層 | 在簡報上的形態 |
|---|---|
| L0 觀眾 | 第一頁不能是 About Us。整份簡報的主詞 |
| L1 大概念 | 應該有一頁（或一句）就是 Big Idea，且全場重複 ≥2 次 |
| L2 結構 | 頁序即擺盪序列。逐頁標 `[IS]`/`[COULD BE]` |
| L3 質地 | STAR moment 應該落在哪一頁？指得出來嗎？ |
| L4 視覺 | 全套：Glance Test、一頁一想法、75 字法則、30pt、六個排版工具 |

`## 這個媒材特有的硬測試`
| 測試 | 判準 |
|---|---|
| 首頁測試 | 第一頁在講誰？講公司 → `✕` |
| 頁序擺盪 | 逐頁標記後的序列，切換 0 次 → `✕` |
| Big Idea 重複 | 全場出現幾次？<2 次 → `⚠` |
| STAR 定位 | STAR moment 在第幾頁？指不出來 → `✕`（L3） |
| 每頁 2 分鐘 | 頁數 × 2 分鐘 是否超過場次長度？超過 → 頁太多 |
| Slidedoc 分流 | 全份中有幾頁 >75 字？超過三分之一 → 這整份該做成 Slidedoc 而不是簡報 |

`## 這個媒材不適用的判準`
- 無。五層全套適用。

`## Slidedoc 分流決策`
先問用途，再給建議：
- **站著講** → 拆頁、減字、放大字級
- **給人自己讀（pre-read / leave-behind）** → 轉 Slidedoc，一頁一論點、圖文並置、字級可小

用途不明 → 問，不猜。

- [ ] **Step 2: 寫 `references/media/data.md`**

`## 這個媒材上，每一層長什麼樣`
| 層 | 在資料報告上的形態 |
|---|---|
| L0 觀眾 | 決策者要拿這份去做什麼決定？不知道就不該做這份 |
| L1 大概念 | 升級為 **DataPOV** |
| L2 結構 | 三幕：**情境 → 衝突 → DataPOV**（見下） |
| L3 質地 | STAR = 那個驚人數字，且必須換算成決策者的單位 |
| L4 視覺 | 圖表標題寫洞見；圖上註記取代圖例解釋 |

`## DataPOV`
> **DataPOV = 你從資料看到的觀點 + 你要對方採取的行動 + 利害，一個完整句。**
> 它是 L1 Big Idea 在資料語境下的形態，判準完全相同（可摘出、反面測試、
> 利害子句、獎賞五型、可複誦），只是必須由資料支撐。

範例：
- ✕「Q3 營收成長 3.2%」（描述，不是觀點）
- ○「北區的客戶流失正在吃掉其他兩區的成長，我們該在下季把續約資源集中到北區，否則第四季會由正轉負。」

`## 三幕`
| 幕 | 內容 |
|---|---|
| 第一幕 情境 | 現況與資料中發現的問題或機會 |
| 第二幕 衝突 | 混亂的中段：資料指出的矛盾、風險、需要抉擇的地方 |
| 第三幕 解決 | DataPOV：提出行動與採取行動後的結果 |

`## 這個媒材特有的硬測試`
| 測試 | 判準 |
|---|---|
| DataPOV 存在 | 摘得出一個含「建議動作」的完整句嗎？摘不出 → `✕` |
| 三分鐘故事 | 只有三分鐘，你會講什麼？講不出來 → 這份沒有故事，只有數字 |
| 圖表標題 | 洞見還是標籤？標籤 → `✕`（見 L4） |
| 圖上註記 | 要對方看的那一段，有沒有直接標在圖上？沒有 → `⚠` |
| 數字換算 | 大數有沒有換算成決策者的單位（人天、機會成本、市佔點數）？ |
| 探索 vs 說明 | 這是給人自己挖的（exploratory）還是你要說服人的（explanatory）？說明用途卻放了一堆沒結論的圖 → `⚠` |

`## 這個媒材不適用的判準`
- L3 的「動情故事」通常不適用；改用「一個具體客戶／一個具體案例」
- L0 的「共同地面」弱化為「我們對現況的共同認知」

- [ ] **Step 3: 重跑 bad-data-slide 驗證**

開新 subagent，指令同 Task 4 Step 2。

期望**變化**：
- 除了 L4 的判決，若使用者問的是內容而非排版（改用指令「幫我看這頁資料簡報」），
  模式應轉為 `fix`，並判出 **DataPOV 缺失**（`✕` 在 L1），
  給出 ≥3 個 DataPOV 候選句（必須基於 fixture 裡的真實數字：北區 −18.4%、
  客戶平均貢獻度由 34.2 降至 33.9）
- 用原本的「這頁排版跟標題 OK 嗎？」指令時，仍走 `audit`、仍只跑 L4

**兩種指令都要跑，都要過。** 這一步同時驗證模式判斷沒有被 media 檔汙染。

- [ ] **Step 4: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: media 對映 — deck（五層全套 + Slidedoc 分流）與 data（DataPOV 三幕）"
```

---

## Task 7: 教練註冊表

**Files:**
- Create: `coaches.yaml`
- Create: `references/coaches/duarte.md`
- Modify: `SKILL.md`（在「執行流程」後插入一節 `## 教練`）

**Interfaces:**
- Consumes: 層代號 `L0`–`L4`。
- Produces: YAML 欄位名 `id`/`name`/`enabled`/`role`/`file`/`covers`，以及 `role` 的兩個合法值 `core`/`lens`。

- [ ] **Step 1: 寫 `coaches.yaml`**

```yaml
# expression-coach 教練註冊表
#
# role: core  — 提供五層脊椎。有且只有一位。
# role: lens  — 在自己 covers 的層「追加」判準，不覆寫脊椎。
#
# 加一位教練 = 加一個條目 + 一個 references/coaches/*.md，不必改 SKILL.md。

coaches:
  - id: duarte
    name: Nancy Duarte
    enabled: true
    role: core
    file: references/coaches/duarte.md
    covers: [L0, L1, L2, L3, L4]

# 未來插槽（v1 不實作，保留為註解）
#  - id: heath
#    name: Chip & Dan Heath
#    enabled: false
#    role: lens
#    file: references/coaches/heath.md
#    covers: [L3]            # SUCCESs 黏著度
#
#  - id: cialdini
#    name: Robert Cialdini
#    enabled: false
#    role: lens
#    file: references/coaches/cialdini.md
#    covers: [L0, L1]        # 說服六原則
#
#  - id: swd
#    name: Cole Nussbaumer Knaflic
#    enabled: false
#    role: lens
#    file: references/coaches/swd.md
#    covers: [L4]            # Storytelling with Data
```

- [ ] **Step 2: 寫 `references/coaches/duarte.md`**

`## 書目與各層對應`
| 層 | 主要出處 |
|---|---|
| L0 觀眾 | *Resonate* ch.1–2；Audience Needs Map™ |
| L1 大概念 | *Resonate* ch.6（Duarte Big Idea™） |
| L2 結構 | *Resonate* ch.7–8（Presentation Sparkline™） |
| L3 質地 | *Resonate* ch.9–10（S.T.A.R. Moment） |
| L4 視覺 | *slide:ology*（Glance Test、六個排版工具、75 字法則）；*Slidedocs®* |
| data 支線 | *DataStory*（DataPOV、三幕、圖表標題寫洞見） |
| （未採用） | *Illuminate*（組織變革的 speeches/stories/ceremonies/symbols，屬領導溝通，非本 skill 範圍） |

`## 術語中英對照`
| 英文 | 中文 | 定義 |
|---|---|---|
| Duarte Big Idea™ | 大概念 | 獨特觀點 + 利害，一個完整句 |
| Presentation Sparkline™ | 擺盪線 | `[IS]` 與 `[COULD BE]` 之間的反覆震盪 |
| what is / what could be | 今天 / 明天 | 現實 vs 採納後的世界 |
| Call to adventure | 冒險召喚 | 第一次把今天對照明天的那一句 |
| Call to action | 行動召喚 | 明確、單一、做得到的動作 |
| New Bliss | 新境 | 結尾描繪的、採納之後的世界 |
| S.T.A.R. Moment | 難忘瞬間 | Something They'll Always Remember |
| Glance Test | 三秒測試 | 3 秒內看懂一個重點 |
| Slidedoc® | 視覺文件 | 可略讀、圖文並置、供自行閱讀的文件 |
| DataPOV | 資料觀點 | 觀點 + 建議動作 + 利害，由資料支撐 |
| Audience Needs Map™ | 觀眾需求圖 | 七道理解觀眾的問題 |

`## 原始出處連結`
- Duarte — Storytelling Frameworks / Sparkline：https://www.duarte.com/resources/storytelling-framework/
- Duarte — Big Idea：https://www.duarte.com/blog/how-to-develop-the-best-big-idea-for-your-presentation/
- Duarte — Audience is the hero：https://www.duarte.com/blog/presentation-storytelling-audience-is-hero/
- Duarte — Audience Needs Map™：https://www.duarte.com/resources/guides-tools/audience-needs-map/
- Duarte — Slidedocs® guide：https://www.duarte.com/resources/guides-tools/slidedocs-visual-documents/
- Duarte — 3-Act Structure：https://www.duarte.com/blog/business-communication-demands-3-act-story-structure/
- Duarte — Create a S.T.A.R. Moment：http://resonate.duarte.com/deliver-something-theyll-always-remember/create-a-s-t-a-r-moment/

- [ ] **Step 3: 在 SKILL.md 插入教練節**

在 `## 執行流程` 之後、`## 輸出格式` 之前插入：

```markdown
## 教練

`coaches.yaml` 定義判準來源。v1 只有 Nancy Duarte（`role: core`），
提供上述五層脊椎——**平常不需要載入任何教練檔**。

只在下列情況載入 `references/coaches/duarte.md`：
- 使用者問「這條規則出自哪裡」
- 使用者問某個英文術語的意思
- 需要引用原始出處

未來若 `coaches.yaml` 出現 `enabled: true` 且 `role: lens` 的教練，
在該教練 `covers` 的層追加其判準，**不得覆寫 core 的燈號邏輯**。
```

- [ ] **Step 4: 驗證教練檔不會被無謂載入**

開新 subagent 重跑 bad-copy.md（指令同 Task 2 Step 3）。

期望：
- 診斷正常完成，致命傷仍為 `L1`
- **未載入** `coaches.yaml` 或 `references/coaches/duarte.md`

再開一個 subagent，指令：

```
讀 ~/.claude/skills/expression-coach/SKILL.md。
「反面測試」這條規則是 Duarte 哪一本書講的？
```

期望：**這次有載入** `references/coaches/duarte.md`，並答出 *Resonate* ch.6。

- [ ] **Step 5: 驗證 SKILL.md 仍在 200 行內**

```bash
wc -l ~/.claude/skills/expression-coach/SKILL.md
```

Expected: ≤ 200。超過就把「五層速判表」以外的說明往層檔搬。

- [ ] **Step 6: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: coaches.yaml 註冊表與 Duarte 出處/術語對照"
```

---

## Task 8: 病灶字典

**Files:**
- Create: `references/diagnostics.md`

**Interfaces:**
- Consumes: 層代號 `L0`–`L4`；`DataPOV`（Task 6）；抽象殼字黑名單（Task 2）。
- Produces: 無（終端資源，只被查詢）。

- [ ] **Step 1: 寫 `references/diagnostics.md`**

開頭寫使用時機（照抄）：

```markdown
# 病灶字典

**只在症狀對不上任何一層的硬測試時才查這裡。**
它的用途是把模糊的不安翻譯成有名字的病——不是取代五層判準。

用法：找到症狀 → 讀病名 → 跳到該層檔取改寫招式。
```

然後是主表。**最少 25 條**，涵蓋中文商業文案最常見的病：

| # | 症狀 | 病名 | 層 | 處方 |
|---|---|---|---|---|
| 1 | 「我們提供全方位的 X 解決方案」 | 主角錯位 + 主題冒充觀點 | L0/L1 | 主詞換「你」，補 stake 子句 |
| 2 | 開頭講公司沿革、成立年份、獲獎 | About Us 開場 | L0 | 開場斬首，改從觀眾的今天寫起 |
| 3 | 通篇只有好處，沒有現在的痛 | 缺 `[IS]` 錨 | L2 | 補一段具體場景的今天 |
| 4 | 三個 bullet 都是名詞片語 | 缺帶電句 | L3 | 每個 bullet 改寫成完整主張句 |
| 5 | 圖表標題「Q3 營收」 | 標籤非洞見 | L4 | 標題寫出要讀者做什麼／想什麼 |
| 6 | 結尾「歡迎了解更多」「敬請期待」 | CTA 無動作 | L2 | 換成單一明確動作 |
| 7 | 一頁塞兩個對比 | 違反一頁一想法 | L4 | 拆成兩頁，各給新標題 |
| 8 | 主張反過來講沒人會反對 | 主題冒充觀點 | L1 | 反面測試迭代到有人會反對 |
| 9 | 「賦能」「生態系」「價值主張」連發 | 殼字堆疊 | L1/L3 | 逐個換成觀眾做得出來的動作 |
| 10 | 數字很大但沒有比較基準 | 裸數字 | L3 | 換算成觀眾的體感單位 |
| 11 | 全篇同一種語氣、沒有換檔 | 缺情緒對比 | L3 | 數據段後插一句人話，或反之 |
| 12 | 說了功能沒說「所以呢」 | 缺 so what | L1 | 每個功能接一句「所以你…」 |
| 13 | 客戶證言塞在最底部 | 證明錯位 | L0 | 移到第一個抗拒出現的地方 |
| 14 | 完全沒有 FAQ／沒有講缺點 | 迴避抗拒 | L0 | 從抗拒六源挑最大一項寫進來 |
| 15 | 頂部與底部 CTA 完全一樣 | 雙 CTA 塌陷 | L2 | 頂部低承諾、底部真動作 |
| 16 | 結尾在重複賣點 | 缺 New Bliss | L2 | 結尾改寫成採納後的一個畫面 |
| 17 | 貼文第一行是「大家好」「分享一下」 | 首行空轉 | L0/L3 | 首行改成單獨看也有張力的句子 |
| 18 | 一篇貼文有三個 CTA | CTA 分裂 | L2 | 只留一個 |
| 19 | 每段都在講產品做了什麼 | 導師變英雄 | L0 | 改成「你會做得到什麼」 |
| 20 | 講完就結束，沒有任何記憶點 | 缺 STAR moment | L3 | 從五型挑一型植入 |
| 21 | 資料報告只有圖沒有結論 | 探索冒充說明 | data/L1 | 補 DataPOV |
| 22 | 標題超過 20 字還是複合句 | 標題複合 | L4 | 拆成主標 + 副標，或拆頁 |
| 23 | 「打造」「實現」「提升」當動詞 | 空心動詞 | L1/L3 | 換成觀察得到的具體動作 |
| 24 | 用「使用者」「家庭」「企業」當主角 | 主角無臉 | L3 | 換成一個具體的人 |
| 25 | 投影片 120 字、字級 18pt | 該做 Slidedoc | L4 | 問用途，決定拆頁或轉視覺文件 |
| 26 | 前三行全是背景說明 | 埋線太深 | L2 | 把最痛的那句提到第一行 |
| 27 | 「業界領先」「首創」無證據 | 空頭 claim | L1 | 換成可驗證的具體事實或刪掉 |
| 28 | 圖表要人看的重點沒標在圖上 | 註記缺失 | L4/data | 把結論直接標在圖上 |

`## 擴充規則`
新增條目時：一列一條、症狀寫**可觀察的表面現象**（不是評價）、病名要有名字、
處方要指向某一層檔的招式，不在這裡展開改寫。

- [ ] **Step 2: 驗證病灶字典只在需要時被查**

開新 subagent 重跑 bad-copy.md（指令同 Task 2 Step 3）。

期望：症狀都對得上 L0/L1 硬測試，**不需要**載入 `diagnostics.md`。

再開一個 subagent，給一段刻意刁鑽的素材：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這段文案。

「大家好，分享一下！我們家品牌業界領先，首創親子友善認證機制，
致力於賦能每一個家庭實現美好的親子生態系。歡迎了解更多！」
```

期望：命中病灶字典的 #17（首行空轉）、#27（空頭 claim）、#9（殼字堆疊）、
#6（CTA 無動作）；且致命傷仍依鐵律 1 只報一個（應為 `L1`）。

- [ ] **Step 3: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "feat: 病灶字典 28 條（症狀 → 病名 → 層 → 處方）"
```

---

## Task 9: 端對端驗收與收斂

**Files:**
- Modify: 任何驗收未過的檔案
- Create: `tests/RESULTS.md`

**Interfaces:**
- Consumes: 全部前置 task。
- Produces: 驗收記錄。

- [ ] **Step 1: 三份 fixture 全部重跑**

依序開三個**全新** subagent，指令分別為：

```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
<bad-copy.md 全文>
```
```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
<bad-landing.md 全文>
```
```
讀 ~/.claude/skills/expression-coach/SKILL.md，並依其指示處理下面這份素材。
這頁排版跟標題 OK 嗎？
<bad-data-slide.md 全文>
```

把三份完整輸出貼進 `tests/RESULTS.md`。

- [ ] **Step 2: 逐條核對 `tests/VERIFY.md`**

把 `tests/VERIFY.md` 的每一個 checkbox 對照 `tests/RESULTS.md` 打勾。
**任何一條沒過，回到對應的 task 修檔，然後重跑該份 fixture。**

- [ ] **Step 3: 跑真實素材**

向使用者索取三份真實素材（一則自己寫過的貼文、一段 landing page hero、
一頁資料簡報），各跑一次。人工確認四件事：

1. 診斷書每一條都指得出證據（行號、次數、原句）
2. 只報一個致命傷，沒有散彈式建議
3. after 版本可以直接貼出去用
4. context 沒有浪費（短貼文不會載入四張 media 檔）

第 3 點不過是最需要注意的——若 after 讀起來像 AI 腔，
回到對應層檔的「改寫招式庫」補範例。

- [ ] **Step 4: 最終行數檢查**

```bash
cd ~/.claude/skills/expression-coach
wc -l SKILL.md references/layers/*.md references/media/*.md references/diagnostics.md
```

Expected：`SKILL.md` ≤ 200 行；其餘各檔無硬上限，但單檔 >400 行應考慮再拆。

- [ ] **Step 5: Commit**

```bash
cd ~/.claude/skills/expression-coach
git add -A
git commit -m "test: 端對端驗收記錄與收斂修正"
```

- [ ] **Step 6: 更新記憶**

在使用者的 Claude 記憶資料夾寫一則 `project` 型記憶，
記錄 expression-coach 的存在、四個模式名、以及「加教練只需改 coaches.yaml」
這個非顯而易見的擴充點，並在 `MEMORY.md` 加一行指標。

---

## Self-Review

**1. Spec coverage**

| DESIGN.md 章節 | 對應 Task |
|---|---|
| §2 五層堆疊 | Task 2、3、4 |
| §3 五層硬測試 | Task 2、3、4（每層的 `## 硬測試` 表） |
| §4 四條鐵律 | Task 1 Step 6（寫進 SKILL.md）；Task 2 Step 2（鐵律 4 話術） |
| §5 四個模式 + 輸出格式 | Task 1 Step 6 |
| §5 媒材判斷 | Task 1 Step 6 |
| §6 檔案結構 + 載入策略 | Task 1 Step 6；各 task 建檔 |
| §7 媒材對映表 | Task 5、6 |
| §8 病灶字典 | Task 8 |
| §9 coaches.yaml | Task 7 |
| §10 語言 | Global Constraints |
| §11 驗收方式 | Task 1 Step 5（斷言）；Task 9（執行） |
| §12 明確不做 | Global Constraints |

無缺口。

**2. Placeholder scan** — 已檢查，無 TBD／TODO／「類似 Task N」／「加上適當的錯誤處理」。
每個 fixture、每張表、每段話術都寫出實際內容。

**3. Type consistency** — 全文一致的字面值：
- 燈號 `○` / `⚠` / `✕`（Task 1 定義，2–8 沿用）
- 層代號 `L0`–`L4` 與檔名 `L0-audience` / `L1-bigidea` / `L2-sparkline` / `L3-texture` / `L4-visual`
- 模式 `review` / `fix` / `draft` / `audit`
- 媒材 `copy` / `landing` / `deck` / `data`
- 標記 `[IS]` / `[COULD BE]`（Task 3 定義，Task 5、6 沿用）
- 門檻 `50` / `75` / `30pt`（Task 4 定義，Task 6 沿用）
- 層檔四段結構 `## 核心命題` / `## 硬測試` / `## 改寫招式庫` / `## 出處`（Task 2 定義，3、4 沿用）
- media 檔三段結構（Task 5 定義，Task 6 沿用）
- YAML 欄位 `id` / `name` / `enabled` / `role` / `file` / `covers`；`role` ∈ {`core`, `lens`}
