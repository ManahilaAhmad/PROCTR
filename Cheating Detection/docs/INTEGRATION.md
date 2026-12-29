# Future PROCTR Integration Contract (`docs/INTEGRATION.md`)

Because the existing PROCTR repository is separate and was not inspected directly, this document defines the explicit integration contract between PROCTR and this MOSS Cheating Detection Module.

---

## A. Integration Architecture

```text
PROCTR React 19 UI (Vite 8)
        │  HTTPS (HMAC-SHA256 Session Cookie / Bearer)
        ▼
PROCTR Node.js / Express.js Backend (ESM + Socket.IO)
        │  Internal HTTP REST (Service-to-Service)
        ▼
MOSS FastAPI Service (This Module)
        │  Official Perl ./moss script (TCP 7690)
        ▼
Stanford MOSS Server (moss.stanford.edu)
```

- **PROCTR React Frontend** never calls the MOSS FastAPI service directly and never receives MOSS credentials.
- **PROCTR Node.js/Express Backend** acts as the authenticated gateway, forwarding verified teacher/admin actions and exam/submission payloads to the MOSS FastAPI service, and emitting Socket.IO updates to teachers when detection completes.

---

## B. Required Data from PROCTR

To operate seamlessly with PROCTR, PROCTR provides:
1. `proctr_exam_id`, `title`, `description`, `supported_languages`, `closing_date`
2. `questions[]`: `proctr_question_id`, `question_number`, `title`, `prompt_text`, `order_index`, `is_programming`, `expected_language`
3. `participants[]`: `proctr_student_id`, `student_identifier` (roll/registration number), `full_name`, `email`
4. `submissions`: `proctr_submission_id`, `proctr_student_id`, `is_finalized`, and uploaded submission files
5. Exam lifecycle event: `exam_closed` / finalization trigger

---

## C. Identifier Mapping

Every core entity preserves PROCTR's external identifier alongside its internal UUID:

| Internal Table | Internal PK | External PROCTR Column |
| :--- | :--- | :--- |
| `examinations` | `exam_<uuid>` | `proctr_exam_id` (unique) |
| `questions` | `q_<uuid>` | `proctr_question_id` |
| `students` | `stu_<uuid>` | `proctr_student_id` (unique) |
| `submissions` / `submission_versions` | `sub_<uuid>` / `subv_<uuid>` | `proctr_submission_id` |

---

## D. API Contracts (Example Request / Response Payloads)

### 1. Register / Sync Exam, Questions & Participants
`POST /api/v1/integration/proctr/exams/sync`
```json
{
  "proctr_exam_id": "proctr_exam_42",
  "title": "CS301 Operating Systems Lab",
  "supported_languages": ["c", "cc", "python"],
  "questions": [
    {
      "proctr_question_id": "proctr_q_101",
      "question_number": "1",
      "title": "Process Forking",
      "prompt_text": "Write a C program using fork()...",
      "order_index": 1,
      "is_programming": true,
      "expected_language": "c"
    }
  ],
  "participants": [
    {
      "proctr_student_id": "proctr_stu_501",
      "student_identifier": "2023-CS-01",
      "full_name": "Alice Khan"
    }
  ]
}
```
Response (`200 OK`):
```json
{
  "exam_id": "exam_...",
  "proctr_exam_id": "proctr_exam_42",
  "question_id_map": { "proctr_q_101": "q_..." },
  "student_id_map": { "proctr_stu_501": "stu_..." },
  "status": "ACTIVE"
}
```

### 2. Receive Student Submission
`POST /api/v1/integration/proctr/exams/{proctr_exam_id}/submissions` (`multipart/form-data`)
- Form fields: `proctr_student_id`, `proctr_submission_id`, `is_finalized=true`, `files[]`
- Returns `SubmissionUploadResponse` including `manifest_summary`, `requires_review`, and full `manifest`.

### 3. Close Exam & Automatically Trigger Detection
`POST /api/v1/integration/proctr/exams/{proctr_exam_id}/close-and-detect`
- Returns `ProcessingJobResponse` (`id`, `status`, `result_summary`, `error_details`).

### 4. Retrieve Detection Status, Overall, Question-Wise & Evidence
Using the mapped `exam_id` from step 1:
- `GET /api/v1/examinations/{exam_id}/detection/status`
- `GET /api/v1/examinations/{exam_id}/detection/results/overall`
- `GET /api/v1/examinations/{exam_id}/detection/results/questions/{question_id}`
- `GET /api/v1/examinations/{exam_id}/detection/comparisons/{pair_id}`

### 5. Record Teacher Review
- `POST /api/v1/examinations/{exam_id}/reviews/{pair_id}/decision`
```json
{
  "reviewer_id": "proctr_teacher_9",
  "final_decision": "NEEDS_VIVA_FOLLOWUP",
  "teacher_notes": "Matched helper function; verify authorship in viva."
}
```

---

## E. Database Migration (SQLite → Supabase PostgreSQL)

1. Provision a dedicated schema (e.g., `moss_detection`) or prefix tables inside PROCTR's Supabase PostgreSQL instance.
2. Set `DATABASE_URL=postgresql+psycopg2://<user>:<password>@<supabase-host>:5432/postgres?sslmode=require`.
3. Run `alembic upgrade head`. Because all models use standard SQLAlchemy 2.0 types (`String`, `Integer`, `Float`, `Boolean`, `DateTime(timezone=True)`, `JSON`, `Enum`), Alembic migrations target PostgreSQL with no engine-specific rewrites in application logic.

---

## F. Storage Migration (Local Filesystem → Supabase Storage)

1. Implement `SupabaseStorageBackend(StorageBackend)` in `app/storage/supabase_storage.py` implementing the exact 6 methods in `app/storage/interfaces.py`:
   - `save_bytes`, `read_bytes`, `exists`, `delete`, `materialize_to_path`, `resolve_local_path` (returning `None`).
2. `MossRunManager` already materializes files into a temporary local directory via `storage.read_bytes()` before invoking `./moss`, so switching to Supabase Storage requires **zero changes** to `MossRunManager`, `SubmissionUploadHandler`, or `DetectionOrchestrator`.
3. Store student submissions and archived MOSS HTML reports in a **private** Supabase Storage bucket accessed only via service-role credentials.

---

## G. Minimal PROCTR Node.js / Express.js Changes

1. Add a thin `mossClient.js` service module in Express (using `fetch`/`axios` to call the FastAPI base URL with an internal shared service header).
2. Hook PROCTR's existing lifecycle events:
   - On exam publish/confirm -> `POST /api/v1/integration/proctr/exams/sync`
   - On student submission finalization -> forward file streams/buffers from Supabase Storage to `POST /api/v1/integration/proctr/exams/{proctr_exam_id}/submissions`
   - On exam close -> call `POST /api/v1/integration/proctr/exams/{proctr_exam_id}/close-and-detect` and emit a Socket.IO event (`moss:detection_completed`) to connected teacher dashboards.
3. Add Express proxy routes (`/api/moss/...`) protected by PROCTR's existing teacher/admin middleware.

---

## H. PROCTR React 19 Frontend Changes

Add a new **Similarity & Integrity** tab inside PROCTR's existing Teacher Exam View (keeping plain CSS to match PROCTR):
1. `DetectionOverviewPanel`: Displays job status, MOSS run history, failed job retry button, and pending review count.
2. `OverallSimilarityTable`: Displays student pairs, `overall_similarity_pct` (with the mandatory `"System-derived aggregate"` badge), `max_reported_moss_pct`, and review status.
3. `QuestionWiseSimilarityView`: Filterable per-question MOSS percentages and matched lines.
4. `PairComparisonEvidenceView`: Side-by-side code diff viewer showing `snippet_a`, `snippet_b`, line numbers, original file provenance, cross-question tags, and archived MOSS HTML report viewer.
5. `SubmissionUnderstandingDrawer`: Displays normalized `SubmissionManifest` and unresolved mapping resolution controls.
6. `TeacherReviewForm`: Updates `UNDER_REVIEW` / `REVIEWED` / `DECISION_RECORDED`, saves teacher notes, and renders `ReviewHistory`.

---

## I. Authentication Strategy

- **Standalone Mode:** No auth barrier, enabling frictionless local development and testing.
- **PROCTR Integrated Mode:** Do **not** add a competing user login system to FastAPI. Instead:
  1. PROCTR Express validates the user's existing `bcryptjs` + HMAC-SHA256 session cookie/Bearer token and enforces teacher/examiner RBAC.
  2. Express calls FastAPI over a private network / Docker internal network with an `X-PROCTR-Service-Token` (HMAC or shared secret) + verified `X-PROCTR-Actor-Id` header for audit logging (`reviewer_id`, `actor_id`).
