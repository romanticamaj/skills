---
name: github-repo-audit
description: Use when a GitHub repo is about to be published, made public, released or promoted, or when asked to audit or polish an existing one — "audit this repo", "is this repo ready to launch", "上架 repo", "幫我檢查 repo", "repo 可以公開了嗎", "準備發 release". Covers name, description, topics, README and demo, release/tag/version consistency, CI, Pages, secrets and private material (including git history), licensing, and public vs private.
---

# GitHub repo audit

Checks a GitHub repo against a launch standard and reports what blocks it, what weakens it, and the exact fix for each. Two modes, same checklist:

- **Audit** (default): read-only. Nothing in the owner's clone, config or on GitHub changes.
- **Launch**: the same checklist as a to-do list. Fix local files directly; every action on GitHub waits for the owner's yes (see *Approval gates*).

## Steps

1. **Audit what is pushed.** If the clone has uncommitted or unpushed work, or you will run builds, make a fresh clone in a temp dir and work there: `git clone https://github.com/<owner>/<repo> <tmp>/clone`.
2. **Run the mechanical checks.** The script sits next to this file, in `scripts/`. Needs `git`, `gh` logged in with an account that can read the repo, Node 18+:
   ```bash
   node <this-skill-dir>/scripts/audit.mjs <path-to-clone>      # table; --json for machine output
   ```
   It checks identity (name, description, topics, homepage, social preview), license, hygiene (clean tree, unpushed commits, files over 10/50 MB), secrets and private material in tracked files **and in all of history** (keys, tokens, `.env`, home paths, raw agent/CLI logs), README (demo near the top, install/usage/license, broken relative links, translations, size claims vs release assets), versions per package (every manifest agrees, latest tag matches and is pushed, release title and notes), CI on the latest commit, Pages built from the latest commit and answering 200, community profile, unused Wiki/Projects tabs. Exit code 1 means at least one FAIL.
3. **Do the judgment checks** below. The script cannot make these calls, and they are where the serious findings usually are.
4. **Verify claims by running them, in isolation.** Never touch the owner's real config:
   - Claude Code plugin: `CLAUDE_CONFIG_DIR=<tmp> claude plugin install <plugin> --marketplace <owner>/<repo>` (the CLI stands in for the `/plugin` slash command, which can't run non-interactively).
   - Codex plugin: `CODEX_HOME=<tmp> codex plugin marketplace add <owner>/<repo>` then `CODEX_HOME=<tmp> codex plugin add <plugin>@<marketplace>`.
   - skills CLI: `npx skills add <owner>/<repo> -l` from a temp dir (`-l` lists only).
   - Tests and builds: in the fresh clone only (a build may rewrite tracked files).
   - Inline README video: `gh api repos/<owner>/<repo>/readme -H "Accept: application/vnd.github.html" | grep -c "<video"`. A direct curl of a `user-attachments` URL returns 404 even when the video plays.
   - Every number in the README (sizes, benchmarks, counts): find the file or tracked measurement behind it (release asset, `perf/*.json`, test output) and compare.
   - Codex under a temp `CODEX_HOME` may print "Refusing to create helper binaries under temporary dir"; that is harmless.

   Anything you could not run goes under **Unverified**, never under passing.
5. **Write the report** in the shape under *Report*.
6. **Launch mode only:** fix local files and commit; ask the owner for each GitHub action one at a time; re-run the script at the end and show the before/after counts.

## Judgment checks

| Area | Pass when |
|---|---|
| **Content exists** | The repo delivers what its README, description, topics and manifest tags promise today. A public repo with empty plugin/skill folders is P0 unless the GitHub description itself (what search and link previews show) says it is early; a README banner alone does not clear it. Topics and manifest `tags` promising missing content are P1. |
| **Name** | Lowercase kebab-case, says what it is, uses searchable words (`github-repo-audit` beats `repo-kit`). No internal codename. |
| **Description** (≤350 chars) | One sentence with *what it is*, *for whom / which tools*, and *proof* (a showcase, a number). Matches the README's first line. |
| **Topics** | 5–20, the words people search: tool names (`claude-code`, `codex`), category, tech. |
| **README, first screen** | Title, one-line value, badges, a demo that shows the result. Best is an inline-playing video: drag the mp4 into the README in GitHub's web editor to get a `github.com/user-attachments/assets/...` URL (≤10 MB on free plans); a repo-stored mp4 does not play inline. Then Install → Use → how it works → license/credits. Translations linked both ways and kept in sync. |
| **README claims** | Every number, size, benchmark, command, requirement and link is still true. Stale claims are P1. |
| **Release** | Each package's version is the same in every manifest that declares it; the tag `vX.Y.Z` matches the main package. Title `vX.Y.Z — <what changed, in user words>`. Notes say what users get and how to update. The artifact users download is attached. In a multi-plugin repo, plugins may version independently. |
| **Licensing** | LICENSE for code; NOTICE/credits for vendored code, fonts and **media** (generated music and art, sound clips with their licenses, demo video). A character who appears to be a real person (named after the owner's circle, drawn from a photo, described as real): P1 until the owner confirms consent or says it is fictional. |
| **Private material** | No raw agent/CLI logs, home paths, usernames, session ids, internal project paths, client or company names the owner did not mean to publish, personal emails. Credentials, logs and home paths are P0 in a public repo; internal paths and names the owner may have meant to publish are P1, owner decides. Also `git grep -i <owner-username>` and the owner's email. Old builds or files still served from Pages that nothing links to count too. |
| **Public vs private** | Public only when history is free of secrets, private material is out, and content exists. If a secret was ever committed: rotate it first; a history rewrite + force-push needs the owner's explicit yes. Private material in history that is not a credential: the owner decides between accepting it and a rewrite. |
| **Showcase** | Homepage points at the live demo or docs; social preview image (1280×640) set, since that is what every shared link shows. |

## Report

Write exactly these parts, in order:

1. **Verdict**, one line, one of:
   - *Not ready*: at least one P0.
   - *Ready to share, not to promote*: no P0, open P1s.
   - *Ready*: no P0, every P1 fixed or explicitly accepted by the owner.

   Add the single biggest reason.
2. **P0 — must fix before going public (now, if already public)**: secrets, private material, raw logs, broken install, missing license, no content.
3. **P1 — fix before promoting**: stale claims, missing demo, version/tag drift, CI red, Pages stale, licensing gaps, topics/tags promising missing content.
4. **P2 — polish**: social preview, community files, unused tabs, repo size.

One problem per item, even when several script lines point at it (e.g. one log file failing both the home-path and raw-log checks). Each item is one line: **what is wrong — evidence (file:line, command output) — the fix** (a command or the exact edit), and mark fixes that need the owner's approval. Close with **Unverified**: what you could not check and why. Skip the list of passes unless asked; the script output has it.

## Approval gates

These change things other people see. In launch mode, do each only after the owner says yes to that specific action:

- `gh repo edit` (description, topics, homepage, visibility, wiki/projects), Settings changes, social preview upload
- `git push`, `git tag` + push, `gh release create/edit`
- deleting files that are already public, history rewrites, force-push

Local edits and unpushed commits need no approval.

## Common mistakes

- Reporting "secrets clean" after checking only current files. Deleted files are still in history; the script scans both.
- Excluding built bundles (`docs/`, `dist/`) from scans. They can carry keys and paths too.
- Calling install commands correct because they look right. Run them in isolation, or mark them unverified.
- Running a build in the owner's clone during an audit. Builds rewrite tracked files; use the fresh clone.
- Committing a demo mp4 and expecting the README to play it. Only GitHub-uploaded attachments play inline.
- Bumping one manifest and tagging. Every manifest of that package, then the tag, then the release.
- Reporting a base64 blob (inlined fonts/audio) as a key. The script ignores matches that start inside a base64 run; read any hit before reporting it.
