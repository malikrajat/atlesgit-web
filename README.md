# AtlasGit website

[![Sponsor AtlasGit on GitHub Sponsors](https://img.shields.io/badge/Sponsor%20AtlasGit-%E2%9D%A4-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/malikrajat)

Official marketing, download, documentation and press site for **AtlasGit** — the free, open-source, local-first visual Git desktop workbench — live at **[atlesgit.rajatmalik.dev](https://atlesgit.rajatmalik.dev)**.

Tagline: **Git history, mapped clearly.**

The site is a fully static, dependency-free build written with semantic HTML, modern CSS and a small amount of vanilla JavaScript. A live WebGL hero scene in jade and amber flows on ink-green, while a quieter pointer-reactive current runs behind every page. Everything stays fast, crawlable, LLM-readable and local-first.

## Highlights

- **Cartography voice and new palette** — the home page leads with **“Every branch, mapped clearly.”**, a privacy-shield hero illustration around the interactive AtlasGit vault core, and local-first / offline / zero-AtlasGit-telemetry messaging. The palette is ink-green (`#07100e`, `#0b1513`, `#0e1b18`), panels (`#0e1b18`, `#13241f`), jade accent (`#35c2a1`, bright `#45f0d6`), warm amber (`#f0a85a`, `#ffca6e`) and light text (`#edf7f3`).
- **Local-first section** — directly after the hero, a dedicated `#privacy` section pairs a plain-language “Inside your machine / Destinations you choose” trust-boundary diagram with six pillars (local-first storage, offline-ready core, zero AtlasGit telemetry, encrypted secrets, user-controlled network, auditable MIT source) and an on-device architecture view. It discloses that update checks contact GitHub Releases (on by default, configurable) and optional background fetch (off by default).
- **Site-wide promises** — every page carries a Local-first announcement bar, `Local-first · MIT` brand meta, a footer trust strip (Local-first, 0 AtlasGit telemetry, works offline, repo data stays local, open source) and matching metadata/manifest copy. Windows 10/11 is packaged locally, Linux x64 packages are CI builds and macOS is stated plainly as not currently available.
- **Site-wide ambient current** — a fixed WebGL backdrop of drifting jade veils, bathymetric contour lines, suspended motes and warm amber undertones. Moving the pointer bends the current around it and leaves a fading wake; pressing or tapping sends a ring of light outward. It sits behind all content with `pointer-events: none`, follows the shared motion toggle, and falls back to an animated CSS gradient when WebGL is unavailable.
- **Hero water scene** — WebGL caustics, slow light shafts, a pointer-following glow and interactive ripples centered on the circular AtlasGit vault core inside its privacy shield. Includes a CSS fallback, GPU-friendly DPR cap, off-screen pausing, a persistent **Pause motion** toggle and `prefers-reduced-motion` support.
- **Interactive Conflict Studio lab** (`#tide-lab`) — a faithful browser simulation of the three-way studio: Current / Base / Incoming panes, Current / Incoming / Both / Base quick accepts, a plain-language suggestion, editable Output preview, Save & Continue and completion state.
- **Atlas AI preview** — Lifecycle, Ask AI and Do it tabs with a runnable plan preview.
- **Real app gallery** — 12 screenshots captured from packaged AtlasGit builds, filterable by workflow and viewable in an accessible lightbox with keyboard navigation. Base names: `agents-worktrees`, `ai-preferences`, `ai-provider-catalog`, `ai-recompose-plan`, `ai-stash-form`, `commit-details`, `conflict-studio`, `lane-map`, `merge-progress`, `revise-wizard`, `terminal`, `working-tree`. Gallery images use responsive `srcset` (`-800.webp` + full-size WebP).
- **Complete site** — 16 pages: Home, Features, Screenshots, Download, Guide, Compare, Changelog, FAQ, About, Contact, Press kit, Privacy policy, Cookies, Terms, Accessibility and 404. The Privacy page opens with a four-card promise summary before the full policy. Compare contrasts AtlasGit with a typical hosted Git GUI and plain Git CLI using generic descriptions only. Download includes install steps, checksum verification, platform honesty and a download FAQ.
- **LLM, AI-search and agent friendly** —
  - `/llms.txt` (curated summary following the llmstxt.org structure) and `/llms-full.txt` (complete Markdown corpus of every page).
  - A clean Markdown mirror for every indexable page (`/index.md`, `/features.md`, `/download.md`, `/faq.md`, `/press.md`, …) linked from `<link rel="alternate" type="text/markdown">`.
  - `/site.json` with structured product facts, features, pages, downloads and resource links; `/latest.json` for release metadata; `/feed.json` + `/feed.xml`; `/.well-known/security.txt`.
  - `robots.txt` explicitly welcomes search and AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Applebot, CCBot, Google-Extended) and points to the sitemap and `llms.txt`.
  - `AGENTS.md` documents build commands and content invariants for coding agents.
- **SEO and social ready** — trimmed per-page titles/descriptions, self-referential `hreflang` + `x-default`, `<link rel="author">`, per-page 1200×630 Open Graph cards with `og:image:type/width/height/alt`, article timestamps for Guide and Changelog, Twitter cards, JSON-LD structured data (WebSite, Organization, SoftwareApplication, FAQPage, HowTo, TechArticle, ImageGallery with 12 ImageObjects, AboutPage, ContactPage, Person, SoftwareSourceCode, BreadcrumbList on every inner page), `og:updated_time`, image-enhanced sitemap, RSS and JSON feeds, web manifest with PWA screenshots and shortcuts, `robots.txt` and `latest.json`.
- **Share and press reach** — privacy-friendly, script-free share bars (X, LinkedIn, Reddit, Hacker News, email, copy link) on Home, Features, Screenshots, Download, Guide, Compare and Press, plus a full press kit with copy-ready boilerplate, downloadable brand assets, real screenshots, fact sheet, developer bio and media contact.
- **Performance and media** — self-hosted variable fonts with `font-display: swap` and preload, WebP screenshots with 800w responsive variants, explicit `width`/`height`, lazy loading below the fold, eager + `fetchpriority="high"` first gallery image, and immutable long-lived caching for `/assets/*`.
- **Local-first and transparent about third parties** — the desktop app ships no analytics SDK and the site sets no first-party cookies; fonts and images are self-hosted. Every page loads Google Tag Manager (`GTM-TBN8CTP6`) for site measurement (with CSP allowances and disclosures in the privacy and cookies pages). Only two `localStorage` preferences exist (motion choice and announcement dismissal), and the contact page loads Web3Forms + hCaptcha for spam protection. The Privacy page, FAQ and home page explain local-first data, offline-ready core workflows, zero AtlasGit telemetry, encrypted keys, the absence of any AtlasGit cloud or proxy, and the configurable update check.
- **Deploy anywhere** — static output in `dist/` with CNAME, `_headers`, `_redirects`, `vercel.json`, `netlify.toml` and a GitHub Pages workflow.

## Quick start

Requires **Node.js 20+**. There are no npm dependencies to install for building.

```bash
npm run build      # build dist/ and run static verification
npm run dev        # build, preview at http://localhost:4173 and rebuild on change
npm run preview    # preview the built site
npm run check      # verify links, anchors, images/srcset, metadata, JSON-LD, LLM files, sitemap and copy guard
npm test           # build + node:test regression suite
npm run media      # OPTIONAL: regenerate per-page OG cards + 800w screenshot variants (needs playwright-core + Edge/Chrome)
npm run qa         # OPTIONAL: full Playwright visual + interaction QA (needs playwright-core + Edge/Chrome)
```

`npm run build` copies `src/assets` and `src/static` into `dist/`, compiles all pages from `src/pages/` with shared `src/partials/`, and writes `sitemap.xml`, `feed.xml`, `feed.json`, `robots.txt`, `site.webmanifest`, `latest.json`, `site.json`, `llms.txt`, `llms-full.txt`, `.well-known/security.txt`, per-page Markdown mirrors and `CNAME`.

## Project structure

```text
build.mjs                  # zero-dependency static site generator + LLM/agent/SEO files
site.config.json           # site URL, name, tagline, social links, contact email, theme, OG image
release.json               # platform asset match patterns + display metadata, resolved against the latest GitHub release
AGENTS.md                  # guide for coding agents working on this repo
THIRD_PARTY_NOTICES.md     # fonts, services and third-party notices
src/
  assets/
    css/main.css           # design system + home page
    css/pages.css          # inner page layouts + share bars + press kit
    js/main.js             # hero + ambient shaders, pointer wakes, tabs, conflict lab, gallery, copy/share buttons, menus
    fonts/                 # self-hosted Inter + Space Grotesk (SIL OFL)
    img/brand/             # app icon, AtlasGit mark SVG, default OG image, developer photo
    img/og/                # per-page 1200×630 JPEG social cards (generated by npm run media)
    img/screenshots/       # real AtlasGit app screenshots in WebP + -800.webp responsive variants
  partials/header.html     # announcement bar, sticky header, download menu, mobile nav
  partials/footer.html     # footer, wave divider, motion toggle, press + LLM/RSS links
  pages/*.html             # one file per page with JSON front matter (title, description, schema…)
  static/                  # copied verbatim: _headers, _redirects, favicons, humans.txt, .nojekyll
scripts/
  serve.mjs                # tiny static preview server
  dev.mjs                  # build + serve + watch
  guard.mjs                # shared copy guard (banned names, legacy wording, absolute privacy claims)
  check.mjs                # static site verification (links, anchors, images, JSON-LD, sitemap, LLM files, copy guard)
  markdown.mjs             # dependency-free HTML → Markdown converter for page mirrors
  release.mjs              # resolves the latest GitHub release and matches every platform asset
  media.mjs                # optional generator for OG cards + 800w screenshot variants
  qa.mjs                   # Playwright QA: desktop/mobile pages + interactions
tests/build.test.mjs       # node:test regression suite
```

## LLM, agent and crawler resources

Generated on every build from the same source of truth as the human pages:

| Resource | Purpose |
| --- | --- |
| `/llms.txt` | Curated product summary, key facts, page directory, downloads, source/license and citation guidance. |
| `/llms-full.txt` | Full Markdown content of every indexable page for retrieval/ingestion. |
| `/<slug>.md` | Clean Markdown mirror of each page (canonical URL in an HTML comment + description quote). Linked via `<link rel="alternate" type="text/markdown">` and served as `text/markdown; charset=utf-8`. |
| `/site.json` | Structured facts: name, tagline, privacy model, Atlas AI facts, feature list, platforms, downloads with checksums, pages, resource links. |
| `/latest.json` | Current release date, notes, release URL and download URLs keyed by asset id. |
| `/feed.json` / `/feed.xml` | JSON Feed 1.1 and RSS 2.0 release notes. |
| `/.well-known/security.txt` | RFC 9116 security contact, expiry, canonical URL and policy link. |
| `robots.txt` | Allows all crawlers, explicitly welcomes major AI/answer-engine bots, links sitemap and `llms.txt`. |
| `sitemap.xml` | All 15 indexable pages with `lastmod` and Google image-sitemap entries for content images. |

All new text endpoints get explicit `Content-Type` and cache headers in `src/static/_headers` and `vercel.json`.

## How the hero and ambient effects work

`src/assets/js/main.js` renders two WebGL fragment shaders:

1. **Hero scene** — a tileable trigonometric caustic network is domain-warped by layered value noise and drifted over time on an ink-green backdrop with jade currents and an amber well. The orb is measured from the DOM and passed to the shader so effects and CSS rings stay aligned. Up to 8 active ripples form a wave packet expanding from the orb edge; clicking the orb (or empty hero water) spawns a ripple plus three DOM wave rings. `IntersectionObserver`, `visibilitychange` and ResizeObserver pause rendering off-screen or when the tab is hidden; WebGL failure swaps in a CSS gradient fallback.
2. **Ambient current** — one shared `.site-ambient` stage in `src/partials/header.html` paints a fixed, full-viewport canvas behind every page (`position: fixed; z-index: 0; pointer-events: none`, with `main` at `z-index: 1`). The shader layers domain-warped noise into jade and teal silk veils, fine contour lines, amber warmth and twinkling motes. Pointer movement leaves a fading wake of up to 16 points; primary press or tap adds up to 6 ripple rings. Rendering is capped to a pixel budget, stops when the tab is hidden, and respects the motion toggle and `prefers-reduced-motion`. If WebGL is unavailable, `.site-ambient.no-webgl` swaps in an animated CSS gradient fallback.

## Updating content

### Release and downloads

Release links are discovered automatically — never hardcode release URLs, versions, sizes or checksums. `release.json` only defines the GitHub repository, editorial notes and one filename pattern plus display metadata per platform. Every build runs `scripts/release.mjs`, which:

1. Queries the latest published GitHub release for `malikrajat/atlasgit` via the GitHub API (uses `GITHUB_TOKEN` when available) with the public GitHub release pages as a fallback and `.cache/latest-release.json` as a last-known offline fallback.
2. Matches each configured platform by its filename pattern in `release.json`.
3. Derives the live download URL, size, byte count, SHA-256 digest, publish date and release page URL for every matched asset.

Those values flow automatically into the header download menu, download page cards and checksum blocks, structured data, `latest.json`, `site.json`, `llms.txt`, `feed.xml`, `feed.json`, sitemap and page metadata. To support a new file format, add a pattern entry to `release.json`; existing platforms need no edits for future releases. If a configured platform asset is missing from the latest release, the build fails and the previous deployment stays live.

The site intentionally shows no release numbers or build labels in visible copy or page metadata. Keep visible copy and page front matter release-neutral. The current platform set is the Windows x64 NSIS installer plus Linux x64 AppImage, DEB and RPM packages. macOS is not offered and must not be added back until the project actually ships and signs a macOS build. The GitHub Pages workflow rebuilds every 15 minutes and can also be dispatched manually or via a `release-published` repository dispatch event; configure a scheduled build/deploy hook on other hosts if they do not rebuild automatically.

### Pages, navigation and metadata

Each `src/pages/*.html` starts with a JSON front-matter comment:

```html
<!--
{
  "title": "Page title — AtlasGit",
  "description": "Meta description",
  "nav": "features",
  "order": 2,
  "changefreq": "monthly",
  "priority": 0.9,
  "ogType": "article",
  "keywords": "…",
  "schema": [ { "@context": "https://schema.org", "@type": "WebPage", … } ]
}
-->
```

The generator derives canonical URLs, `hreflang`, Markdown alternates, the default per-page OG image `/assets/img/og/<slug>.jpg`, `og:updated_time`, article timestamps when `ogType` is `article`, and enriches CreativeWork schemas with `dateModified`/`inLanguage`. It replaces `{{TOKENS}}` (e.g. `{{DOWNLOAD_URL}}`, `{{DOWNLOAD_SHA256}}`, `{{RELEASE_DATE}}`, `{{CONTENT_UPDATED}}`, `{{GITHUB_URL}}`, `{{SITE_URL}}`), expands `<!-- @head -->`, `<!-- @include header -->`, `<!-- @include footer -->`, `<!-- @release-menu -->`, `<!-- @release-cards -->` and `<!-- @share-bar -->`. Active navigation attributes (`{{ATTR_FEATURES}}`, etc.) are applied automatically per page. Unresolved tokens fail the build.

### Media and social cards

- **Per-page OG cards:** `src/assets/img/og/<slug>.jpg` (1200×630). Regenerate with `npm run media` after changing titles, descriptions or the shared card design. `npm run media` uses the optional Playwright/Edge setup (see QA below) and embeds the self-hosted fonts and mark. The generator uses the ink-green, jade and amber card palette.
- **Responsive screenshots:** `src/assets/img/screenshots/<name>.webp` (full size) plus `<name>-800.webp` generated by `npm run media`. Pages reference both via `srcset`/`sizes`. First gallery image loads eagerly with `fetchpriority="high"`; the rest are lazy. The lightbox uses full-size files. Binary screenshots are recaptured separately from the desktop app build; the website only references the twelve current base names.
- **Brand icon and mark:** `src/assets/img/brand/atlasgit-icon.png`, `atlasgit-mark.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og-image.jpg` (default 1200×630 social card).
- **Favicons** live in `src/static/`. The manifest includes wide PWA screenshots and Download / Guide / Press shortcuts.
- **Press kit** (`/press.html`) links downloadable brand assets, boilerplate and key facts; keep it in sync when facts change.

### Structured data and FAQs

- `FAQPage` schemas live in front matter for Home (7), FAQ (19), Compare (6) and Download (4). `scripts/check.mjs` verifies every schema question appears in the visible page text and has answer text, so if you edit visible FAQs, update the matching schema.
- Home defines the core entity graph (`WebSite`, `Organization` with `#organization`, `SoftwareApplication` with `#software`, `FAQPage`). Other pages enrich their own `WebPage`/`AboutPage`/`TechArticle`/`ImageGallery`/`HowTo`/`Person`/`SoftwareSourceCode` blocks with `dateModified`, `inLanguage`, breadcrumbs and resource links.
- `screenshots.html` carries an `ImageGallery` with 12 `ImageObject` entries (name, caption, dimensions, encoding format, credit, creator). `sitemap.xml` mirrors page content images.
- `about.html` includes the developer `Person` and `SoftwareSourceCode`; `download.html` includes `HowTo` install steps and FAQ.

### Site configuration

`site.config.json` holds the canonical origin (`https://atlesgit.rajatmalik.dev`), Open Graph image, contact email, social URLs, theme color (`#07100e`), tagline, descriptions and developer details. Changing `siteUrl` automatically updates canonicals, Open Graph URLs, `CNAME`, sitemap, robots, RSS, JSON feed, `llms.txt`, `site.json`, JSON-LD and `security.txt`.

## Design system

- **Palette:** ink-green backgrounds (`#07100e`, `#0b1513`, `#0e1b18`), panels (`#0e1b18`, `#13241f`), jade accent (`#35c2a1`, bright `#45f0d6`), warm amber (`#f0a85a`, bright `#ffca6e`), light text (`#edf7f3`), soft text (`#c2d9d1`), muted (`#8aada3`).
- **Typography:** *Space Grotesk* for display headings, *Inter* for body, system monospace stack for code and labels (Cascadia Code / JetBrains Mono / Consolas).
- **Motion:** the site-wide pointer-reactive ambient current, scroll reveals, gradient text flow, marquee ticker, orbiting rings, floating chips, orb pulse, wave rings and subtle card hover glow. All are paused by the motion toggle, which is respected in CSS and JS.
- **Accessibility:** skip link, semantic landmarks, single H1 per page, visible focus outlines, ARIA tab pattern with arrow-key support, labelled icon buttons, live regions for the conflict lab and contact form, `prefers-reduced-motion`, keyboard-accessible lightbox (`dialog`, arrow keys, Escape), text alternatives for decorative visuals.
- **Share bars and press kit:** plain link pills with no scripts or trackers; copy-link uses the same local clipboard handler as checksum copy buttons and preserves button markup when it restores the label.

## Deployment

The build output in `dist/` is static and needs no server runtime.

### GitHub Pages (included workflow)

`.github/workflows/pages.yml` builds and deploys on pushes to `main`, on a 15-minute schedule (so new GitHub releases update all download links automatically), and on manual or `release-published` repository dispatch. In the repository settings set **Pages → Build and deployment → GitHub Actions**, add the custom domain `atlesgit.rajatmalik.dev`, and point DNS at GitHub Pages (`CNAME` is generated in `dist/`). Add a DNS `CNAME` record for `atlesgit` to `malikrajat.github.io`.

### Netlify / Cloudflare Pages / Vercel

The repository includes `netlify.toml`, `vercel.json`, `src/static/_headers` and `src/static/_redirects`. Build command: `npm run build`; publish directory: `dist`.

`_headers` and `vercel.json` ship security headers (CSP, HSTS, frame denial, nosniff, permissions policy), long-lived immutable caching for `/assets/*`, explicit content types + caching for LLM/Markdown/feed/JSON/security files, and clean extensionless page URLs (`/features`, `/press`, …). Canonicals, internal links, the sitemap, feeds and LLM files all use these clean URLs; Cloudflare Pages, Netlify, GitHub Pages and Vercel (`cleanUrls: true`) resolve them to `dist/<slug>.html`.

`src/static/_redirects` intentionally contains no rules: on Cloudflare Pages, a `200` rewrite such as `/features /features.html 200` loops forever because Cloudflare 308-redirects `.html` asset requests back to the clean path (`ERR_TOO_MANY_REDIRECTS`). `npm run check` rejects `200` rewrites and `.html` redirect targets to prevent this regression.

> **Note on the hostname:** the brand is spelled **AtlasGit** everywhere, while the requested production domain is `atlesgit.rajatmalik.dev` (as supplied). Canonicals, CNAME and site config all consistently use the requested domain. If a different domain is intended, update `siteUrl` in `site.config.json` and rebuild.

## QA and verification

- `npm run check` — verifies every internal link, anchor, image, `srcset`, `alt`, `width`/`height`, canonical, `hreflang`, Markdown alternate, title/description/OG/Twitter metadata, OG image existence, JSON-LD validity + visible FAQ alignment, sitemap coverage + image entries, robots AI directives, `llms.txt`/`llms-full.txt`, `site.json`, feeds, `security.txt`, PWA screenshots, press kit hooks, required host files, the copy guard, screenshot slug set and macOS platform honesty.
- `npm test` — rebuilds and runs 17 regression tests covering page inventory, metadata, release assets (4, no macOS), release-neutral copy, navigation, self-hosting/privacy invariants, static checks, ambient canvas + palette, local-first promises + network disclosure + platform honesty, interactive hooks, LLM/agent files + Markdown mirrors + per-page OG cards, machine-readable resources/structured data, share/press/responsive media, zero competitor/legacy wording across dist and sources, and font licenses/notices.
- `npm run qa` — launches local pages in headless Edge/Chrome at 1440×950 and 390×844, scrolls through every page, checks console errors, broken images, overflow, reveal coverage, that the ambient current is running on every desktop and mobile page, and tests hero and ambient rendering, orb ripples, motion pause/resume, announcement dismissal, download menu, showcase tabs, Atlas AI tabs + Do it preview, conflict lab flow + reset, copy checksum button, FAQ accordion, mobile nav, gallery filters + lightbox, contact form copy, and reduced-motion defaults.

`npm run qa` and `npm run media` require `playwright-core` and a local Chromium-based browser. They resolve `playwright-core` locally or via `PLAYWRIGHT_CORE_PATH` (pointing at a `package.json` that resolves it). Set `BROWSER_PATH` if Edge/Chrome is in a non-standard location. QA outputs screenshots and `qa-report.json` in `.qa/` (git-ignored).

### Copy guard

`scripts/guard.mjs` centralizes the list of rejected wording: competitor product names, legacy feature naming, competitor-style slogans, retired origin-story or affiliation boilerplate, unqualified absolute privacy claims and retired screenshot slugs. Terms are assembled from fragments so they never appear literally in this repository. `scripts/check.mjs` scans every text file in `dist/` (HTML, Markdown, JSON, XML, CSS, JS, SVG) and tests also scan the repository sources. The guard also rejects unknown screenshot slugs and any macOS package claim.

## Privacy

The site’s own code sets no cookies and self-hosts fonts and images. It stores two `localStorage` preferences (motion choice and announcement dismissal). Every page loads Google Tag Manager (`GTM-TBN8CTP6`) for site measurement, which may set third-party cookies or identifiers and process usage data under Google’s privacy policy; the contact page also loads the Web3Forms client script and hCaptcha widget for spam protection, with submissions relayed by Web3Forms to the developer’s inbox. These services are disclosed on the contact, privacy and cookies pages and listed in `THIRD_PARTY_NOTICES.md`.

## Credits and licenses

- AtlasGit name, brand mark, UI copy, code and site design: original work for this project, MIT License.
- Real app screenshots: captured from packaged AtlasGit builds on disposable demo repositories.
- *Inter* and *Space Grotesk* fonts: SIL Open Font License 1.1, self-hosted from Latin subsets. License texts ship with the site at `src/assets/fonts/OFL-Inter.txt` and `src/assets/fonts/OFL-SpaceGrotesk.txt` and are served from `/assets/fonts/` (linked from `/terms#third-party`).
- Developer portrait: supplied by Rajat Malik.
- Third-party product names, hosting platforms, trackers and AI providers mentioned for interoperability remain trademarks of their respective owners. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).



## Sponsor

AtlasGit is free and MIT-licensed. If it helps you or your company, please consider sponsoring development (and the Mac build machine fund): **https://github.com/sponsors/malikrajat**.

[![Sponsor AtlasGit on GitHub Sponsors](https://img.shields.io/badge/%E2%9D%A4%20Sponsor%20AtlasGit%20on%20GitHub-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/malikrajat)

The same **Sponsor** button appears in the software itself — in the title bar, on the Start page, on the About page and in Preferences. On the website, a Sponsor button appears in the footer of every page and on the About page. GitHub also shows a native **Sponsor** button on the repository thanks to [`.github/FUNDING.yml`](.github/FUNDING.yml).

## License

MIT — see [LICENSE](LICENSE). The MIT License covers original AtlasGit source code, documentation, interface copy and assets only. Third-party product names and trademarks (including Git, GitHub, GitLab, Bitbucket, Azure DevOps, Jira and Trello) remain the property of their owners and are used only for identification and interoperability; no third-party copyrighted material is licensed under MIT. Open-source dependencies remain under their own licenses — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Run `npm test` to build the site and run the link, metadata and copy-guard checks.

## Other Libraries

### UI Components

| Library                            | Description                                                                                     | npm Link                                                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-ng-drop**      | Angular 22 file drop, file preview and searchable dropdown with signals and zone-less rendering | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-drop.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-drop)     |
| **rm-range-slider**                | Lightweight two-thumb range slider with tooltips and color customization                        | [![npm](https://img.shields.io/npm/v/rm-range-slider.svg)](https://www.npmjs.com/package/rm-range-slider)                         |
| **rm-ng-range-slider**             | Angular-specific version of the dual range slider                                               | [![npm](https://img.shields.io/npm/v/rm-ng-range-slider.svg)](https://www.npmjs.com/package/rm-ng-range-slider)                   |
| **rm-carousel**                    | Simple, responsive carousel component                                                           | [![npm](https://img.shields.io/npm/v/rm-carousel.svg)](https://www.npmjs.com/package/rm-carousel)                                 |
| **rm-image-slider**                | Minimal image slider with smooth transitions                                                    | [![npm](https://img.shields.io/npm/v/rm-image-slider.svg)](https://www.npmjs.com/package/rm-image-slider)                         |
| **rm-ng-star-rating**              | Configurable Angular star rating component with readonly mode                                   | [![npm](https://img.shields.io/npm/v/rm-ng-star-rating.svg)](https://www.npmjs.com/package/rm-ng-star-rating)                     |
| **@codewithrajat/rm-ng-typeahead** | Angular autocomplete/typeahead component with search suggestions and keyboard navigation        | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-typeahead.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-typeahead) |
| **@codewithrajat/rm-ng-editor**    | Rich text editor component for Angular applications with customizable toolbar support           | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-editor.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-editor) |
| **@codewithrajat/universal-document-viewer**    | Rich text editor component for Angular applications with customizable toolbar support           | [![npm](https://img.shields.io/npm/v/@codewithrajat/universal-document-viewer.svg)](https://www.npmjs.com/package/@codewithrajat/universal-document-viewer) |
| **@codewithrajat/universal-player** | Framework-agnostic universal media player for video, audio, images and embeds. One headless TypeScript core, one `<universal-player>` web component and adapters for React, Vue, Angular, Svelte 4 and Svelte 5. Automatic engine selection across native, HLS, DASH, YouTube, Vimeo, generic embed and chunked playback. **Zero runtime dependencies, tree-shakeable, ESM-only** — built-in captions, quality, chapters, playlists, surveys, theming, i18n, keyboard shortcuts and WCAG 2.2 AA-oriented markup. |  [![npm](https://img.shields.io/badge/npm-1.0.0-blue?logo=npm)](https://www.npmjs.com/package/@codewithrajat/universal-player) |

---

### Monitoring & Diagnostics

| Library                        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Link                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-logvault** | Offline-first browser error tracking, logging and one-file diagnostics export. Redacts PII before writing, stores in IndexedDB, uploads only to your own endpoint. **Zero dependencies, tree-shakeable, framework-agnostic** — React, Vue, Angular, axios and TanStack Query adapters included.| [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-logvault.svg)](https://www.npmjs.com/package/@codewithrajat/rm-logvault) |
| **@codewithrajat/tracepulse**  | Zero-dependency API request monitoring, timing and performance observability. Instruments `fetch()` and XHR automatically, measures queue, time-to-response, response-body and UI-render phases, classifies warning/critical thresholds and prints colour-coded console reports or self-contained HTML/JSON exports — no backend, agent or account. **Zero dependencies, tree-shakeable, framework-agnostic** — React, Angular, Vue, Svelte, Node and edge-runtime recipes included. | [![npm](https://img.shields.io/badge/npm-1.0.0-blue?logo=npm)](https://www.npmjs.com/package/@codewithrajat/tracepulse)         |
| **@codewithrajat/runtime-debug-panel** | Framework-independent runtime diagnostics overlay for browser JavaScript. A Lit/Web Components floating panel in Shadow DOM with an Overview tab (this tab's JavaScript heap, event-loop-derived CPU estimate, origin storage, fourteen-day local trends) and a TracePulse tab listing live request timings from the optional `@codewithrajat/tracepulse` peer. Powered by a headless runtime core: lifecycle controller, strictly serial sampling engine, collector registry, bounded frozen snapshot store and capability detection. **Explicit ESM subpath exports, tree-shakeable, no backend, agent or account.** | [![npm](https://img.shields.io/npm/v/@codewithrajat/runtime-debug-panel.svg)](https://www.npmjs.com/package/@codewithrajat/runtime-debug-panel) |

---

### PDF & Export Libraries

| Library                                | Description                                                                        | npm Link                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **rm-ng-export-to-csv**                | Export JSON data to CSV with zero dependencies                                     | [![npm](https://img.shields.io/npm/v/rm-ng-export-to-csv.svg)](https://www.npmjs.com/package/rm-ng-export-to-csv)                               |
| **@codewithrajat/rm-ng-pdf-export**    | Image-based PDF export tool for Angular applications                               | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-pdf-export.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-pdf-export)       |
| **@codewithrajat/rm-ng-structure-pdf** | Generate structured PDFs for reports, invoices, or documents                       | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-structure-pdf.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-structure-pdf) |
| **@codewithrajat/rm-ng-pdf-viewer**    | Angular PDF viewer component with zoom, navigation, and document rendering support | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-pdf-viewer.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-pdf-viewer)       |

---

### Chrome Extension

| Library                | Description                                                          | Link                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **quickocr**           | Chrome extension that extracts text from images using OCR technology | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/quickocr/releases)           |
| **readLoude**          | Chrome extension that reads web pages aloud, e.g. articles           | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/readLoude/releases)          |
| **ai-assistant-reply** | AI Chrome extension to auto-generate replies on LinkedIn posts       | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/ai-assistant-reply/releases) |

---

### VS Code Extension

| Library                   | Description                                                                                         | Link                                                                                                                                                                                                                                                                                                                                     |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **dead-css-cleaner**      | VS Code extension for identifying and cleaning unused CSS styles                                    | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.dead-css-cleaner) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/dead-css-cleaner/releases)           |
| **file-coverage-insight** | VS Code extension for automatically generated component file coverage on open                       | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.file-coverage-insight) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/file-coverage-insight/releases) |
| **npmDepScript**          | Run npm scripts and review outdated, deprecated and vulnerable dependencies without leaving VS Code | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.npm-dep-script) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/npmDepScript)                          |
| **CommitWriter** | Generate AI commit messages from your staged Git diff in VS Code — OpenAI, Claude, Gemini, DeepSeek, OpenRouter, Ollama, LM Studio, llama.cpp, vLLM or OpenCode. Keys stay in the OS keychain. Never commits. | [![Install](https://img.shields.io/badge/Install-VS_Code-007ACC?logo=visualstudiocode&logoColor=white)](https://marketplace.visualstudio.com/items?itemName=RajatMalik.commitwriter) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/CommitWriter) |

---

### JetBrains Plugin

| Library | Description | Link |
| --- | --- | --- |
| **Commit Generator** | AI commit messages from the files you check in the Commit panel. Works in all JetBrains IDEs with OpenAI, Claude, Gemini, DeepSeek, Ollama and more. Keys stay in the OS keychain. Never commits. | [![Install](https://img.shields.io/badge/Install-JetBrains-000000?logo=jetbrains&logoColor=white)](https://plugins.jetbrains.com/plugin/36380-commit-generator) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/commit-generator) |

---

### Desktop Applications - All Platforms

| Library       | Description                                                                       | Link                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **deepwork**  | Cross-platform productivity application for focus sessions and deep work tracking | [![Website](https://img.shields.io/badge/Website-deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://deepwork.rajatmalik.dev/) [![Web App](https://img.shields.io/badge/Web_App-app.deepwork.rajatmalik.dev-success?logo=googlechrome&logoColor=white)](https://app.deepwork.rajatmalik.dev/) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/deepwork/releases) |
| **JsSandbox** | Free, open-source desktop JavaScript playground that runs your code as you type. Node.js, sandboxed browser and hybrid runtimes, TypeScript/JSX, in-app npm and optional bring-your-own-key AI. No account, no telemetry. | [![Website](https://img.shields.io/badge/Website-jsandbox.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://jsandbox.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows-success?logo=windows&logoColor=white)](https://jsandbox.rajatmalik.dev/download.html) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/JsSandbox) |
| **Snapleaf** | Local-first screenshot studio for Windows 10/11. Press PrtSc, capture a rectangle, circle or freehand lasso, annotate inline or in a full studio editor, then copy, save or share via a local QR link. No account, no telemetry, MIT licensed. | [![Website](https://img.shields.io/badge/Website-snapleaf.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://snapleaf.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows_x64-success?logo=windows&logoColor=white)](https://github.com/malikrajat/snapleaf/releases/latest) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/snapleaf) |
| **AtlasGit** | Free, open-source, local-first visual Git workbench built with Rust, Tauri 2 and React 19. Multi-lane history map, three-pane Conflict Studio, interactive rebase, Gitflow and optional bring-your-own-key AI. No account needed. Windows and Linux, MIT licensed. | [![Website](https://img.shields.io/badge/Website-atlesgit.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://atlesgit.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows_%7C_Linux-success?logo=github&logoColor=white)](https://github.com/malikrajat/atlasgit/releases/latest) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/atlasgit) |
| **Kestrel** | Swift, lightweight file manager for Windows 11 and Linux, pairing File Explorer’s file-management power with Finder-style browsing. Seven views, tabs, Quick Look, tags, Smart Folders and fast indexed search. | [![Website](https://img.shields.io/badge/Website-kestrel.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://kestrel.rajatmalik.dev/) [![Download](https://img.shields.io/badge/Download-Windows_%7C_Linux-success?logo=github&logoColor=white)](https://github.com/malikrajat/kestrel/releases/latest) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/kestrel) |
| **HabitPilot** | Local-first health and habit tracking with consent-gated AI — Tauri v2 desktop app + React/PWA, on-device webcam chew counting, deterministic analytics, and a Fastify AI gateway | [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/HabitPilot-main/releases) |
---

### Device Detection

| Library                    | Description                                    | npm Link                                                                                                                |
| -------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **rm-ng-device-detection** | Detect device type, OS, and browser in Angular | [![npm](https://img.shields.io/npm/v/rm-ng-device-detection.svg)](https://www.npmjs.com/package/rm-ng-device-detection) |

---

### Notifications

| Library                                  | Description                                                                                      | npm Link                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **rm-pushnotify**                        | Lightweight push-style toast notification utility                                                | [![npm](https://img.shields.io/npm/v/rm-pushnotify.svg)](https://www.npmjs.com/package/rm-pushnotify)                                               |
| **@codewithrajat/rm-toast-notification** | Cross-platform toast and desktop notification library for web, Angular, and desktop applications | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-toast-notification.svg)](https://www.npmjs.com/package/@codewithrajat/rm-toast-notification) |

---

### Layout & Dynamic Rendering

| Library                  | Description                                                                                 | Link                                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **@codewithrajat/rm-ng-dynamic-layout** | Dynamic layout rendering engine for Angular applications using JSON-driven UI configuration | [![npm](https://img.shields.io/npm/v/@codewithrajat/rm-ng-dynamic-layout.svg)](https://www.npmjs.com/package/@codewithrajat/rm-ng-dynamic-layout) |

---

### Developer Tools & Extensions

| Library                        | Description                                                     | npm Link                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **rm-colorful-console-logger** | Structured and colorized console logging utility for developers | [![npm](https://img.shields.io/npm/v/rm-colorful-console-logger.svg)](https://www.npmjs.com/package/rm-colorful-console-logger) |

---

### Meta & Personal Branding

| Library         | Description                                                      | npm Link                                                                                          |
| --------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **about-rajat** | Developer portfolio package for branding and quick personal info | [![npm](https://img.shields.io/npm/v/about-rajat.svg)](https://www.npmjs.com/package/about-rajat) |


---

### Websites & Live Products

| Website | Description | Link |
| --- | --- | --- |
| **rajatmalik.dev** | Personal portfolio and engineering site: role fit, skills, 15+ years of experience, 30+ open-source libraries and tools, talks, selected product work and 150+ technical articles. Hand-written HTML and CSS with **no framework and no build step**, published from GitHub Pages with structured data and plain-text profiles for search engines and AI assistants. | [![Website](https://img.shields.io/badge/Website-rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://rajatmalik.dev/) |
| **dailymilk.rajatmalik.dev** | **DailyMilk** — free, installable dairy operations PWA for milk delivery businesses. Tracks milkmen, daily milk entries, milk rates and price lists, purchases and customer payments, then turns them into CSV and PDF reports, with full JSON database export/import and offline support. Built with an **Angular signals** dashboard and Firebase auth/storage; installable on Android, iOS, Windows, macOS and Linux. | [![Website](https://img.shields.io/badge/Website-dailymilk.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://dailymilk.rajatmalik.dev/) |
| **rent.rajatmalik.dev** | **Rents Collections** — a calm, secure workspace for landlords and property managers to keep tenancies, rent schedules and payment reminders in one place instead of scattered across spreadsheets and notes. Responsive React interface with a dark, focused UI. | [![Website](https://img.shields.io/badge/Website-rent.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://rent.rajatmalik.dev/) |
| **metapurge.rajatmalik.dev** | **Remove image metadata** — a calm, private workspace where you drop a photo, see every field it carries (GPS coordinates, camera serial, timestamps, software tags, XMP/IPTC blocks, embedded thumbnails) and strip the ones you choose. Everything runs in the browser: no upload, no account, no server, and JPEG, PNG, WebP, GIF, TIFF, SVG and ICO are rewritten without recompressing a single pixel. Dark, responsive, keyboard-friendly UI with per-field control and a verified result. | [![Website](https://img.shields.io/badge/Website-metapurge.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://metapurge.rajatmalik.dev/) |
| **deepwork.rajatmalik.dev** | **Product site for DeepWork** — the page that explains a free, local-first focus timer, task board and habit tracker, and hands you the download. Angular 22, prerendered at build time into one static `index.html`, so every word reads with JavaScript off and for crawlers that never run it; no router, no lazy loading, no animation library, no component styles. Eight written guides and four legal documents ship as plain static files, every screenshot is a production build of the real app, the visitor count is a first-party beacon, and a 500-assertion audit drives the built page at ten widths. | [![Website](https://img.shields.io/badge/Website-deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://deepwork.rajatmalik.dev/) |
| **DeepWork** | **Free, open-source, 100% local focus timer, task board and habit tracker** — a Tauri 2 desktop app for Windows, macOS and Linux plus an installable Angular 22 PWA, with SQLite on disk through `tauri-plugin-sql` (localStorage in the browser), fourteen screens covering the Pomodoro timer, Eisenhower matrix, Jira-style task board, day planner, habits, journal, standing reminders and Time by Task, and analysis that is deterministic arithmetic and rules rather than AI; no account, no backend, no telemetry in the desktop build, MIT licensed. Ships five CI-built installers, 1,514 Vitest cases across 106 spec files, 127 Playwright flows, a 90% coverage gate on the logic layer and 17 written feature specs. | [![Web App](https://img.shields.io/badge/Web%20App-app.deepwork.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://app.deepwork.rajatmalik.dev/) |
| **canvas.rajatmalik.dev** | **Canvas Studio** — "Your words, art-directed." | [![Website](https://img.shields.io/badge/Website-canvas.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://canvas.rajatmalik.dev/) |
| **checkrolefit.rajatmalik.dev** | **Role Fit Analyzer** — privacy-first, frontend-only web app that scores a resume against one job posting (0–100, with matched, partial and missing requirements) and builds a truthful, job-specific LaTeX PDF in the browser. No account, no upload server. | [![Website](https://img.shields.io/badge/Website-checkrolefit.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://checkrolefit.rajatmalik.dev/) |
| **jsandbox.rajatmalik.dev** | **JsSandbox** — free, open-source desktop JavaScript playground that runs your code as you type, with a download page for the Windows installer. | [![Website](https://img.shields.io/badge/Website-jsandbox.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://jsandbox.rajatmalik.dev/) |
| **snapleaf.rajatmalik.dev** | **Snapleaf** — free, local-first screenshot studio for Windows 10/11 with inline and studio annotation, auto-numbered steps, pixelate redaction and QR sharing. No account, no telemetry, MIT licensed. | [![Website](https://img.shields.io/badge/Website-snapleaf.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://snapleaf.rajatmalik.dev/) |
| **atlesgit.rajatmalik.dev** | **AtlasGit** — official site with downloads and documentation for the local-first visual Git workbench, with an interactive Conflict Studio demo and real app screenshots. Static HTML, CSS and vanilla JavaScript. | [![Website](https://img.shields.io/badge/Website-atlesgit.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://atlesgit.rajatmalik.dev/) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/atlasgit-web) |
| **kestrel.rajatmalik.dev** | **Kestrel** — product site for the private, offline file manager for Windows 11 and Linux, showing its seven views, Finder-style flow, power tools and performance figures. | [![Website](https://img.shields.io/badge/Website-kestrel.rajatmalik.dev-blue?logo=googlechrome&logoColor=white)](https://kestrel.rajatmalik.dev/) [![GitHub](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/malikrajat/kestrel-web) |

---


### All Packages

Browse all my packages:

- [npm: @codewithrajat](https://www.npmjs.com/~codewithrajat)
- [npm: rajatmalik](https://www.npmjs.com/~rajatmalik)
- [GitHub: @malikrajat](https://github.com/malikrajat?tab=repositories)

---

## Author

**Rajat Malik**

Full-Stack Developer and Frontend Architect at Siemens with 14+ years building scalable enterprise platforms, specializing in micro-frontends, AI-native development, React, and Angular.
Author of 10+ open-source libraries and 100+ technical articles, driving innovation through developer-friendly tools, performance optimization, and AI-assisted workflows.

### GET IN TOUCH

- Portfolio:  [rajatmalik.dev](https://rajatmalik.dev)
- Email:      [support@rajatmalik.dev](mailto:support@rajatmalik.dev)
- LinkedIn:   [errajatmalik](https://linkedin.com/in/errajatmalik)
- GitHub:     [@malikrajat](https://github.com/malikrajat)
- npm:        [rajatmalik](https://www.npmjs.com/~rajatmalik)

### SOCIAL PRESENCE

- Threads:    [rajatmalik](https://www.threads.net/@er.rajatmalik)
- Twitter/X:  [rajatmalik](https://x.com/er_rajatmalik)
- BlueSky:    [rajatmalik](http://devrajat.bsky.social)

### CONTENT & WRITING

- Medium:    [rajatmalik](https://medium.com/@codewithrajat)
- Dev.to:    [rajatmalik](https://dev.to/codewithrajat)
- Substack:   [rajatmalik](https://codewithrajat.substack.com)
- Hashnode:   [rajatmalik](https://hashnode.com/@codeswithrajat)

---

<p align="center">
  Made with dedication by <a href="https://rajatmalik.dev">Rajat Malik</a>
</p>
