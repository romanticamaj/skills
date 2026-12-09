# romanticamaj/skills

[繁體中文](README.zh-TW.md)

Agent skills by **Gary Hsieh** ([@romanticamaj](https://github.com/romanticamaj)) for video editing, music, voice / TTS and end-to-end workflows — packaged as a **Claude Code plugin marketplace** with one plugin per domain, so you can install only the part you need.

> 🚧 **Status: first skill added.** `social-media-consult` is in `workflows`; the other plugins are still skeleton only, with skills being added one at a time.

Part of the [awesome-hub-gh](https://github.com/romanticamaj/awesome-hub-gh) family — Gary's task-indexed lists of open-source AI tools.

## Plugins

| Plugin | What it covers | Skills | Install |
|---|---|--:|---|
| `video` | Short-form reels, jump cuts, captions, stylelog, loudness checks | 0 — coming soon | `/plugin install video@romanticamaj` |
| `music` | Music generation and production | 0 — coming soon | `/plugin install music@romanticamaj` |
| `voice` | Voice / TTS and speech | 0 — coming soon | `/plugin install voice@romanticamaj` |
| `workflows` | End-to-end flows that produce a finished piece of work (e.g. a slide-deck workflow), using video / music / voice skills | 1 — `social-media-consult` | `/plugin install workflows@romanticamaj` |

## Two layers: capabilities and workflows

| Layer | Plugins | What goes in |
|---|---|---|
| **Capability** | `video`, `music`, `voice` | One skill does one job well: jump cuts, captions, loudness checks, mastering, TTS. |
| **Workflow** | `workflows` | One skill takes a piece of work from start to finished deliverable (e.g. a slide deck, a short-form video end to end). It lays out the steps and calls the capability skills it needs, so it can span video, music and voice without belonging to any one of them. |

## Install

**Claude Code** (marketplace, pick the plugins you want):

```text
/plugin marketplace add romanticamaj/skills
/plugin install video@romanticamaj
```

**skills CLI** (works with Claude Code, Codex, Cursor, OpenCode and other agents; installs skills into the current project):

```bash
npx skills add romanticamaj/skills
```

The skills live under `plugins/<plugin>/skills/`. They are listed as extra discovery paths in [`skills.sh.json`](skills.sh.json), which the CLI reads — so no extra flag is needed. If an older CLI version finds nothing, add `--full-depth`.

**OpenCode:** [`opencode.json`](opencode.json) lists the four `plugins/<plugin>/skills` folders. It takes effect when this repo is your project (or you copy the paths into your own `opencode.json`).

## Layout

```text
romanticamaj/skills
├── .claude-plugin/
│   └── marketplace.json        marketplace "romanticamaj" → plugins video, music, voice, workflows
├── plugins/
│   ├── video/
│   │   ├── .claude-plugin/plugin.json
│   │   └── skills/             (empty — coming soon)
│   ├── music/   … same
│   ├── voice/   … same
│   └── workflows/  … same, skills: social-media-consult
├── templates/
│   └── SKILL.md.template       template for new skills (never loaded)
├── skills.sh.json              skills CLI discovery paths
├── opencode.json               OpenCode skill paths
├── CONTRIBUTING.md
└── LICENSE                     MIT
```

## Conventions

- One skill = one folder `plugins/<plugin>/skills/<skill-name>/` with a `SKILL.md`.
- `SKILL.md` starts with YAML frontmatter: `name` (same as the folder, lowercase kebab-case) and `description` (what it does + when to use it).
- Optional beside it: `scripts/`, `references/`, `assets/`.
- No private paths, client names, keys or media files.
- A workflow skill lives in `plugins/workflows/skills/<skill-name>/` and names the capability skills it uses by skill name (see [CONTRIBUTING.md](CONTRIBUTING.md)).
- See [CONTRIBUTING.md](CONTRIBUTING.md) and [`templates/SKILL.md.template`](templates/SKILL.md.template).

## License

[MIT](LICENSE)
