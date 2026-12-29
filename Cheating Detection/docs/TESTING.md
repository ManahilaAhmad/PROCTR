# Testing Strategy & Verification Guide

## Running Tests

### Run all automated offline tests (excluding live external Stanford MOSS calls)
```bash
python -m pytest -m "not live_moss" -v
```

### Run live Stanford MOSS integration test
Requires the authentic `./moss` script in the workspace root and outbound TCP access to `moss.stanford.edu:7690`:
```bash
python -m pytest -m live_moss -v
```

### Run security tests only
```bash
python -m pytest -m security -v
```

## Test Coverage Breakdown

- **Unit Tests (`tests/unit/`):**
  - `test_foundation.py`: `/health` endpoint, local storage containment.
  - `test_exam_paper_processing.py`: DOCX headings, ordinary numbering, tables, nested subquestions (`1(a)`, `1(b)`), selectable PDF, scanned PDF via RapidOCR, malformed DOCX/PDF errors.
  - `test_moss_parser_and_aggregator.py`: Stanford MOSS `index.html` and `matchX*.html` frame parsing, system-derived aggregate labeling, incompatible multi-language `UNAVAILABLE` handling.
- **Submission Scenarios (`tests/integration/test_submission_scenarios.py`):**
  - Tests all six Scenarios (**A–F**) plus unresolved `UNIDENTIFIED` handling and teacher manual mapping confirmation.
- **Security Tests (`tests/security/test_security.py`):**
  - Zip-Slip (`../`, absolute POSIX/Windows paths), Zip bombs (uncompressed size, ratio, entry count), malformed ZIPs, blocked executables (`.exe`), filename sanitization, and cross-exam isolation.
- **End-to-End Tests (`tests/end_to_end/test_full_pipeline.py`):**
  - Full pipeline with mocked MOSS execution/HTTP transport (explicitly separated from `@pytest.mark.live_moss`) verifying exam creation, paper extraction, question confirmation, base code, multi-version submissions, automatic detection, archived MOSS report serving, teacher review + audit trail, and restart job recovery.
- **Live MOSS Test (`tests/integration/test_moss_live.py`):**
  - Marked `@pytest.mark.live_moss`; executes `./moss` against `moss.stanford.edu:7690` with controlled sample Python programs and verifies real report retrieval and HTML parsing.
