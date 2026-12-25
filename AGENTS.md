# Agent guide — AtlasGit website

This repository is the static marketing, download and documentation site for **AtlasGit**, a free, open-source, local-first visual Git desktop workbench. Tagline: **“Git history, mapped clearly.”**

Live site: https://atlesgit.rajatmalik.dev

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Generates `dist/` with `build.mjs` and runs static verification (`scripts/check.mjs`). No npm dependencies. |
| `npm test` | Rebuilds and runs the `node:test` regression suite in `tests/`. |
| `npm run check` | Verifies links, anchors, images/srcset, metadata, JSON-LD, sitemap, LLM/agent files, host files and the copy guard in `dist/`. |
| `npm run dev` | Builds, serves locally at `http://localhost:4173` and rebuilds on change. |
| `npm run preview` | Serves the built `dist/`. |
| `npm run media` | Optional; requires `playwright-core` + Chromium/Edge (same resolution as QA). Regenerates per-page Open Graph cards in `src/assets/img/og/` and `*-800.webp` responsive screenshot variants. Do not run it just to recolor CSS; it rewrites binaries. |
| `npm run qa` | Optional Playwright visual + interaction QA. Outputs to `.qa/` (git-ignored). |

Requires Node.js 20+.

## Layout

- `build.mjs` — page renderer, tokens, per-page head/JSON-LD, share bar, Markdown mirrors, `llms.txt`, `llms-full.txt`, `site.json`, feeds, sitemap with images, manifest, `robots.txt`, `security.txt`.
- `scripts/markdown.mjs` — dependency-free HTML → Markdown converter used for page mirrors.
- `scripts/guard.mjs` — shared copy guard listing rejected product names, legacy feature wording, retired origin-story boilerplate and unqualified privacy claims. Terms are assembled from fragments so they never appear literally in the repo.
- `scripts/release.mjs` — resolves the latest published GitHub release for `malikrajat/atlasgit` at build time (API → release pages → `.cache/latest-release.json`) and matches every platform asset defined in `release.json`.
- `scripts/check.mjs` — static verifier (run by build and tests). Scans every text file in `dist/` with the guard.
- `scripts/media.mjs` — optional OG card and responsive screenshot generator.
- `scripts/qa.mjs` — optional Playwright QA.
- `src/pages/*.html` — one file per page with JSON front matter (`title`, `description`, `nav`, `order`, `keywords`, `schema`, optional `ogType`).
- `src/partials/header.html`, `footer.html` — shared chrome (ambient canvas, announcement bar, header, mobile nav, footer).
- `src/assets/css/main.css`, `pages.css`; `src/assets/js/main.js`.
- `src/assets/img/screenshots/` — twelve WebP captures + `-800.webp` responsive variants. Current base names: `agents-worktrees`, `ai-preferences`, `ai-provider-catalog`, `ai-recompose-plan`, `ai-stash-form`, `commit-details`, `conflict-studio`, `lane-map`, `merge-progress`, `revise-wizard`, `terminal`, `working-tree`.
- `src/assets/img/og/` — per-page 1200×630 JPEG social cards.
- `src/static/` — copied verbatim: `_headers`, `_redirects`, `humans.txt`, favicons, `.nojekyll`.
- `site.config.json` — canonical URL, brand, contact, social URLs, OG defaults.
- `release.json` — platform filename patterns plus display metadata; resolved against the latest GitHub release at build time. Never hardcode release URLs, versions, sizes or checksums there.

## Content and quality invariants

- **Brand voice and palette:** original cartography-and-atlas voice (“Git history, mapped clearly.”, Lane map, Conflict Studio, Atlas AI, Agent Tideboard, Radar, Repo Groups, Action Center, Team Server). Palette: ink-green backgrounds `#07100e` / `#0b1513` / `#0e1b18`, panels `#0e1b18` / `#13241f`, jade accent `#35c2a1` with bright `#45f0d6`, warm amber `#f0a85a` / `#ffca6e`, light text `#edf7f3`. Do not reintroduce deep-sea blue/violet theming.
- **No named competitors:** Never mention competing Git clients, competitor-style slogans, or retired feature labels anywhere in pages, CSS/JS, docs, generated files, metadata, JSON-LD, feeds, `llms*` or tests. Compare only against generic approaches (AtlasGit vs a typical hosted Git GUI vs plain Git CLI). Legitimate interoperability names (Git, GitHub, GitLab, Bitbucket, Azure DevOps, Jira, Trello, OpenAI, Anthropic, Ollama, etc.) may remain where functionally needed.
- **Feature names:** Use **Lane map** (avoid overusing “commit graph”), **Conflict Studio**, **Atlas AI**, **Radar**, **Repo Groups**, **Agent Tideboard** (each isolated worktree task is an **agent run**; the action is **New Agent Run**), **Team Server**, **Action Center**. Never use the retired assistant-brand wording, the retired session-based agent feature label, or names built from them; the guard in `scripts/guard.mjs` lists the rejected terms.
- **Release-neutral copy:** Never put a version number or the word “version” in visible page text, titles, descriptions or metadata. `tests/build.test.mjs` enforces this. Release URLs, tags, sizes, dates and SHA-256 digests are generated from the latest GitHub release during the build (`scripts/release.mjs`); `release.json` must stay pattern/metadata only. `tests/build.test.mjs` rejects hardcoded release URLs, versions or checksums in `release.json`.
- **Truthful privacy claims:** local-first by default (repositories, commits, diffs, keys, settings and logs stay on your machine), works offline for core Git workflows, zero AtlasGit telemetry, no account and no AtlasGit cloud/proxy. Network access is used for features the user configures, plus update checks against GitHub Releases (enabled by default, configurable in Preferences ▸ General) and optional background fetch (off by default). Never make unqualified absolute claims about locality or privacy (for example, that no data ever leaves the device, that the app is entirely private, or that it is fully local), never use colloquial wording about silent reporting, and never imply that network features run only on demand; the guard in `scripts/guard.mjs` rejects these patterns.
- **Platform honesty:** Windows 10/11 x64 is the locally packaged installer with the Windows DPAPI credential vault. Linux x64 packages (AppImage, DEB, RPM) are fresh CI builds with a local development credential fallback. macOS is **not** currently available (single developer, no Apple hardware or notarization) and must never be advertised as a downloadable or built package. `release.json` defines no macOS asset pattern; `scripts/check.mjs` rejects macOS package claims.
- **Licenses and notices:** `src/assets/fonts/OFL-Inter.txt` and `OFL-SpaceGrotesk.txt` must ship with the self-hosted fonts; third-party notices are linked from `/terms#third-party` and `THIRD_PARTY_NOTICES.md` stays current. The app's dependency notices live in the app repository's `THIRD_PARTY_NOTICES.md`.
- **Minimal third-party code; truthful website disclosures:** Every page loads Google Tag Manager (`GTM-TBN8CTP6`, configured via `googleTagManagerId` in `site.config.json`) for site measurement. The contact page additionally loads the Web3Forms client script and hCaptcha widget for spam protection. Keep the CSP allowances in `_headers`/`vercel.json`, `THIRD_PARTY_NOTICES.md`, and the privacy/cookies/terms disclosures in sync. No other third-party scripts, remote fonts or iframes. The site's own code stores only two `localStorage` preferences (motion and announcement dismissal); Google tags and hCaptcha may set their own cookies/storage.
- **FAQ schema must match visible FAQ content:** `scripts/check.mjs` verifies every `FAQPage` question is visible on the page. If you edit FAQ copy, update the schema too. Current counts: Home 7, FAQ 19, Compare 6, Download 4.
- **Every page needs:** one `<h1>`, unique title/description/canonical, `og:*` and Twitter tags, JSON-LD where relevant, a Markdown mirror, and links in header/footer as appropriate.
- **New pages:** add `src/pages/<slug>.html` with front matter and `<!-- @head -->`, `<!-- @include header -->`, `<!-- @include footer -->`; add the slug to `scripts/qa.mjs` lists; generate an OG card with `npm run media`; run `npm test`.
- **LLM/agent files:** `llms.txt` (curated), `llms-full.txt` (full Markdown corpus), `/<slug>.md` mirrors, `site.json` (structured facts), `feed.json` / `feed.xml`, `/.well-known/security.txt`. Keep these generated from source rather than hand-editing `dist/`.
- **Media:** screenshots are displayed via `srcset` (`-800.webp` + full-size); all `<img>` need `alt`, `width`, `height`. OG cards are 1200×630 JPEG with 1200/630 meta. Screenshot binaries are recaptured from the app; reference base names must stay one of the twelve current slugs.
- **Optional front-matter fields:** `ogType: "article"` adds article timestamps; `ogImage` overrides the default per-page card; `noindex: true` excludes a page from sitemap/robots (404 uses it).
- **Deployment:** static `dist/`; `CNAME` is generated from `site.config.json`. GitHub Pages workflow in `.github/workflows/pages.yml` runs on pushes, every 15 minutes (to pick up new GitHub releases automatically) and on manual/repository dispatch. Netlify/Cloudflare use `src/static/_headers` + `_redirects`; Vercel uses `vercel.json` (`cleanUrls: true`).
- **Clean URLs:** page URLs are extensionless (`/features`, `/guide`, `/compare`); never link to or canonicalize `/<slug>.html`, and never add `200` rewrite rules to `_redirects` — Cloudflare Pages 308-redirects `.html` requests to the clean path, so such rewrites cause infinite redirect loops.

Before finishing any change run `npm test` (which also builds and runs `scripts/check.mjs`).
