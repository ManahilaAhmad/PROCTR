# Database Design

## Technology

- **ORM:** SQLAlchemy 2.0 (`app/database/models/`)
- **Migrations:** Alembic (`alembic.ini`, `app/database/migrations/`)
- **Standalone Engine:** SQLite (`PRAGMA foreign_keys=ON`, WAL mode)
- **Future Integration Engine:** Supabase PostgreSQL (via `DATABASE_URL`)

## Normalized Entity Groups

### 1. Examinations & Questions (`app/database/models/exam.py`)
- `examinations`: Exam metadata, `proctr_exam_id`, supported languages, lifecycle status (`DRAFT`, `PAPER_UPLOADED`, `ACTIVE`, `CLOSED`, `DETECTING`, `COMPLETED`, `COMPLETED_WITH_ERRORS`, `FAILED`).
- `examination_papers`: Original `.docx`/`.pdf` paper storage key, SHA-256, extraction status, summary, errors.
- `questions`: Individual and nested (`parent_question_id`) questions, `proctr_question_id`, `question_number`, `verification_status` (`DRAFT_EXTRACTED`, `CONFIRMED`, `MANUAL`), `extraction_confidence`, `page_reference`.
- `question_base_files`: Instructor starter/base code files passed to MOSS via `-b`.

### 2. Students, Submissions & Intake (`app/database/models/submission.py`)
- `students` & `exam_participants`: Student records (`proctr_student_id`) and strict exam enrollment isolation.
- `submissions` & `submission_versions`: Logical submission per `(exam_id, student_id)` and immutable version snapshots (`version_number`, `is_finalized`, `proctr_submission_id`).
- `uploaded_files` & `extracted_archive_files`: Raw uploads and unpacked ZIP entries with SHA-256, size, support status, and rejection reasons.
- `parsed_documents`: Parsed DOCX/PDF/TXT metadata, extraction method (`docx_xml`, `pdf_text`, `ocr`, `hybrid`), and extracted text key.
- `extracted_code_blocks`: Normalized source-code artifacts with `origin_type`, `original_path`, `virtual_filename`, `detected_language`, `moss_language`, `moss_eligible`, and `exclusion_reason`.
- `extracted_outputs` & `screenshot_references`: Contextual outputs and OCR'd screenshots (never submitted to MOSS).
- `question_mappings`: Explainable mapping confidence (`HIGH`, `MEDIUM`, `UNCERTAIN`, `UNIDENTIFIED`), `status`, JSON `evidence` list, and teacher resolution metadata.
- `submission_manifests`: Canonical normalized JSON manifest per `submission_version_id`.

### 3. Detection, Evidence, Reviews & Jobs (`app/database/models/detection.py`)
- `processing_jobs` & `processing_errors`: Persistent job state machine (`QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`, `RETRYING`), idempotency keys, retry counters, and structured diagnostics.
- `moss_runs` & `moss_submission_groups`: Per-run metadata (`QUESTION_WISE` / `EXAM_WIDE`), `moss_language`, `moss_report_url`, `archived_index_key`, and anonymized `alias_map`.
- `moss_results`: Raw parsed directional MOSS percentages (`student_a_pct`, `student_b_pct`, `lines_matched`) and archived HTML frame keys.
- `student_pair_comparisons`: Aggregated exam-level pair summary (`overall_similarity_pct`, `is_system_derived_aggregate`, `aggregate_method`, `aggregate_status`).
- `question_wise_comparisons`: Question-specific MOSS comparisons linked to `pair_comparison_id`.
- `evidence_records`: Line-level matched code blocks (`line_start_a..line_end_a`, `snippet_a`, `snippet_b`, `question_a_id`, `question_b_id`) preserving cross-question provenance.
- `teacher_reviews` & `review_history`: Teacher review status (`PENDING`, `UNDER_REVIEW`, `REVIEWED`, `DECISION_RECORDED`), notes, final human decision, and immutable audit log.
