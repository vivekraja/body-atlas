# Implementation map

## What runs where

Python only assembles the build. Any current browser with JavaScript can open the resulting local document. Use a current desktop Chrome or Edge release as the first target, with a narrow viewport and a second browser as additional checks. A phone's built-in file preview may disable scripting. If it does, choose a browser that can open local HTML or use a computer. There is no deployment or HTTP service requirement.

`scripts/build.py` reads a fixed allowlist of files relative to itself, embeds fonts, graphics, illustrations, PDF reader, data and code, and prints the output size and SHA-256 checksum. It then seals the content policy: `script-src` lists the SHA-256 hash of each embedded script, so an injected script or inline event handler does not run. Any tool that adds a script to a built page must call `seal` again, as `smoke.py` does. It refuses to overwrite files by default. Use `--replace` only for a known build output. Never point the build at a personal report. Keep the installed skill unchanged while editing a separate project copy.

## Editable modules

| Path under assets | Responsibility |
| --- | --- |
| shell.html, base.css, reader.css | Structure, offline policy, anatomy layout, intake and review UI. The two comment markers are build slots. |
| intake.js | Opens one file, a sequence of image pages or a manual table. Keeps the draft separate until the last page is confirmed. |
| parser.js | Exposes AtlasParser.parse(text), AtlasParser.classify(row) and AtlasParser.reviewWarning(row). No patient data or lookup service is needed. |
| guide.js | The AtlasGuide catalog, system descriptions, aliases, educational text and citation keys. Extend only from vetted sources. |
| reader.js | Active case, range summaries, local portrait, guided tour, filtered table, previous readings, visit questions and reset. |
| scene.js, skin.js, organs.js, bones.js, flow.js, icons.js | Camera, translucent body mesh, materials, skeleton, circulation, organ targets and controls. |
| tween.js | The project's own small tween helper for camera flights and layer fades. |
| graphics.js, stills.json, inter.woff2, plex.woff2 | Bundled three.js and its geometry helper, 12 illustrations rendered from this app's own 3D scene, and local fonts. Rebuild graphics.js with build-graphics.cjs. Keep these large files out of model context. |
| document-bundle.js | Self-contained PDF.js reader, worker and raster image support. Use the readable document.js for changes. |
| notices.txt, document-license.txt | Attribution and licensing. Preserve both in builds. |

## Data flow

`AtlasDocuments.open(file)` returns a document with `count`, asynchronous `page(oneBasedPage)` returning `{text, image}` and `close()`. It reads embedded PDF text in approximate visual order. Review the image alongside the text because extraction can reorder columns. Raster files and image-only pages need transcription. The display preview can omit PDF annotations and form data. Password-protected PDFs must first be opened and re-exported locally by someone authorized to do so.

`AtlasParser.parse(text)` returns `{rows, ignored}`. Each row has string fields `name, value, unit, range, flag, date, previous`, plus `source`, the text line it was read from, and `check`, a review warning present only when a rule fires. `reviewWarning(row)` recomputes that warning after the reviewer edits a row. Keep the original wording. Empty means unspecified. Never silently parse a patient header as a finding. Keep uncertain lines visible. A line carrying a printed date outside a labelled date or previous column is treated as a heading and left in `ignored`. So is a line that starts with a sex or age label such as Male or Female. A cell under the reference heading that is only a unit moves to `unit` and the range stays empty. A reference printed on its own line is never attached to a neighbouring row. The reviewer copies it in. In space-aligned text, a row whose reading cell holds only a unit is read freely instead of by column position.

Some space-aligned tables print no unit heading, with the reference heading straight after the result and an unused column such as Trends at the end. The unit then sits between result and reference and pushes later cells one column to the right. For that layout the parser reads the cell after the reading as the unit. It takes the next cell as the range only when it is a numeric interval and the reading is a single number. A lone number or an inequality there could be an earlier reading, so the range stays empty. Cells after the reference are earlier readings and are not used. A reading and unit printed as one cell are separated. Without a recognised table, a line holding a reading, unit and numeric interval followed only by plain numbers is read with the interval as the reference. The later numbers are left unused and the row carries a warning. A lone number after a reading and unit, or a second test on the same line, leaves the whole line in `ignored`.

The document reader groups positioned fragments into a row when a fragment's baseline is within the tolerance of the row's first fragment or of its tallest fragment. The second comparison stops a small raised fragment, such as a parenthesised qualifier, from splitting the reference away from its row. A reference further from the baseline than the tolerance still becomes its own line. This rule lives in `document.js`. `document-bundle.js` was regenerated from it with `build-documents.cjs` on 27 December 2026, so the bundle holds unmodified PDF.js plus this reader. The reviewer can correct or add rows, provide a collection date for undated rows, select a system or remove non-results. Page numbers are one-based within the uploaded file. For separate image pages use the order shown by the selector. Split files have new report and page numbers.

Use this CSV pattern for reliable imports. This example is synthetic.

```csv
Test,Value,Unit,Range,Flag,Date,Previous
Hemoglobin,14.1,g/dL,12.0 - 16.0,,2025-01-01,13.6
Urine glucose,Negative,,Negative,,2025-01-01,
Synthetic marker,<5,U/L,15 - 150,L,2025-01-01,
```

Supply column headers, one row per line, UTF-8 and empty delimiters for missing cells. Keep commas inside quotes. Include specimen type in the name. The review form treats a blank row as incomplete. Remove it if there are no new findings on that page.

After confirmation `AtlasReader.commit` attaches report and page indexes, a display ID, a system and a possible guide. `classify` returns a status of `inside`, `outside` or `unknown`, with a reason, direction and independent critical flag. Count confirmed observations across reports, including repeat measurements that the reviewer retained. Never count the previous-value field as a second current measurement. A possible duplicate is currently matched on case-insensitive test name, value, unit and date. This cannot catch spelling variations or confirm identity.

## Review aids added after round r4

- A reference in one matched pair of round or square brackets, such as `(20 - 80)` or `[0 - 15]`, is compared. Mismatched brackets stay unclassified.
- A row whose cells do not fit their headings is read by what each cell contains. A worded limit such as `Up to 40` stays in the reference as printed and is never compared.
- A unit the parser does not recognise is kept as printed, raises a warning and leaves the result unclassified, in free text and under a labelled unit column. Recognition is by text pattern only. An explicit critical flag is still surfaced.
- Warnings also cover a reading that looks like a year, a name containing a number, a name ending in H or L, numbers after the reference, and a reading with no unit, range or flag. They are simple rules, so they appear on some correct rows and miss some wrong splits.
- A result's detail shows its source line, report and page, and the names of fields the reviewer changed, including the system and an applied page date. All of it is held in memory for the session and cleared with the case.
- In free text and space-aligned tables, a line whose name is a reference-band label is not a result: `Desirable: < 200`, `Pre-diabetic: 5.7 - 6.4`, `2nd Trimester 0.2 - 3.0`, `1 - 5 years: 11.0 - 14.0`, `Negative: < 0.9`. Without a separate reference the line is set aside and stays visible outside the table. With one it is kept and flagged. The vocabulary is `bandRE` in `parser.js`. A test name that only contains such a word, like `High Sensitivity CRP`, is unaffected. Labelled delimiter tables are trusted as printed.
- A reading that is a range, with no unit, reference or flag, carries a warning that the line may be a reference band.
- A blood group such as `Blood Group  B Positive` is read as a text finding and left unclassified.
- A urine pH or reaction reported as `Acidic`, `Alkaline` or `Neutral` is read as a text finding, only on a line whose name is pH or Reaction (`reactionRE`). The words are not general findings, because `Alkaline` also starts test names.
- For a test printed without a unit (pH, specific gravity, INR, a ratio or an index, `unitlessName`), a plain reading and a numeric interval followed only by plain numbers keeps the interval as the reference and carries the "after the reference" warning. Any other unitless name is left as before, misread with a warning, because a name ending in a number could lose that number to the reading.
- A telephone line such as `Ph : 98765 43210` is set aside, while `pH  6.0  4.6 - 8.0` stays a result. The label cannot tell them apart, so `phoneLine` in `parser.js` requires a telephone-shaped number: digits and separators only, no decimal point, at least seven digits, and a first group of three or more digits, a leading `+` or bracket, or a run of five digits. The same shape test covers `Mob`, `Cell`, `Helpline`, `Toll Free`, `WhatsApp` and `Landline`.
- A row with no range shows `No range read`. A row with a range that cannot be compared shows `Check range`.

## Resource boundaries

- One PDF up to 20 MiB and 32 pages, or up to 32 JPEG/PNG pages selected together. Each image is limited to 20 MiB, 24 megapixels and 10,000 pixels per side. Very large files can still exhaust browser memory.
- UTF-8 input files up to 240,000 bytes. Keep each text page under 80,000 characters, 350 rows and 8,192 characters per line. Larger or unsupported inputs need smaller local copies or manual entry.
- Use a current trusted browser. Keep vendor libraries patched in maintained builds. The document source pins pdfjs-dist 5.4.296 and esbuild 0.28.2 for reproducibility. For changes to document.js only, resolve these packages in a clean development environment, then run `node assets/build-documents.cjs` and retest before assembly. No package installation is needed for normal use. The graphics bundle pins three 0.174.0 and exposes `Atlas3D.T` and `Atlas3D.mergeGeometries`. Rebuild it with `node assets/build-graphics.cjs`. `package.json` lists the three pinned build packages.
- The build is deterministic and `build.py` prints its size and SHA-256. Revisions 2 and 3 and the Local edition were first made on built files and were folded back into these modules on 24 December 2026. On 27 December 2026 the GSAP animation library was replaced by `tween.js` and both vendor bundles were rebuilt from pinned packages. `reader.css` ends with the Local edition's styles.
- The sample uses fabricated observations. The review gate applies to actual imports. No patient data is preloaded.

## Extension recipes

**New lab template**. Add a synthetic example covering header order, wrapped names, units, dates, inequalities and missing cells. Write a failing test in tests/test-parser.cjs. Add a narrowly recognized header or adapter and preserve unmatched source lines.

**New test**. Add a guide record, explicit specimen-sensitive aliases, vetted evidence links and positive and negative matching tests. Select whole body if the connection is indirect or uncertain. Keep a test visible even without a match.

**Offline OCR**. Add only if requested. Bundle a local OCR engine, its language data and worker at build time. Test with networking blocked. Render OCR as provisional text beside the source, distinguish low-confidence tokens, retain every manual control and require confirmation. Preserve the current manual path on unsupported devices.

**Longitudinal review**. Existing comparisons use identical test names, units and system, presented in upload order. Avoid automatic slope claims or unit conversions. If implementing a chart, require comparable specimens and methods, confirmed timestamps and an explicit treatment of censored readings. Keep raw observations visible. Permanent multi-person storage changes the privacy model and requires a separate design review.

