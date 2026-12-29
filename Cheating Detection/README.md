# PROCTR – Intelligent MOSS-Based Cheating Detection Module

A standalone, modular, and integration-ready **Stanford MOSS Cheating Detection Module** built for **PROCTR: Secure Lab Exam Management System**.

> **Important Principle:** This module surfaces traceable similarity evidence and side-by-side code comparisons. It never imposes arbitrary similarity thresholds and never automatically declares a student guilty of cheating—the final decision always belongs to the teacher.

---

## Key Features

- **Examination Paper Understanding (`.docx`, `.pdf`, Scanned PDFs):** Extracts ordered questions and nested subquestions (`Q1`, `Question 1(a)`, `Problem 1`, tables, headings) with offline RapidOCR fallback for scanned PDFs and a mandatory teacher verification/confirmation workflow.
- **Intelligent Multi-Format Submission Processing (Scenarios A–F):** Handles single all-in-one `.docx` files, per-question `.docx` files, separate `Outputs.docx` + source files, structured `.zip` folders, mixed archives with screenshots/PDFs, and irregular multi-file uploads.
- **Multi-Signal Question Mapping & Canonical Manifests:** Uses folder paths, filenames, document headings, inline markers, cross-file references, and keyword overlap with explicit confidence levels (`HIGH`, `MEDIUM`, `UNCERTAIN`, `UNIDENTIFIED`). Never guesses ambiguous mappings.
- **Authentic Stanford MOSS Integration:** Invokes the official Stanford MOSS Perl submission script (`./moss`), uses `-d` directory grouping and `-b` base/starter code exclusion, pseudonymizes student PII before transmission, and immediately archives HTML reports locally so evidence survives beyond MOSS's 14-day retention window.
- **Both Comparison Modes:** Supports **Question-Wise** and **Entire-Examination** MOSS runs with cross-question evidence traceability and honest system-derived aggregate labeling.
- **Teacher Review & Audit Trail:** Complete review workflow (`PENDING`, `UNDER_REVIEW`, `REVIEWED`, `DECISION_RECORDED`) with notes, final human decision, and immutable `review_history`.
- **Integration-Ready Architecture:** Clean SQLAlchemy repositories (`SQLite` → `Supabase PostgreSQL`), `StorageBackend` abstraction (`LocalStorage` → `Supabase Storage`), and `/api/v1/integration/proctr/*` endpoints preserving `proctr_*` IDs.

---

## Technology Stack

- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic v2
- **Database & Migrations:** SQLAlchemy 2.0, Alembic, SQLite (standalone) / PostgreSQL (PROCTR)
- **Document & OCR Processing:** `python-docx`, `PyMuPDF`, `rapidocr-onnxruntime`, `Pillow`
- **MOSS Integration:** Official Stanford MOSS Perl script (`./moss`) + `httpx` + `BeautifulSoup4`
- **Testing:** Pytest

---

## Prerequisites & Installation

1. **Python 3.11+** (verified on Python 3.12.6)
2. **Perl** (for running the official Stanford `./moss` script; on Windows, Git for Windows `C:\Program Files\Git\usr\bin\perl.exe` or Cygwin Perl is auto-detected)
3. **Official Stanford MOSS Script:** Place your registered official script at `./moss` in the repository root (ignored by `.gitignore`).

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and adjust settings if needed:
```bash
copy .env.example .env
```

---

## Running the Server & Standalone Dashboard

```bash
uvicorn app.main:app --reload --port 8000
```

- **Standalone Test Dashboard:** `http://localhost:8000/`
- **Interactive OpenAPI / Swagger Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

---

## Running Tests

Run the full automated offline test suite (unit, scenarios A–F, security, and mocked E2E):
```bash
python -m pytest -m "not live_moss" -v
```

Run the live Stanford MOSS verification test (requires `./moss` in workspace root and internet access to `moss.stanford.edu:7690`):
```bash
python -m pytest -m live_moss -v
```

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Database Schema](docs/DATABASE.md)
- [Stanford MOSS Integration](docs/MOSS_INTEGRATION.md)
- [Submission Processing & Mapping](docs/SUBMISSION_PROCESSING.md)
- [Security & Privacy](docs/SECURITY.md)
- [Testing Guide](docs/TESTING.md)
- [Future PROCTR Integration Contract](docs/INTEGRATION.md)

---

## Known Limitations

- Stanford MOSS supports only its built-in `@languages` list (`c`, `cc`, `java`, `python`, `csharp`, `javascript`, etc.); unsupported languages (e.g., Go, Rust, TypeScript) are flagged and excluded from MOSS runs.
- Stanford MOSS enforces ~100 submissions/day per user ID and purges online reports after 14 days (mitigated by local archival).
- Completely unstructured student files lacking filenames, headings, folders, or markers remain `UNIDENTIFIED` for teacher resolution rather than being guessed.
- Similarity percentages reflect structural token overlap, not proof of misconduct; shared starter code or common algorithms can produce high similarity naturally.
