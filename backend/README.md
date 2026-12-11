# PROCTR backend

New student submission files and reports are stored in Supabase Storage.
PostgreSQL stores file metadata and the Supabase bucket/object path in
`student_submission.submission_manifest`. The backend can still read legacy
Cloudinary manifests while any old references remain. Student and teacher
dashboards use the same authenticated submission APIs.

Configure these required variables in `backend/.env`:

- `DATABASE_URL`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`

Cloudinary credentials are optional and are needed only while legacy manifests
still point to Cloudinary. They are not used for new uploads.

Run `npm install` and `npm start` from `backend`. At startup, the backend adds the
nullable JSONB `submission_manifest` column if it does not exist. The database
account must be able to alter `student_submission`; existing rows are preserved.

New submissions have no local disk fallback. Supabase Storage errors return a failed
submission response and preserve the previous submission. The desktop's local
`Submissions` directory is still the student's editable working folder; its
contents are uploaded when they submit. Browser localStorage is not used to
store submitted work.

Uploads use the server-side Supabase Storage API and authenticated file access,
preserving source code, documents, binary files, and relative folder names.
Storage credentials stay on the backend. Empty files are represented by
zero-byte metadata and download as empty files without a storage upload.

A submission supports up to 500 files, 10 MB per file, and 40 MB total decoded
file content. The desktop JSON request limit allows for base64 encoding.

Legacy migration commands are not part of normal startup. `migrate:submissions`
is retained only for installations that still have original submission folders
on disk and need the older local-to-Cloudinary recovery path. For the current
Cloudinary-to-Supabase migration, run this from `backend`:

```sh
npm run migrate:cloudinary-to-supabase
```

The Cloudinary-to-Supabase migration copies and verifies referenced files before
updating database pointers. Re-running is safe for already-migrated records.
Keep Cloudinary credentials only if database or manifest references still point
to Cloudinary; new submissions use Supabase Storage.

Run the backend tests with a Node.js version supporting module mocks:

```sh
npm test
```

One-off maintenance scripts (seeding, migrations, admin creation) live in
`scripts/` and are run through the npm scripts in `package.json`, for example
`npm run seed` or `npm run create-admin`.
# Programming exam checking

Teachers check programming exams from the website (**Programming Exam Checking**)
or the desktop app (**Exam Checking**). Both use the `/api/exam-checking` endpoints
in this server. Grading is test-case based: each question has hidden stdin/stdout
test cases, and the student's code is compiled and run against them on a
[Judge0](https://judge0.com) server (`JUDGE0_*` settings). Teachers can
switch on AI-assisted checking per exam for questions tests can't check (uses the
`GEMINI_*` / `OLLAMA_*` settings). The engine lives in `examChecking/`; see
`../Docs/exam_checking.md` for setup and the grading rules.
