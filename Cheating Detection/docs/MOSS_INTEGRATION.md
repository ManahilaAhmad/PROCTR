# Stanford MOSS Integration

## Official Mechanism Used

This module integrates with **Stanford MOSS** (`moss.stanford.edu:7690`) exclusively through the **official Stanford MOSS Perl submission script** (`./moss`), executed via `OfficialMossScriptClient` (`app/moss/client.py`).

- **No simulated/fake MOSS replacement** is used in production.
- On Windows, the module auto-resolves Perl (e.g., `C:\Program Files\Git\usr\bin\perl.exe` or `PERL_EXECUTABLE` in `.env`).

## Official MOSS Capabilities & Constraints

1. **Supported Languages (`-l`):**
   `c`, `cc` (C++), `java`, `ml`, `pascal`, `ada`, `lisp`, `scheme`, `haskell`, `fortran`, `ascii`, `vhdl`, `perl`, `matlab`, `python`, `mips`, `prolog`, `spice`, `vb`, `csharp`, `modula2`, `a8086`, `javascript`, `plsql`, `verilog`.
   Languages outside this list (e.g., TypeScript, Go, Rust) are flagged `moss_eligible = false` with an explicit explanation and are not mislabeled.
2. **One Language Per Run:** Multi-language exams automatically split into language-specific MOSS runs.
3. **Directory Mode (`-d`):** Enabled for every run (`stu_<alias>/q_<id>/<file>`), ensuring multi-file submissions per student/question are grouped as one program while preserving per-file and per-question provenance.
4. **Base Code (`-b`):** Instructor starter/base files (`QuestionBaseFile`) matching the run's language are staged and passed via `-b` so MOSS excludes starter boilerplate from similarity matches.
5. **14-Day Report Retention:** Stanford deletes online MOSS reports after 14 days. `app/moss/report_retriever.py` immediately downloads and archives `index.html` and all `matchX*.html` frames into `StorageBackend` and parses line-level evidence into `evidence_records`.
6. **Two Directional Percentages:** MOSS reports `student_a_pct` and `student_b_pct` (plus `lines_matched`), not a single symmetric number, because submission lengths differ. Both values are stored verbatim.
7. **Privacy & External Transmission:**
   - Before invoking `./moss`, `stage_moss_submission()` pseudonymizes student identities into opaque directory names (`stu_001_<hash>`) and maps them back only inside the local database.
   - Only eligible source code (never PDFs, DOCX files, outputs, screenshots, or student names/emails) is transmitted.
   - Controlled by `MOSS_TRANSMISSION_APPROVED=true` in `.env` so institutional approval can be enforced before enabling external transmission.
8. **Multi-Version Handling:** Only finalized latest submission versions per student are compared in inter-student runs, and `MossRunManager` explicitly suppresses any same-student pairs (`student_a_id == student_b_id`).
