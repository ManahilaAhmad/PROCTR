"""Unit tests for MOSS HTML report parsing and defensible similarity aggregation."""

from __future__ import annotations

from app.detection.similarity_aggregator import compute_overall_pair_similarity
from app.moss.report_parser import parse_moss_index_html, parse_moss_match_frames

SAMPLE_INDEX_HTML = """
<html><body><table>
<tr><th>File 1</th><th>File 2</th><th>Lines Matched</th></tr>
<tr>
  <td><a href="match0.html">stu_001_aaaa/ (84%)</a></td>
  <td><a href="match0.html">stu_002_bbbb/ (72%)</a></td>
  <td align="right">41</td>
</tr>
</table></body></html>
"""

SAMPLE_TOP_HTML = """
<html><body><table>
<tr><th>stu_001_aaaa/q1/sol.py (84%)</th><th></th><th>stu_002_bbbb/q1/sol.py (72%)</th><th></th></tr>
<tr>
  <td><a href="match0-0.html#0">1-18</a></td><td></td>
  <td><a href="match0-1.html#0">1-18</a></td><td></td>
</tr>
</table></body></html>
"""

SAMPLE_LEFT_HTML = """
<html><body><pre>
<a name="0"></a><font color="#FF0000">def solve(arr):
    total = 0
    for x in arr:
        total += x
    return total</font>
</pre></body></html>
"""

SAMPLE_RIGHT_HTML = """
<html><body><pre>
<a name="0"></a><font color="#FF0000">def solve(nums):
    acc = 0
    for n in nums:
        acc += n
    return acc</font>
</pre></body></html>
"""


def test_parse_moss_index_and_frames() -> None:
    pairs = parse_moss_index_html(SAMPLE_INDEX_HTML)
    assert len(pairs) == 1
    p = pairs[0]
    assert p.alias_a == "stu_001_aaaa"
    assert p.alias_b == "stu_002_bbbb"
    assert p.pct_a == 84.0
    assert p.pct_b == 72.0
    assert p.lines_matched == 41

    blocks = parse_moss_match_frames(
        top_html=SAMPLE_TOP_HTML,
        left_html=SAMPLE_LEFT_HTML,
        right_html=SAMPLE_RIGHT_HTML,
        fallback_label_a=p.raw_label_a,
        fallback_label_b=p.raw_label_b,
    )
    assert len(blocks) == 1
    assert blocks[0].line_start_a == 1
    assert blocks[0].line_end_a == 18
    assert "def solve(arr)" in blocks[0].snippet_a
    assert "def solve(nums)" in blocks[0].snippet_b


def test_aggregation_explicitly_labeled_and_honest() -> None:
    single = compute_overall_pair_similarity(
        exam_wide_results=[("python", 80.0, 60.0, 30)],
        question_wise_results=[],
    )
    assert single.overall_similarity_pct == 70.0
    assert single.is_system_derived_aggregate is True
    assert "System-derived aggregate" in single.aggregate_method

    incompatible = compute_overall_pair_similarity(
        exam_wide_results=[],
        question_wise_results=[
            ("python", 90.0, 85.0, 20),
            ("cc", 50.0, 40.0, 15),
        ],
    )
    assert incompatible.aggregate_status == "UNAVAILABLE"
    assert incompatible.overall_similarity_pct is None
    assert incompatible.max_reported_moss_pct == 90.0


def test_parse_real_stanford_moss_unclosed_td_html() -> None:
    # Real Stanford MOSS CGI output omits </TD> and </TR> closing tags
    real_index = (
        "<HTML><BODY><TABLE>\n"
        "<TR><TH>File 1<TH>File 2<TH>Lines Matched\n"
        '<TR><TD><A HREF="http://moss.stanford.edu/results/3/5500580885886/match0.html">'
        "stu_001_c68a46e0/q_q_8793988c81/ (33%)</A>\n"
        '    <TD><A HREF="http://moss.stanford.edu/results/3/5500580885886/match0.html">'
        "stu_002_310dc888/q_q_8793988c81/ (46%)</A>\n"
        "<TD ALIGN=right>28\n"
        "</TABLE></BODY></HTML>"
    )
    pairs = parse_moss_index_html(real_index)
    assert len(pairs) == 1
    assert pairs[0].alias_a == "stu_001_c68a46e0"
    assert pairs[0].alias_b == "stu_002_310dc888"
    assert pairs[0].pct_a == 33.0
    assert pairs[0].pct_b == 46.0
    assert pairs[0].lines_matched == 28


def test_numbered_and_part_headings_map_to_questions() -> None:
    from app.database.models.exam import Question
    from app.submissions.question_mapper import map_artifact_to_question

    questions = [
        Question(id="q1", exam_id="e1", question_number="1", title="Bubble Sort", prompt_text="Sort integers"),
        Question(id="q2", exam_id="e1", question_number="2", title="Binary Search", prompt_text="Search sorted array"),
        Question(id="q3", exam_id="e1", question_number="3", title="Linked List", prompt_text="Insert at end"),
    ]
    d1 = map_artifact_to_question(
        original_path="Student_2.docx",
        context_heading="1) Sorting solution",
        content_text="for(int i=0;i<n;i++){}",
        questions=questions,
    )
    assert d1.question_id == "q1"

    d2 = map_artifact_to_question(
        original_path="Student_3.docx",
        context_heading="Part B — Search problem",
        content_text="int mid = (l+r)/2;",
        questions=questions,
    )
    assert d2.question_id == "q2"


def test_cpp_snippet_language_detection_and_multi_question_filename() -> None:
    from app.database.models.enums import MappingConfidence, MappingStatus
    from app.database.models.exam import Question
    from app.submissions.language_detector import detect_language
    from app.submissions.question_mapper import map_artifact_to_question

    # Standalone binary search & linked list C++ snippets without #include
    bsearch = (
        "int binarySearch(int arr[], int n, int target) {\n"
        "    int low = 0, high = n - 1;\n"
        "    while (low <= high) { int mid = (low + high) / 2; if (arr[mid] == target) return mid; }\n"
        "    return -1;\n"
        "}"
    )
    ll = (
        "struct Node { int data; Node* next; Node(int v) : data(v), next(nullptr) {} };\n"
        "class LinkedList { Node* head = nullptr; public: void add(int v) {} };"
    )
    assert detect_language("block2.txt", bsearch).moss_language == "cc"
    assert detect_language("block3.txt", ll).moss_language == "cc"

    # Multi-question filename Q1_Q2_Answers.docx should defer to block's explicit heading
    questions = [
        Question(id="q1", exam_id="e1", question_number="1", title="Sorting", prompt_text="Sort"),
        Question(id="q2", exam_id="e1", question_number="2", title="Search", prompt_text="Search"),
    ]
    d = map_artifact_to_question(
        original_path="Student_4/Q1_Q2_Answers.docx",
        context_heading="Q1 – Sorting solution",
        content_text="void sortNumbers(int data[], int n) {}",
        questions=questions,
    )
    assert d.question_id == "q1"
    assert d.confidence == MappingConfidence.HIGH
    assert d.status == MappingStatus.AUTO_MAPPED
