# Submission Understanding & Normalization

## Supported Input Formats

- **Archives:** `.zip` (including nested ZIPs up to `MAX_ZIP_DEPTH`)
- **Documents:** `.docx`, `.pdf` (selectable text + offline RapidOCR fallback), `.txt`, `.md`
- **Source Code:** MOSS-supported languages (`.c`, `.cpp`, `.cc`, `.h`, `.java`, `.py`, `.cs`, `.js`, `.sql`, `.vhd`, `.v`, `.pl`, `.m`, `.hs`, `.ml`, `.pas`, `.adb`, `.f90`, `.s`, `.asm`, `.vb`, etc.) and recognized non-MOSS languages (marked unsupported for MOSS with clear reason)
- **Screenshots:** `.png`, `.jpg`, `.jpeg`, `.bmp`, `.webp`, `.tiff` (processed via RapidOCR for contextual output only; never sent to MOSS)

## Handling Scenarios A–F

- **Scenario A (Single `Submission.docx`):** `code_extractor.py` splits headings (`Question 1`, `Question 2`, ...) and separates monospace/fenced/syntactic code blocks from `Output:` blocks into individual virtual code artifacts and contextual `ExtractedOutput` records.
- **Scenario B (`Q1.docx`, `Q2.docx`):** Each document's filename and internal blocks map to the corresponding question.
- **Scenario C (`Outputs.docx` + `Q1.cpp`, `Q2.cpp`):** Filenames containing `output`/`result` are treated as output containers; standalone `.cpp`/`.py` files become MOSS-eligible source artifacts.
- **Scenario D (`Submission.zip` with `Question1/main.cpp`):** Safe archive extractor unpacks folder paths; `question_mapper.py` uses folder hierarchy (`Question1`) as a high-weight signal.
- **Scenario E (`Submission.zip` with `Answers.docx`, `Q1.cpp`, `Screenshots/`, `Output.pdf`):** All archive entries are routed by type into code, document, output, or OCR screenshot pipelines.
- **Scenario F (Mixed irregular uploads):** Multi-file multipart uploads combine all extracted items under one `SubmissionVersion` and produce one canonical `SubmissionManifest`.

## Multi-Signal Question Mapping & Uncertainty

`app/submissions/question_mapper.py` evaluates:
1. Folder path names (`0.90`)
2. Filenames (`0.85` / `0.70`)
3. Document headings (`0.92`)
4. Inline code/output question markers (`0.75`)
5. Cross-file references (`0.65`)
6. Question prompt keyword overlap (`<= 0.50`)

- **Confidence levels:** `HIGH`, `MEDIUM`, `UNCERTAIN`, `UNIDENTIFIED`.
- **Non-guessing policy:** Conflicting or weak signals are never guessed—`question_id` stays `None` with `NEEDS_REVIEW` / `UNRESOLVED`, surfaced for teacher resolution via `PATCH /api/v1/examinations/{exam_id}/mappings/{mapping_id}`.
