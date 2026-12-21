"""Live Stanford MOSS integration test using the authentic ./moss Perl script.

Run explicitly when ./moss is present:
    pytest -m live_moss -v
"""

from __future__ import annotations

from pathlib import Path

import pytest

from app.core.config import get_settings
from app.moss.client import OfficialMossScriptClient
from app.moss.report_parser import parse_moss_index_html, parse_moss_match_frames
from app.moss.report_retriever import retrieve_and_archive_moss_report
from app.storage.local_storage import LocalStorageBackend


@pytest.mark.live_moss
def test_live_stanford_moss_submission_and_report_retrieval(tmp_path: Path) -> None:
    settings = get_settings()
    moss_path = settings.resolved_moss_script()
    if not moss_path.is_file():
        pytest.skip(f"Official ./moss script not present at {moss_path}")

    staging = tmp_path / "staging"
    (staging / "stu_a").mkdir(parents=True)
    (staging / "stu_b").mkdir(parents=True)
    (staging / "stu_c").mkdir(parents=True)

    shared_code = (
        "def merge_sort(arr):\n"
        "    if len(arr) <= 1:\n"
        "        return arr\n"
        "    mid = len(arr) // 2\n"
        "    left = merge_sort(arr[:mid])\n"
        "    right = merge_sort(arr[mid:])\n"
        "    res = []\n"
        "    i = j = 0\n"
        "    while i < len(left) and j < len(right):\n"
        "        if left[i] < right[j]:\n"
        "            res.append(left[i]); i += 1\n"
        "        else:\n"
        "            res.append(right[j]); j += 1\n"
        "    res.extend(left[i:]); res.extend(right[j:])\n"
        "    return res\n"
        "print(merge_sort([5, 3, 8, 1, 2]))\n"
    )
    different_code = (
        "def bubble_sort(data):\n"
        "    n = len(data)\n"
        "    for idx in range(n):\n"
        "        for pos in range(0, n - idx - 1):\n"
        "            if data[pos] > data[pos + 1]:\n"
        "                data[pos], data[pos + 1] = data[pos + 1], data[pos]\n"
        "    return data\n"
        "print(bubble_sort([9, 4, 7, 1]))\n"
    )

    (staging / "stu_a" / "sol.py").write_text(shared_code, encoding="utf-8")
    (staging / "stu_b" / "sol.py").write_text(
        shared_code.replace("arr", "items").replace("res", "out"), encoding="utf-8"
    )
    (staging / "stu_c" / "sol.py").write_text(different_code, encoding="utf-8")

    client = OfficialMossScriptClient(settings)
    exec_res = client.submit(
        staging_dir=staging,
        language="python",
        student_files=["stu_a/sol.py", "stu_b/sol.py", "stu_c/sol.py"],
        base_files=[],
        directory_mode=True,
        comment="PROCTR live MOSS verification test",
    )
    assert exec_res.report_url.startswith("http://moss.stanford.edu/results/") or exec_res.report_url.startswith(
        "https://moss.stanford.edu/results/"
    )

    storage = LocalStorageBackend(tmp_path / "archive")
    retrieved = retrieve_and_archive_moss_report(
        report_url=exec_res.report_url,
        exam_id="live_test",
        moss_run_id="run_live_1",
        storage=storage,
        settings=settings,
    )
    pairs = parse_moss_index_html(retrieved.index_html)
    assert len(pairs) >= 1
    assert any(
        {p.alias_a, p.alias_b} == {"stu_a", "stu_b"} for p in pairs
    )
    if retrieved.matches:
        blocks = parse_moss_match_frames(
            top_html=retrieved.matches[0].top_html,
            left_html=retrieved.matches[0].left_html,
            right_html=retrieved.matches[0].right_html,
            fallback_label_a=pairs[0].raw_label_a,
            fallback_label_b=pairs[0].raw_label_b,
        )
        assert len(blocks) >= 1
