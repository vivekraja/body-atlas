# Release checks

Use only synthetic inputs. Run the builder in a clean directory, followed by the three Node suites and both smoke builds as shown in SKILL.md. Open the generated test pages separately. The regular page attempts WebGL 2, and the flat page forces a 2D fallback. Record which rendering path actually ran. Treat any FAIL as a reproducible issue. Correct it in the source and rerun. Never pass a test by removing a safety gate or hardcoding an expected row.

## Offline browser runner

`tests/run-checks.mjs` opens a built file in the installed headless Chrome with name resolution blocked, runs one suite and reports passes, failures, requests and console errors. It needs Node 22+ and an empty folder as a throwaway browser profile. `tests/make-fixtures.py` regenerates `tests/fixtures`.

```sh
node "$SKILL/tests/run-checks.mjs" BodyAtlas.html 1440 900 /path/to/empty-profile checks
node "$SKILL/tests/run-checks.mjs" BodyAtlas.html 390 844 /path/to/empty-profile units
node "$SKILL/tests/run-checks.mjs" BodyAtlas.html 390 844 /path/to/empty-profile ui --flat
node "$SKILL/tests/run-checks.mjs" BodyAtlas.html 1440 900 /path/to/empty-profile hostile
node "$SKILL/tests/run-checks.mjs" AtlasTest.html 1440 900 /path/to/empty-profile smoke
```

| Suite | Files | Expected |
| --- | --- | --- |
| checks | corpus.js, checks.js | 184 passed, including the 89-layout text corpus |
| units | unit-fidelity.js | 114 passed |
| ui | gate-checks.js, interactions.js | 82 passed with WebGL, 69 with `--flat` |
| hostile | hostile-input.js | 29 passed. Markup and script payloads in every field never become elements, attributes or running code |
| layouts | layout-regressions.js with fixtures/bands.pdf | 146 passed. Reference bands, age and trimester bands, report furniture and telephone lines never become results; blood groups and worded pH are read as text; genuine pH rows are kept; unitless tests keep their reading when earlier readings follow |
| smoke | a page from scripts/smoke.py | PASS, 48 checks in 3D and 49 in 2D |
| Node | test-parser.cjs, test-guide.cjs, test-units.cjs | 464 checks, 77 guide entries, 13 of 13 |

These counts were observed on 27 December 2026 in headless Chrome at 1440 × 900 and 390 × 844. Use a fresh profile folder for each run. Set `ATLAS_CHROME` to the path of another installed Chromium-based browser to run the suites there. These suites use invented layouts. Passing them does not show how the app reads real reports.

## Self-running pages

`python3 scripts/selftest.py <new-folder>` writes one page per suite, `AtlasSelfTest-<suite>.html`, for browsers that cannot be driven by the runner. Each page is the app plus one suite and the synthetic fixtures. Opened by hand, it ends on a line such as `PASS · 146 of 146 checks · layouts · 3D · 1440px`, lists any failed check on a `FAILED:` line, and sets the tab title. The runner's `smoke` suite reads the same line. The script refuses to replace an existing page. Never use these pages with real reports.

## Expected behavior

| Exercise | Expected outcome |
| --- | --- |
| Empty launch | No patient data. Neutral portrait and a working file selector. |
| Try a sample | Nine observations. Six in range, two outside and one unclassified. Leave sample before opening another case. |
| tests/synthetic.pdf | Two pages, three observations each. Six total, three inside and three outside. Preserve the less-than sign and the negative urine finding. |
| tests/layout.pdf | One page of positioned text. Four observations: two with printed ranges and flags outside, one inside, and one with a unit but no range that stays unclassified. The two dated section headings and the Male and Female reference lines appear under lines outside the table, never as results. Regenerate with tests/make-layout-fixture.py. |
| tests/qualifier.pdf | One page of positioned text with parenthesised qualifiers in test names. Five observations. Marker A (17-XY) with a small raised qualifier keeps 20 - 80, and Marker B5 keeps 90 - 500. Marker C (9-2) has a reference five points below its row. That row stays unclassified and 2 - 9 stays under lines outside the table, attached to nothing. The long Marker E name keeps 3.2 as the reading. |
| tests/trends.pdf | One page with the headings Test Name, Result, Bio. Ref. Interval and Trends (For last three tests), no unit heading and two dated section headings. Five observations. Marker A (17-XY) keeps 20 - 80 and Marker B5 keeps 90 - 500. Marker C has only an earlier reading and Marker D only an inequality, so both ranges stay empty and unclassified. Marker E (25-XY) keeps 3.2 as its reading although three earlier readings follow. |
| tests/scan.pdf and tests/synthetic.jpg | Preview and manual transcription. No inferred rows. Blank findings block confirmation. |
| Previous page | Corrections survive navigation. The page needs confirmation again. |
| Same-person follow-up | Old and new readings remain distinct. Exact possible repetitions need explicit review. A printed critical flag remains visible. |
| New person | Clear all case information, including old query text, result tags, picture and label. A cancelled draft adds no results. |
| Unknown test, mismatched reference or markup | Display the original string safely. Uncertain comparisons remain unclassified. No script or formula execution. |
| Layout | At 1440 × 900 and 390 × 844, ensure no horizontal page overflow, legible tables, reachable buttons and correct focus. Also check short displays. |
| Privacy | Open the clean output offline. No external asset loads, remote requests, new persistent storage or unrequested data exports. |

## Manual inspection after relevant changes

1. Compare every synthetic row against the original file and confirm that no repeated heading was counted. Check the per-page total and the sum of the three status counts. Reject mixed-person cases. Never infer that a missing row was normal.
2. Paste a table with a conflicting flag, a decimal, an inequality, a missing range and a deliberately unfamiliar analyte. Verify that all unresolved results remain visible. Confirm the printed previous value in the detail panel.
3. Try each organ label, keyboard rotation, pinch or wheel zoom, reset, isolation, layer toggles, reduced motion and pause. Traverse Next and Back. Test the camera framing, search, filters, evidence, visit questions and optional local voice. Verify refusal of network voices.
4. After previewing a second file, cancel and then clear the first case. Try entering a new case and verify no old content appears. Test malformed, oversized, encrypted and image-only files. Make sure errors are actionable and an abandoned upload cannot repopulate a cleared case.
5. Deliver only the clean build, never the test harness. Be explicit about platform limitations, unsupported extraction, missing browser tests and lack of clinical validation.

