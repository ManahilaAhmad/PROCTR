# Architecture – PROCTR MOSS Cheating Detection Module

## Overview

The **PROCTR MOSS Cheating Detection Module** is a standalone, integration-ready FastAPI service designed to detect suspicious source-code similarities across programming examination submissions using **Stanford MOSS**, while keeping final academic judgment strictly with the teacher.

## Layered Design

```text
Standalone Test UI / Future PROCTR Node.js Backend
                       │
                       ▼
           FastAPI REST API (/api/v1)
                       │
      ┌────────────────┼────────────────┐
      ▼                ▼                ▼
Exam Paper        Submission &      Detection &
Processing        Mapping Engine    Review Engine
      │                │                │
      ▼                ▼                ▼
 Repository & Storage Abstractions + Official MOSS Script Adapter
      │                │                │
   SQLite           Local FS      ./moss (Perl) -> moss.stanford.edu:7690
(→ Supabase PG)  (→ Supabase S3)
```

## Key Architectural Guarantees

1. **Zero Rebuild of PROCTR:** User management, exam scheduling, lab desktop lock-down, and AI exam grading remain exclusively in PROCTR.
2. **Abstraction Layers:**
   - Database access is encapsulated inside `app/database/repositories/` over SQLAlchemy 2.0 + Alembic migrations.
   - File persistence is encapsulated behind `app/storage/interfaces.py` (`StorageBackend`), implemented by `LocalStorageBackend` (`app/storage/local_storage.py`).
   - Detection logic (`app/detection/`) and submission normalization (`app/submissions/`) do not depend on FastAPI routes or SQLite specifics.
3. **Examination Isolation:** All queries, storage keys, and MOSS runs are strictly scoped to `exam_id` and `ExamParticipant` enrollment.
4. **Immutable Originals & Full Provenance:** Original uploaded files are never overwritten; every extracted code block, output, screenshot, question mapping, MOSS match, and teacher review links back to its original upload.
5. **Human-in-the-Loop Decisions:** No arbitrary cheating threshold exists. Machine-generated evidence and teacher decisions are strictly separated.
