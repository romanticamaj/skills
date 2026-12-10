# romanticamaj/skills

[English](README.md)

**Gary Hsieh**（[@romanticamaj](https://github.com/romanticamaj)）的 agent skill，涵蓋影片剪輯、音樂、語音／TTS、寫作，以及從頭到尾的作品流程（workflows）。做成 **Claude Code plugin marketplace**，每個領域一個 plugin，只裝你需要的那一塊。

> 🚧 **目前只有骨架。** 目錄架構已建好，skill 會一個一個加。

屬於 [awesome-hub-gh](https://github.com/romanticamaj/awesome-hub-gh) 系列：Gary 依任務索引的開源 AI 工具清單。

## Plugin

| Plugin | 內容 | Skill 數 | 安裝 |
|---|---|--:|---|
| `video` | 短影音、跳剪、字幕、stylelog、音量檢查 | 0 — 即將加入 | `/plugin install video@romanticamaj` |
| `music` | 音樂生成與製作 | 0 — 即將加入 | `/plugin install music@romanticamaj` |
| `voice` | 語音／TTS 與語音辨識 | 0 — 即將加入 | `/plugin install voice@romanticamaj` |
| `writing` | 寫作與說服：診斷文案、landing page、簡報與資料頁 | 1 — `expression-coach` | `/plugin install writing@romanticamaj` |
| `workflows` | 從頭到尾做出一個成品的流程（例如投影片流程），會叫用 video／music／voice／writing 的 skill | 1 — `github-repo-audit` | `/plugin install workflows@romanticamaj` |

## 兩層：能力與流程

| 層級 | Plugin | 放什麼 |
|---|---|---|
| **能力** | `video`、`music`、`voice`、`writing` | 一個 skill 把一件事做好：跳剪、字幕、音量檢查、母帶、TTS。 |
| **流程** | `workflows` | 一個 skill 從開始到完成一個作品（例如一份投影片、一支短影音從頭到尾）。它排出步驟，並叫用需要的能力 skill，所以可以跨影片、音樂、語音，不用歸在其中一塊。 |

## 安裝

**Claude Code**（marketplace，挑要的 plugin）：

```text
/plugin marketplace add romanticamaj/skills
/plugin install video@romanticamaj
```

**skills CLI**（Claude Code、Codex、Cursor、OpenCode 等都能用，裝到目前的專案）：

```bash
npx skills add romanticamaj/skills
```

skill 放在 `plugins/<plugin>/skills/`。這些路徑已列在 [`skills.sh.json`](skills.sh.json)，CLI 會讀它，所以不用加額外參數。舊版 CLI 如果找不到，再加上 `--full-depth`。

**OpenCode：** [`opencode.json`](opencode.json) 列出五個 `plugins/<plugin>/skills` 資料夾。這個 repo 是你的專案時會生效，或者把路徑複製到你自己的 `opencode.json`。

## 目錄

```text
romanticamaj/skills
├── .claude-plugin/
│   └── marketplace.json        marketplace「romanticamaj」→ plugin：video、music、voice、writing、workflows
├── plugins/
│   ├── video/
│   │   ├── .claude-plugin/plugin.json
│   │   └── skills/             （空的，即將加入）
│   ├── music/   … 同上
│   ├── voice/   … 同上
│   ├── writing/ … 同上（skills/expression-coach）
│   └── workflows/  … 同上
├── templates/
│   └── SKILL.md.template       新 skill 的範本（不會被載入）
├── skills.sh.json              skills CLI 的搜尋路徑
├── opencode.json               OpenCode 的 skill 路徑
├── CONTRIBUTING.md
└── LICENSE                     MIT
```

## 撰寫規則

- 一個 skill ＝ 一個資料夾 `plugins/<plugin>/skills/<skill-name>/`，裡面有 `SKILL.md`。
- `SKILL.md` 開頭是 YAML frontmatter：`name`（與資料夾同名，小寫加連字號）和 `description`（做什麼＋什麼時候用）。
- 旁邊可選：`scripts/`、`references/`、`assets/`。
- 不要放私人路徑、客戶名稱、金鑰或媒體檔。
- 流程 skill 放在 `plugins/workflows/skills/<skill-name>/`，並用 skill 名稱標明它會用到的能力 skill（見 [CONTRIBUTING.md](CONTRIBUTING.md)）。
- 詳見 [CONTRIBUTING.md](CONTRIBUTING.md) 與 [`templates/SKILL.md.template`](templates/SKILL.md.template)。

## 授權

[MIT](LICENSE)
