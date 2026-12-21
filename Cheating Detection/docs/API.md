# REST API Reference

Interactive Swagger/OpenAPI documentation is available at `/docs` and ReDoc at `/redoc` when the FastAPI server is running.

## Health & Standalone UI
- `GET /health` – Checks SQLite/DB connectivity, storage root, OCR engine, `moss` script presence, and Perl availability.
- `GET /` and `GET /dashboard` – Lightweight standalone HTML/JS test dashboard.

## Examinations (`/api/v1/examinations`)
- `POST /api/v1/examinations` – Create an isolated examination.
- `GET /api/v1/examinations` – List examinations with question/participant/submission/failed-job counts.
- `GET /api/v1/examinations/{exam_id}` – Retrieve full exam details, questions, and papers.
- `PATCH /api/v1/examinations/{exam_id}` – Update metadata or status.
- `POST /api/v1/examinations/{exam_id}/paper` – Upload `.docx`/`.pdf` exam paper, extract questions/subquestions (with OCR fallback for scanned PDFs).
- `GET /api/v1/examinations/{exam_id}/questions` – List extracted/confirmed questions.
- `PUT /api/v1/examinations/{exam_id}/questions/confirm` – Teacher edits, adds, removes, and confirms questions (`activate_exam=true` activates the exam).
- `POST /api/v1/examinations/{exam_id}/base-files` – Upload starter/base code (`-b` in MOSS).
- `POST /api/v1/examinations/{exam_id}/close` – Close the exam and automatically launch persistent question-wise + exam-wide MOSS detection.

## Submissions & Mappings (`/api/v1/examinations/{exam_id}`)
- `POST /participants` / `GET /participants` – Enroll or list exam participants.
- `POST /submissions` – Multipart upload accepting single/multiple files, ZIPs, DOCX, PDF, TXT, source files, and screenshots.
- `GET /submissions` / `GET /submissions/{submission_id}` – Inspect submissions and versions.
- `GET /submissions/{submission_id}/versions/{version_id}/manifest` – Retrieve normalized `SubmissionManifest`.
- `GET /submissions/{submission_id}/versions/{version_id}/mappings` – Inspect question mappings and evidence signals.
- `PATCH /mappings/{mapping_id}` – Teacher resolves `UNCERTAIN`/`UNIDENTIFIED` mappings.

## Detection & Evidence (`/api/v1/examinations/{exam_id}/detection`)
- `POST /run` – Authorized manual detection trigger/recovery.
- `GET /status` – Current detection status, job summary, and recent errors.
- `GET /jobs` / `POST /jobs/{job_id}/retry` – Inspect and safely retry failed jobs.
- `GET /moss-runs` – List MOSS runs (`QUESTION_WISE` / `EXAM_WIDE`).
- `GET /moss-runs/{moss_run_id}/archived-report` – View locally archived MOSS HTML report.
- `GET /results/overall` – Student-pair overview (system-derived aggregate explicitly labeled).
- `GET /results/questions` / `GET /results/questions/{question_id}` – Question-wise MOSS metrics.
- `GET /comparisons/{pair_id}` – Full side-by-side matched code snippets, line numbers, provenance, and review status.
- `GET /report` – Student-by-student similarity summary and factual pairwise reasoning JSON.
- `GET /report/download?format=pdf|docx|html` – Downloadable teacher record report in PDF, Word (`.docx`), or print-ready HTML.

## Teacher Reviews (`/api/v1/examinations/{exam_id}/reviews`)
- `GET /pending` – List pending/under-review comparisons.
- `GET /{pair_id}` – Fetch current review record.
- `PATCH /{pair_id}` – Update status (`UNDER_REVIEW`, `REVIEWED`) or teacher notes.
- `POST /{pair_id}/decision` – Record final human decision (`DECISION_RECORDED`) with timestamp and actor.
- `GET /{pair_id}/history` – Immutable review audit history.

## PROCTR Integration (`/api/v1/integration/proctr`)
- `POST /exams/sync` – Idempotently sync exam, questions, and participants using `proctr_*` IDs.
- `POST /exams/{proctr_exam_id}/submissions` – Ingest submission by external PROCTR IDs.
- `POST /exams/{proctr_exam_id}/close-and-detect` – Trigger automatic detection on exam close.
