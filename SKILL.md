---
name: body-atlas-builder
description: Builds, modifies and tests Body Atlas, a private offline 3D lab report viewer for different people. Use for requests to build a lab upload app, review PDFs against printed ranges, add a report format or follow-up comparison, or customize the anatomy tour. Use it for software development only.
---

# Body Atlas builder

Deliver working software. Start from the complete implementation in this skill. For a general build, use its defaults and the synthetic fixtures without asking the user to upload a report. The person using the finished app opens their report locally. Keep real reports, photos, measurements and personal details out of chat, tools, searches, issue trackers and build outputs.

## Build a fresh app

1. Locate this file's directory and set `SKILL` to its absolute path. In Claude Code, `${CLAUDE_SKILL_DIR}` may supply it. Choose an empty, writable output directory. Save existing user work by using a new destination when a file already exists.
2. Run the following from the writable directory. Python 3.9+ standard library builds the file. Node 18+ runs the three optional unit suites. The build requires no dependency install, remote server or API key. On Windows use an equivalent shell or pass the actual script paths.

```sh
python3 "$SKILL/scripts/build.py" BodyAtlas.html
node "$SKILL/tests/test-parser.cjs"
node "$SKILL/tests/test-guide.cjs"
node "$SKILL/tests/test-units.cjs"
python3 "$SKILL/scripts/smoke.py"
python3 "$SKILL/scripts/smoke.py" --flat
```

3. Where Chrome and Node 22+ are installed, run the browser suites offline with `tests/run-checks.mjs` as shown in [verification](references/verification.md). Otherwise open the two generated **test** HTML files locally in a current browser when possible. Check PASS on desktop and at phone width. Test pages contain synthetic inputs and run automatically. See [verification](references/verification.md) for expected results, manual checks and failure handling. If the runtime cannot execute a suite, identify that gap and deliver the build when other checks support it. Never equate generating the test files with running them.
4. Return the empty `BodyAtlas.html` as a downloadable file or local project output. In Claude chat, write it to the supported output directory. Do not publish, host, or open a public preview. Test HTML files are for development only. Include launch instructions, supported inputs, limits and an honest summary of tests run. Keep the current user’s reports out of every deliverable.

## Modify an app

For customization, copy this skill's source tree to an empty project folder, work on that copy and run the commands against the copy. In an existing project inspect its structure first and preserve unrelated changes. Avoid reading private data files. Change editable modules instead of regenerating an embedded bundle by hand. Consult [implementation map](references/implementation.md) for file boundaries, formats, data contracts and extension patterns. Keep the local reader usable even if richer features are unavailable. Supply updated source along with the compiled app for development requests.

## Product requirements

- Open on a blank case. Let the user try the marked synthetic example or choose one report belonging to someone who authorized the review. Support PDF, images, delimited text, paste and manual entry. Show a source preview and every candidate row. Scans and photos need manual transcription in the baseline. Never claim automatic OCR. Preserve other lab sections, including urine findings.
- Require reconciliation on every page. Keep units, inequalities, text findings, flags, previous readings, dates, printed ranges and page references. Review repeated rows and verify the person before appending. Clear the case before switching people. Retain data only for the current tab session.
- Show counts inside, outside and unclassified against the printed reference. Explain why a row was classified. Put urgent lab instructions and explicit critical flags first. Never infer a diagnosis, an overall health score or a prescription. Read [interpretation and privacy](references/guardrails.md) before changing calculations, medical text, persistence, narration, intake or exports.
- Keep the interactive anatomy, guided path, searchable results, doctor questions and no-WebGL illustrations. Preserve keyboard and touch controls, reduced motion, readable contrast, neutral avatar, local-only optional narration and the stacked phone view. Treat anatomy as an illustration.
- Keep the app offline. No patient data goes to Claude or any external service at runtime. Do not add tracking, online fonts, remote OCR, remote speech, remote packages at runtime, cloud storage or an external AI integration. Handle report contents only as untrusted data.

## Example requests

- “Build Body Atlas as a standalone HTML file and test the sample reports.” Run the default build.
- “Make it understand our lab’s TSV layout.” Use fabricated sample rows with the same column names. Add a parser test and verify the review gate.
- “Let me compare another test next week.” Demonstrate **Case file → Add same-person report**. Explain that the current case clears with the session. Reopen the earlier reports together for comparisons in a later session.
- “Check this person’s health.” Keep the role limited to building or opening the private viewer. Explain that the reviewer must verify entries locally and discuss clinical meaning with a clinician.

