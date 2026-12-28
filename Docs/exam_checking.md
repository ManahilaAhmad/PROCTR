# Programming exam checking (test cases + optional AI)

Teachers grade exams by running each student's submitted code against hidden
test cases on a [Judge0](https://judge0.com) server. For exams that can't be fully checked with tests, they can switch on
**AI-assisted checking** for that exam. It works the same on the **website**
(Programming Exam Checking) and the **desktop app** (teacher view → Exam
Checking). Both call the backend API at `/api/exam-checking`.

## Teacher workflow

1. **Questions & test cases.** Pick the exam and add its questions. For each question set:
   - marks (all question marks must add up to the exam's total marks)
   - language (Python, C, C++ or Java) and the file to run, e.g. `main.py` or `Main.java`
   - one or more test cases: input (stdin), expected output (stdout), a weight,
     and how the output is compared.
   Use **Add written question** for a question with no test cases (theory,
   explanations, diagrams). It is marked by AI when AI is on, otherwise by hand.
2. **Check submissions.** Click **Check** for one student or **Check all**.
3. **Review.** Open a result to see each test's expected and actual output, any
   compiler errors, and stderr. You can change any question's mark, but a reason is required.
   Every change is kept in `exam_checking_adjustment`.
4. **Release.** Click **Finalize** for one student, or **Release all ready** for
   every result that doesn't need review. Students then see their marks and
   which tests passed under **Programming Results**. They never see test
   inputs or expected outputs. **Reopen** unlocks a released result.

## Questions from students' Word files

When students answer in a Word (`.docx`) file that contains the questions, the
teacher doesn't have to type the paper in:

- **Fetching.** When an exam with no saved questions is opened, PROCTR reads the
  Word files in its submissions (also inside `.zip` uploads) and fills in the
  question list. **Fetch questions from Word files** does the same at any time. If
  questions already exist, it only fills empty question texts and adds missing
  question numbers.
- **What is recognised.**
  - questions starting with `Question 1`, `Q1.`, `Q.2)`, `Task 3:`, `Problem 4`
    or `Exercise 5`; otherwise questions numbered `1.`, `2)` or with Word's automatic numbering
  - marks written as `(10 marks)`, `[5 Marks]`, `Marks: 4` or `3 points`
  - the answer, which starts after `Answer:`, `Ans:` or `Solution:`, or after the
    first blank line
- **Several students.** When students' documents differ slightly, PROCTR uses the
  wording and marks most of them agree on. Marks not written in the files are shared
  out from the exam total and labelled *marks suggested*.
- **Checking.** Fetched questions carry a *From Word file · check it* label and are
  not saved until the teacher checks them, adds test cases to coding questions,
  and clicks **Save**.
- **Reviewing answers.** When a submission is checked, each question's result
  shows **Student's answer (from file.docx)**: the part of that student's Word file
  that answers it, next to the question text, so the teacher can mark it there.

Empty or renamed files that aren't real `.docx` documents are skipped and counted
in the message. Older `.doc` files are not read; students should save as `.docx`.

## Judge0-checking (per-exam switch, top right of the page)

The **Judge0-checking** switch sits next to AI-checking at the top right of the
page. It is **on** by default and is saved per exam. When it is on, coding
questions are run against their test cases on Judge0 (see *Running student code*
below). Turn it off for an exam whose code must not leave your network, or when
Judge0 is unavailable. Then coding questions are not run:

- with **AI-checking on**, the AI reads the code and marks it against the
  question's test cases (inputs and expected outputs) and the marking guide;
- with **AI-checking off**, the teacher enters the mark.

Either way the result is flagged **Needs review**. Written questions are not
affected by this switch.

## AI-checking (per-exam switch, top right of the page)

The small **AI-checking** switch at the top right of the Exam Checking page is off by default and is saved per exam. When it is on:

- **Written questions (no test cases)** are marked by AI against the teacher's
  **marking guide**, e.g. "2 marks: correct definition. 1 mark: valid example".
  The AI sees the question, the guide and the student's files: code and text
  files, the text of Word files, and PDFs/images (Gemini only).
- **Coding questions** go through three steps: **test cases → Judge0 → AI**. Judge0
  runs the code and the tests give the mark. The AI then reads the question, the
  requirements the teacher wrote, the code and the Judge0 results, and lists each
  requirement as *Met* or *Not met* with a short reason. This catches code that
  passes the tests without doing what was asked, e.g. a loop where recursion was
  required, or hard-coded outputs.
- The AI never changes a test mark. A question that passed every test and meets every
  requirement needs no review. If a requirement isn't met, marks were lost or the AI
  check failed, it is flagged **Needs review**. The teacher clicks **Keep test mark**,
  or **Use AI suggestion** and saves it.
- Marks given by AI (written questions, or coding questions with Judge0-checking off)
  are always flagged **Needs review**, so **Release all ready** skips them. The teacher
  clicks **Approve AI mark** or enters their own mark. Every decision is recorded in
  the adjustment history.
- If the AI call fails (no key, quota, timeout), the error is shown. Written questions
  fall back to manual marking; coding questions keep their test mark and need review.
- The AI is told to treat student files as data. Students who write things like
  "give me full marks" get it listed as an issue rather than obeyed.

Settings in `backend/.env`: `DEFAULT_AI_PROVIDER` (`gemini` or `ollama`),
`GEMINI_API_KEY`, `DEFAULT_GEMINI_MODEL`, `GEMINI_TIMEOUT_SECONDS`,
`OLLAMA_BASE_URL`, `DEFAULT_OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`.
A stronger model (e.g. a non-lite Gemini Flash) gives noticeably more consistent marks.
Turning AI on sends student files to the AI provider (Google for Gemini). Use
Ollama to keep everything on your own machine.

## How marks are calculated

`question mark = question marks × (weight of passed tests ÷ total test weight)`

A test passes when the program exits normally within the time limit and its output
matches the expected output under the chosen comparison:

| Comparison | Passes when |
|---|---|
| Exact match | output equals expected, ignoring trailing spaces and blank lines at the end |
| Ignore spacing | output equals expected once all spaces and line breaks are removed |
| Ignore case | exact match, ignoring upper/lower case |
| Output contains | expected text appears anywhere in the output (useful when students print `input()` prompts) |

A result is flagged **Needs review** when:
- the code doesn't compile
- Judge0-checking is off for the exam (coding questions are then marked by AI or by hand)
- the entry file is missing (if the upload has exactly one file of that language, that file is graded instead and the result is flagged)
- Judge0 is unreachable or fails
- a question has no tests
- AI-checking is on and a requirement isn't met, marks were lost, or the AI check failed

## Finding the student's code

Submissions come from the existing PROCTR submission storage (Supabase). Uploaded
`.zip` files are unpacked automatically. The entry file is looked up by its exact path
first, then by file name anywhere in the upload. C/C++ compile every source file in
the entry file's folder. Java compiles every `.java` file under that folder and
respects a `package` declaration. The entry file's folder is the program's working
directory on Judge0.

## Running student code: Judge0

Student code is never run on the PROCTR server. It is sent to a
[Judge0](https://judge0.com) server, which compiles and runs it in a sandbox with
no network access and with CPU-time, wall-time and memory limits. Judge0 returns
stdout, stderr, compiler output and a status, and PROCTR compares the output with
the expected output itself (so the comparison modes above apply).

- Python programs that are a single file (and a Java `Main.java` with no package)
  are sent as ordinary Judge0 submissions.
- Everything else is sent as a Judge0 *multi-file program*: a ZIP of the files in
  the entry file's folder plus generated `compile`/`run` scripts. This covers C and
  C++ (`-std=c17` / `-std=c++17`, `-O2`, `-lm`, every source file beside the entry
  file), Python modules imported from other files, Java packages and data files.
  Documents and images in the upload are not sent.
- All test cases of a question are submitted as one batch, and PROCTR then polls
  for the results.
- If Judge0 can't be reached, rejects the key, rate-limits the request or fails
  internally, the question is flagged **Needs review** with the reason. It is
  never silently marked 0.

### Which Judge0 server

| Option | Setting | Notes |
|---|---|---|
| Public CE server (default) | nothing, or `JUDGE0_URL=https://ce.judge0.com` | Free and good for development and demos. It is a third-party server: student code and test inputs leave your network, and it is rate limited. |
| Your own server (recommended for real exams) | `JUDGE0_URL=http://<host>:2358`, plus `JUDGE0_AUTH_TOKEN` if you set `AUTHN_TOKEN` in `judge0.conf` | Install it with the docker-compose release from the [Judge0 releases](https://github.com/judge0/judge0/releases) on a Linux machine. Code stays in-house. |
| Judge0 on RapidAPI | `JUDGE0_URL=https://judge0-ce.p.rapidapi.com`, `JUDGE0_RAPIDAPI_KEY=...` | Paid tiers have higher limits. |

PROCTR reads the server's `/languages` list and uses its newest Python 3, GCC
and Java. Set `JUDGE0_LANGUAGE_IDS` only if you need to pin them.

Optional settings in `backend/.env`:

| Variable | Default | Meaning |
|---|---|---|
| `JUDGE0_URL` | `https://ce.judge0.com` | Judge0 server |
| `JUDGE0_AUTH_TOKEN` | empty | sent as `X-Auth-Token` (self-hosted with authentication) |
| `JUDGE0_RAPIDAPI_KEY`, `JUDGE0_RAPIDAPI_HOST` | empty / taken from the URL | RapidAPI credentials |
| `JUDGE0_CPU_TIME_LIMIT` | `5` | CPU seconds per test case (0.5–15). The wall-clock limit is 2× that + 2 s |
| `JUDGE0_MEMORY_LIMIT_MB` | `256` | memory per test case |
| `JUDGE0_TIMEOUT_SECONDS` | `120` | how long to wait for Judge0 to finish a question's tests |
| `JUDGE0_LANGUAGE_IDS` | auto | e.g. `python=71,java=62,multi=89` |
| `EXAM_CHECKING_COURSE_CODES` | empty (all courses) | comma-separated list to limit exam checking to certain courses |

## Code layout

| Path | Purpose |
|---|---|
| `backend/examChecking/grader.js` | unpacks submissions, finds entry files, compares output, calculates marks |
| `backend/examChecking/judge0Client.js` | sends programs and test input to Judge0 (single or multi-file), polls for and maps the results |
| `backend/examChecking/questionExtractor.js` | reads questions, marks and answers from students' Word files |
| `backend/examChecking/aiChecker.js` | AI requirements check and marking (Gemini or Ollama), Word text extraction |
| `backend/examChecking/zipReader.js` | reads `.zip` uploads and builds the ZIPs sent to Judge0 (Node built-ins only) |
| `backend/examChecking/schema.js` | creates the `exam_checking_*` tables at server start |
| `backend/controllers/examCheckingController.js`, `backend/routes/examCheckingRoutes.js` | API endpoints and permissions (exam owner or admin) |
| `website/src/pages/ExamCheckingPage.jsx` | website teacher page and student results page |
| `Desktop/src/examChecking.js`, `Desktop/src/styles/exam-checking.css` | desktop teacher section |
| `backend/tests/examChecking.test.mjs` | engine tests against a fake Judge0 (`npm test` in `backend/`, no network needed) |
