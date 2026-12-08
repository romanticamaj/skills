# Contributing · 參與貢獻

## English

Skills are added one at a time and reviewed by Gary. To propose one:

1. Copy [`templates/SKILL.md.template`](templates/SKILL.md.template) to `plugins/<plugin>/skills/<skill-name>/SKILL.md`, where `<plugin>` is `video`, `music`, `voice` or `agents`.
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

1. 把 [`templates/SKILL.md.template`](templates/SKILL.md.template) 複製到 `plugins/<plugin>/skills/<skill-name>/SKILL.md`，`<plugin>` 是 `video`、`music`、`voice` 或 `agents`。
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
