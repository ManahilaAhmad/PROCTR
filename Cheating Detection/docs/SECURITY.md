# Security & Privacy Controls

1. **No Code Execution:** Uploaded student source code is never compiled, imported, or executed.
2. **Upload Validation & Limits:** `MAX_UPLOAD_FILE_BYTES` (default 50 MB) enforced before saving; executable/binary extensions (`.exe`, `.dll`, `.class`, `.out`, `.sh`, `.bat`, `.ps1`, etc.) and files containing null bytes are blocked from code intake and flagged as unsupported.
3. **Safe ZIP Extraction (`app/submissions/archive_extractor.py`):**
   - Rejects `..` traversal, absolute POSIX/Windows paths, null bytes, and Unix symlinks inside archives.
   - Enforces `MAX_ZIP_UNCOMPRESSED_BYTES`, `MAX_ZIP_ENTRY_COUNT`, `MAX_ZIP_DEPTH`, and `MAX_ZIP_COMPRESSION_RATIO` via bounded streaming reads (Zip-bomb mitigation).
4. **Storage Containment:** `LocalStorageBackend` canonicalizes every key through `ensure_within_directory()` to prevent path escapes. Private uploads are never exposed as public static URLs.
5. **Filename Sanitization:** `sanitize_filename()` strips directory traversal and special characters while preserving extensions.
6. **Examination Isolation:** `ExamParticipant` and `exam_id` scoping prevent cross-exam submissions, queries, or comparisons.
7. **MOSS Credential & PII Protection:**
   - `./moss` and `.env` are gitignored and never exposed to the frontend or API responses.
   - Student identities are pseudonymized (`stu_001_<hash>`) before leaving the local system.
