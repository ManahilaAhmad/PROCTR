"""Defensible similarity aggregation without fabricating MOSS metrics or thresholds."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class OverallAggregation:
    overall_similarity_pct: float | None
    is_system_derived_aggregate: bool
    aggregate_method: str
    aggregate_status: str  # "AVAILABLE" | "UNAVAILABLE"
    max_reported_moss_pct: float | None
    summary_notes: str


def compute_overall_pair_similarity(
    *,
    exam_wide_results: list[tuple[str, float, float, int]],  # (moss_lang, pct_a, pct_b, lines)
    question_wise_results: list[tuple[str, float, float, int]],  # (moss_lang, pct_a, pct_b, lines)
) -> OverallAggregation:
    """
    Compute a defensible overall summary for a student pair without inventing metrics.

    - Never imposes cheating thresholds.
    - Never averages unrelated multi-language percentages blindly.
    - Labels any computed aggregate explicitly as system-derived (not a direct MOSS metric).
    """
    all_pcts = [
        pct
        for _lang, pa, pb, _ln in (exam_wide_results + question_wise_results)
        for pct in (pa, pb)
    ]
    max_pct = max(all_pcts) if all_pcts else None

    if len(exam_wide_results) == 1:
        lang, pa, pb, lines = exam_wide_results[0]
        # Symmetric midpoint of MOSS's two directional percentages for single-language exam-wide run
        derived = round((pa + pb) / 2.0, 2)
        return OverallAggregation(
            overall_similarity_pct=derived,
            is_system_derived_aggregate=True,
            aggregate_method=(
                f"System-derived aggregate – not a direct MOSS metric "
                f"(mean of directional exam-wide MOSS percentages for '{lang}': {pa:.1f}% and {pb:.1f}%)"
            ),
            aggregate_status="AVAILABLE",
            max_reported_moss_pct=max_pct,
            summary_notes=(
                f"Direct exam-wide MOSS ({lang}): Student A {pa:.1f}%, Student B {pb:.1f}%, "
                f"{lines} matched lines."
            ),
        )

    if len(exam_wide_results) > 1:
        # Multiple languages in exam-wide runs: weight by matched lines if total lines > 0
        total_lines = sum(ln for _l, _pa, _pb, ln in exam_wide_results)
        if total_lines > 0:
            weighted = sum(((pa + pb) / 2.0) * ln for _l, pa, pb, ln in exam_wide_results) / total_lines
            return OverallAggregation(
                overall_similarity_pct=round(weighted, 2),
                is_system_derived_aggregate=True,
                aggregate_method=(
                    "System-derived aggregate – not a direct MOSS metric "
                    "(line-weighted mean across multi-language exam-wide MOSS runs)"
                ),
                aggregate_status="AVAILABLE",
                max_reported_moss_pct=max_pct,
                summary_notes=(
                    f"Combined across {len(exam_wide_results)} language-specific exam-wide MOSS runs; "
                    "inspect individual MOSS runs for exact directional percentages."
                ),
            )
        return OverallAggregation(
            overall_similarity_pct=None,
            is_system_derived_aggregate=True,
            aggregate_method="Unavailable: multi-language runs with 0 matched lines",
            aggregate_status="UNAVAILABLE",
            max_reported_moss_pct=max_pct,
            summary_notes="Direct percentages exist per MOSS run; overall aggregate unavailable.",
        )

    if question_wise_results:
        langs = {lang for lang, _pa, _pb, _ln in question_wise_results}
        if len(langs) == 1:
            mean_val = sum((pa + pb) / 2.0 for _l, pa, pb, _ln in question_wise_results) / len(
                question_wise_results
            )
            return OverallAggregation(
                overall_similarity_pct=round(mean_val, 2),
                is_system_derived_aggregate=True,
                aggregate_method=(
                    "System-derived aggregate – not a direct MOSS metric "
                    f"(mean across {len(question_wise_results)} question-wise MOSS results)"
                ),
                aggregate_status="AVAILABLE",
                max_reported_moss_pct=max_pct,
                summary_notes=(
                    f"Computed across {len(question_wise_results)} matched question(s) in '{next(iter(langs))}'."
                ),
            )
        return OverallAggregation(
            overall_similarity_pct=None,
            is_system_derived_aggregate=True,
            aggregate_method="Unavailable: question-wise matches span incompatible languages without an exam-wide metric",
            aggregate_status="UNAVAILABLE",
            max_reported_moss_pct=max_pct,
            summary_notes="Inspect individual question-wise MOSS results.",
        )

    return OverallAggregation(
        overall_similarity_pct=None,
        is_system_derived_aggregate=True,
        aggregate_method="Unavailable: no MOSS results available",
        aggregate_status="UNAVAILABLE",
        max_reported_moss_pct=None,
        summary_notes="No matching pairs reported by MOSS.",
    )
