# Body Atlas

A private, offline lab report viewer in a single HTML file. You open a lab report in your browser, confirm every row against the original, and see each result against the range the laboratory printed, on an illustrative 3D anatomy model.

> **Not a medical device.** Body Atlas is an educational software prototype with no clinical validation. It does not diagnose, score health or recommend treatment. Its regulatory status has not been assessed in any country. Always check the original report and discuss results with a clinician.

## What it does

- Reads PDF, PNG, JPEG, CSV, TSV, pasted text or rows typed by hand. Scans and photos have no automatic text recognition.
- Shows the original beside the parsed rows and requires confirmation of every page before anything is used.
- Compares each value only with the reference printed on the report. Anything uncertain stays unclassified.
- Shows printed critical flags first, links results to body systems, and drafts questions for a doctor visit.
- Makes no network requests. The page's content policy blocks connections, and a case lives only in the open tab.

## Use it

Build the app (Python 3.9+, standard library only), then open the file in a current desktop browser:

```sh
python3 scripts/build.py dist/BodyAtlas.html
```

Chrome is the only browser it has been tested in. Without WebGL 2 the app shows flat illustrations and everything else still works.

## Develop

| Path | Contents |
| --- | --- |
| `assets/` | App modules, styles, fonts, mesh data and the two vendor bundles |
| `scripts/build.py` | Assembles one HTML file and prints its SHA-256 |
| `scripts/smoke.py` | Makes self-running smoke-test pages |
| `tests/` | Node suites, browser suites, fictional fixtures and the offline runner |
| `references/` | Implementation map, clinical and privacy guardrails, release checks |
| `SKILL.md` | Instructions for using this repository as a Claude skill |

Run the tests:

```sh
node tests/test-parser.cjs
node tests/test-guide.cjs
node tests/test-units.cjs
node tests/run-checks.mjs dist/BodyAtlas.html 1440 900 /path/to/empty-profile-folder checks
```

The browser runner needs Node 22+ and an installed Chrome. Replace `checks` with `units`, `ui` or `hostile`, and add `--flat` for the 2D fallback. See [release checks](references/verification.md).

The vendor bundles `assets/graphics.js` and `assets/document-bundle.js` are committed. To rebuild them, run `npm install --ignore-scripts` and then `npm run build:graphics` and `npm run build:documents`.

## Rules for contributors

- **Never commit or share a real lab report.** Every fixture and example must be invented. Describe a misread layout with fictional names and values.
- Keep the app offline: no tracking, remote fonts, remote OCR, cloud storage or external AI calls at runtime.
- Do not add diagnoses, health scores, treatment advice or universal thresholds. Read [guardrails](references/guardrails.md) before changing calculations or medical text.
- Never make a test pass by removing a review gate.

## Known limits

- No clinical validation, and not yet measured against real reports. The parser is rule-based and cannot cover every laboratory layout.
- A wrongly split row is caught only by the person reviewing it.
- Tested in headless and desktop Chrome only. Phones, touch, screen readers and narration playback are unverified.

## Security

Report contents are treated as untrusted text: escaped before display, never evaluated, and never sent anywhere. The build seals the page's content policy so only the app's own scripts run, by hash, and all connections are blocked. `tests/hostile-input.js` pushes markup and script payloads through every text entry point. To report a vulnerability, open a GitHub security advisory on this repository instead of a public issue.

## Licence

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Bundled third-party work keeps its own licence: three.js (MIT), PDF.js (Apache 2.0), Inter and IBM Plex Mono (SIL OFL 1.1), and a body mesh adapted from the MakeHuman CC0 base mesh. The 12 fallback illustrations are renders of this app's own 3D scene.
