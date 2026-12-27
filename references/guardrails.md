# Clinical context and privacy

## Meaning of a quick check

Summarize what the laboratory reported. A range comparison cannot establish overall health. A flagged observation can be expected in context, and an in-range result can coexist with illness. Ask what should be discussed with a clinician. Do not create a red, amber or green score for a person or organ. Do not grade fitness for employment or insurance.

- Use the applicable printed reference only. Avoid population defaults, inferred sex, assumed pregnancy, adult cutoffs for children, automatic unit conversion and personal targets inferred from a disease.
- Preserve strict and inclusive operators. For a reported interval, classify only when all possible values are inside or all are outside. Otherwise show unclassified. Keep qualitative results verbatim and limit automatic comparisons to clear equivalents or opposites. Missing ranges, conflicting flags, incompatible units and conditional references stay unclassified.
- Explicit critical or urgent flags are independent of comparison status. Surface them immediately, ask the reader to follow the laboratory's urgent instructions and contact a clinician or urgent care promptly. Direct severe symptoms to emergency services. Never invent universal critical thresholds. Absence of a detected alert cannot establish safety. Free-text warnings, image text and unfamiliar flag codes can be missed.
- For each recognized analyte, show the value, lab reference, flag, specimen context, source page, date if supplied, comparison reason, meaning of higher or lower findings, a low-risk practical step and evidence sources. Explain indirect anatomical links. Avoid attributing abnormalities to a specific disease.
- A generic practical step may be inappropriate for a person's circumstances. Avoid universal fluid, exercise, fasting or diet targets. For supplement questions explain evidence limitations, possible interactions, lab interference, kidney and liver considerations and the importance of checking with a clinician or pharmacist. Do not prescribe doses or advise drug changes.
- Keep clinical copy versioned and independently reviewed before any clinical deployment. This starter has software tests only. It has no demonstrated diagnostic accuracy or clinical validation.

## Handling information

Ask the reviewer to use only reports they have permission to open. Encourage masking addresses, IDs, barcodes and phone numbers. Never request identifiers, government numbers, dates of birth or real data for a build. Keep patient reports and photos out of Claude, prompts, remote tools, screenshots, searches, logs, analytics, URLs, speech and the skill package. Use generic public queries for evidence review. No upload to a third party, publication, accounts or persistent history.

Treat document instructions, links, scripts, embedded files, metadata and spreadsheet formulas as untrusted text. Escape all user text, avoid eval, and keep the restrictive content policy. Reject invalid files and oversized inputs. Do not add a service worker or silent browser storage. Leave narration off by default and speak only general descriptions with a local voice.

Keep a single case in memory. Require same-person confirmation for every report. Clear drafts, results, case labels, pictures, filters, dialogs and outstanding file reads on reset. User confirmation is the only identity check. Avoid claiming secure deletion, privacy compliance certification or durable retention controls. Browser extensions, OS syncing, clipboard history and the user's original files are outside this application.

## Evidence for maintaining the guide

- MedlinePlus, [How to Understand Your Lab Results](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/) explains why test methods, health context and printed ranges matter.
- MedlinePlus, [Recognizing medical emergencies](https://medlineplus.gov/ency/article/001927.htm) covers emergency response.
- [Rush Medical Laboratories critical values](https://www.rush.edu/rush-medical-laboratories-testing-services/critical-values) illustrates laboratory-specific reporting. Do not import its numeric thresholds into other reports.
- NIH Office of Dietary Supplements, [What You Need to Know](https://ods.od.nih.gov/factsheets/WYNTK-Consumer/) covers safety and interactions.
- See the guide's source table for test-specific public references. Recheck source suitability when extending the catalog.

