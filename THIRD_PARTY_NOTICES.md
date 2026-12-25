# Third-Party Notices — AtlasGit website

The AtlasGit website source, design, copy, brand mark and illustrations are original work released under the MIT License. The following third-party components and services are used by the built site:

## Fonts

| Component | Files | Copyright | License |
| --- | --- | --- | --- |
| Inter | `src/assets/fonts/inter-latin.woff2` (served at `/assets/fonts/inter-latin.woff2`) | Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter) | SIL Open Font License, Version 1.1 — full text in [`src/assets/fonts/OFL-Inter.txt`](src/assets/fonts/OFL-Inter.txt) (served at `/assets/fonts/OFL-Inter.txt`) |
| Space Grotesk | `src/assets/fonts/space-grotesk-latin.woff2` (served at `/assets/fonts/space-grotesk-latin.woff2`) | Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk) | SIL Open Font License, Version 1.1 — full text in [`src/assets/fonts/OFL-SpaceGrotesk.txt`](src/assets/fonts/OFL-SpaceGrotesk.txt) (served at `/assets/fonts/OFL-SpaceGrotesk.txt`) |

Both font files are redistributed unmodified under the SIL Open Font License 1.1. The full license texts ship next to the fonts and are linked from the public `/terms#third-party` page.

## Build tooling

The static site build uses Node.js built-in modules only; no third-party npm packages are bundled or required at build or runtime. The optional QA and media tooling (`playwright-core`, when installed locally by the maintainer) is development-only and is not part of `dist/`.

## Runtime third-party services (not bundled)

Every page loads Google Tag Manager (Google LLC, container `GTM-TBN8CTP6`) for site measurement; Google and tags configured in that container may set cookies and process usage data as disclosed in `/privacy` and `/cookies`. The contact page also loads the Web3Forms client script and hCaptcha widget for spam protection, as disclosed in `/privacy` and `/cookies`.

## Desktop application

The AtlasGit desktop application is a separate repository. Its bundled open-source dependencies, license identifiers and standard license texts are documented in the application repository's `THIRD_PARTY_NOTICES.md` and shown in the app's About page.

## Trademarks

AtlasGit is an independent project. Third-party product names, hosting platforms, trackers and AI providers mentioned on this site are used only for identification and interoperability, and remain trademarks of their respective owners. No third-party logos, artwork or screenshots are included in this repository.
