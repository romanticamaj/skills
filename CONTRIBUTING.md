# Contributing · 參與貢獻

## English

Skills are added one at a time and reviewed by Gary. To propose one:

1. Copy [`templates/SKILL.md.template`](templates/SKILL.md.template) to `plugins/<plugin>/skills/<skill-name>/SKILL.md`, where `<plugin>` is `video`, `music`, `voice`, `writing` or `workflows`.
   - **Capability skill** (does one job: jump cut, captions, mastering, TTS) → `video`, `music`, `voice` or `writing`.
   - **Workflow skill** (takes a piece of work from start to finished deliverable, e.g. a slide-deck workflow) → `workflows`.

   **How a workflow references capability skills:** list them by skill name in a "Uses" section of the workflow's `SKILL.md`, with the plugin they live in, e.g.
   ```markdown
   ## Uses
   - `jump-cut` (video) — …
   - `loudness-check` (video) — …
   - `tts-narration` (voice) — …
   ```
   Call them by name rather than copying their content, and don't use relative paths into other plugin folders (Claude Code plugins are installed separately). If a workflow needs a capability skill, say so in its `description`, so users install that plugin too (e.g. `/plugin install video@romanticamaj`).
2. Frontmatter (required):
   ```yaml
   ---
   name: skill-name          # = folder name, lowercase kebab-case
   description: What it does and when to use it, with the phrases a user would say.
   ---
   ```
3. Optional folders next to `SKILL.md`: `scripts/`, `references/`, `assets/`.
4. **No private material:** no absolute local paths (`/workspace/...`, `/Users/...`), client or person names, API keys, tokens, or private media. Use placeholders.
5. Keep each skill focused on one task; say what "done" looks like and how to check it.
6. Validate before opening a PR:
   ```bash
   claude plugin validate .
   claude plugin validate plugins/<plugin>
   npx skills add . -l          # should list your skill
   ```
7. Bump the plugin's `version` in `plugins/<plugin>/.claude-plugin/plugin.json` when its skills change.

## 繁體中文

skill 一個一個加，由 Gary 審核。要新增：

1. 把 [`templates/SKILL.md.template`](templates/SKILL.md.template) 複製到 `plugins/<plugin>/skills/<skill-name>/SKILL.md`，`<plugin>` 是 `video`、`music`、`voice`、`writing` 或 `workflows`。
   - **能力 skill**（做好一件事：跳剪、字幕、母帶、TTS）→ `video`、`music`、`voice` 或 `writing`。
   - **流程 skill**（從開始到完成一個作品，例如投影片流程）→ `workflows`。

   **流程怎麼引用能力 skill：** 在流程的 `SKILL.md` 加一段「Uses」，用 skill 名稱列出，並註明所在 plugin，例如：
   ```markdown
   ## Uses
   - `jump-cut` (video) — …
   - `loudness-check` (video) — …
   - `tts-narration` (voice) — …
   ```
   用名稱呼叫，不要複製內容，也不要用相對路徑連到其他 plugin 資料夾（Claude Code 的 plugin 是分開安裝的）。流程需要某個能力 skill 時，在 `description` 寫明，使用者才知道要一起裝那個 plugin（例如 `/plugin install video@romanticamaj`）。
2. 必填 frontmatter：
   ```yaml
   ---
   name: skill-name          # 與資料夾同名，小寫加連字號
   description: 做什麼、什麼時候用，附上使用者會說的話。
   ---
   ```
3. `SKILL.md` 旁邊可選：`scripts/`、`references/`、`assets/`。
4. **不要放私人資料：** 本機絕對路徑（`/workspace/...`、`/Users/...`）、客戶或人名、API 金鑰、token、私人素材。用佔位字代替。
5. 每個 skill 只做一件事，寫清楚「完成」長什麼樣、怎麼檢查。
6. 開 PR 前先驗證：
   ```bash
   claude plugin validate .
   claude plugin validate plugins/<plugin>
   npx skills add . -l          # 應該列出你的 skill
   ```
7. plugin 裡的 skill 有變動時，更新 `plugins/<plugin>/.claude-plugin/plugin.json` 的 `version`。
