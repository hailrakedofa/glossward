# Build and verification

The deliverable is [Glossward.html](../Glossward.html). Build it with Node 20+ (no install for the build or engine tests):

```sh
node scripts/build.cjs
node --test test/engine.test.cjs
python3 scripts/verify_pack.py examples/cirrus-proof.zip
```

`src/shell.html`, `src/style.css`, `src/engine.cjs`, `src/pack.cjs` and `src/ui.js` are the complete runtime source. The build only joins these local files; there are no generated secrets, remote assets, analytics, dependencies or network permissions. JS and CSS are embedded. The synthetic exhibit illustration is original inline SVG. The two README screenshots are losslessly encoded images captured from the actual HTML file.

## Verified artifact

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| Glossward.html | 49,942 | `b4c30a3aa0a318e96bf838fdf7e18dce7f5df289e6dc6b0d561ced3319a9a099` |
| examples/cirrus-proof.zip | 5,153 | `e89afe10a2072fced7b10be0b399a13e868075bdc5c3295ad5f05e01a9e7a23b` |

The ZIP is uncompressed so identical inputs yield identical bytes. Each engine produced the same demonstration archive as the separate Node writer. Python’s independent standard-library ZIP reader checked member names, local bytes, timestamp, CRCs, URI mapping and the absence of any invented German overlay.

## Local browser checks

QA dependencies are development-only, pinned in the lockfile. On a development machine:

```sh
npm ci
npx playwright install chromium firefox webkit
npm run test:browser
BROWSER=firefox npm run test:browser
BROWSER=webkit npm run test:browser
python3 scripts/verify_pack.py test-output/*-proof.zip
```

If providing existing Playwright-compatible binaries, set `BROWSER_PATH` to a matching executable. Run from the repository root. The browser script opens the actual built HTML as a local file in a fresh **offline** browser context, observes HTTP(S) attempts and console/page errors, confirms real file downloads and writes evidence to `test-output` (override with `OUT`).

| Desktop browser engine on Linux | Assertions | WCAG axe scans | Viewport widths | Downloads | HTTP(S) requests / console or page errors |
| --- | ---: | ---: | ---: | ---: | --- |
| Chromium 158.0.8127.0 | 126 | 3 | 24 | 11 | 0 / 0 |
| Firefox 162.0 | 126 | 3 | 24 | 11 | 0 / 0 |
| WebKit 27.2 | 126 | 3 | 24 | 11 | 0 / 0 |

The browser flow covers editing, exact matches and review marks, undo/discard, missing or unassigned overlays, restoration of an uncommitted edit after reload, jumping directly to an outstanding edit, import validation and cancellation, frozen large-number literals, plain-text markup, export and a zero-target base. The app was checked at widths from 280 to 1920 px, via keyboard, and in a touch-enabled emulated context. Axe 4.14.1 found no violations under the tested WCAG 2/2.1 A/AA rule tags on the desktop, narrow and invalid-import screens.

The engine suite ran on Node 24.24.0 and passed all **15** groups, including **250** deterministic nested-data preservation cases. These tests distinguish unloaded files, missing keys, blank/invalid values, exact vs intentionally kept strings, source fallbacks and literal URI replacement. The checked-in capture is the unedited synthetic demo; nothing was requested from a marketplace, gateway or blockchain.

Not tested: physical phones, native Safari/Edge, assistive devices or a human screen-reader session, third-party consumer rendering, production metadata, translation accuracy, or any remote publishing workflow. Local-file storage behavior varies by browser; use a workspace export as backup.
