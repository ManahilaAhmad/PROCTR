"""Retrieves and locally archives Stanford MOSS HTML reports before 14-day expiry."""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from urllib.parse import urljoin

import httpx
from bs4 import BeautifulSoup

from app.core.config import Settings, get_settings
from app.core.exceptions import MossIntegrationError
from app.storage.interfaces import StorageBackend

logger = logging.getLogger(__name__)


@dataclass
class ArchivedMatchPages:
    match_index: int
    match_url: str
    match_html_key: str | None = None
    top_html_key: str | None = None
    left_html_key: str | None = None
    right_html_key: str | None = None
    top_html: str = ""
    left_html: str = ""
    right_html: str = ""


@dataclass
class RetrievedMossReport:
    report_url: str
    index_html: str
    index_storage_key: str
    matches: list[ArchivedMatchPages] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def retrieve_and_archive_moss_report(
    *,
    report_url: str,
    exam_id: str,
    moss_run_id: str,
    storage: StorageBackend,
    settings: Settings | None = None,
    http_client: httpx.Client | None = None,
) -> RetrievedMossReport:
    """Download MOSS index.html and all match frames, persisting them in StorageBackend."""
    cfg = settings or get_settings()
    base_url = report_url.rstrip("/") + "/"
    archive_prefix = f"exams/{exam_id}/moss_reports/{moss_run_id}"

    owns_client = http_client is None
    client = http_client or httpx.Client(
        timeout=cfg.moss_report_fetch_timeout_seconds,
        follow_redirects=True,
    )

    try:
        try:
            resp = client.get(base_url)
            resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise MossIntegrationError(
                f"Failed to retrieve MOSS report index at '{base_url}': {exc}"
            ) from exc

        index_html = resp.text
        index_key = f"{archive_prefix}/index.html"
        storage.save_bytes(index_key, index_html.encode("utf-8"))

        retrieved = RetrievedMossReport(
            report_url=report_url,
            index_html=index_html,
            index_storage_key=index_key,
        )

        # Discover matchK.html links in index.html
        soup = BeautifulSoup(index_html, "html.parser")
        seen_hrefs: list[str] = []
        for a in soup.find_all("a", href=True):
            href = str(a["href"]).strip()
            if "match" in href and href.endswith(".html") and href not in seen_hrefs:
                seen_hrefs.append(href)

        for idx, href in enumerate(seen_hrefs):
            match_url = urljoin(base_url, href)
            page_bundle = ArchivedMatchPages(match_index=idx, match_url=match_url)
            try:
                m_resp = client.get(match_url)
                m_resp.raise_for_status()
                match_key = f"{archive_prefix}/match_{idx}.html"
                storage.save_bytes(match_key, m_resp.text.encode("utf-8"))
                page_bundle.match_html_key = match_key

                # MOSS matchX.html is a frameset pointing to matchX-top.html, matchX-0.html, matchX-1.html
                msoup = BeautifulSoup(m_resp.text, "html.parser")
                frame_srcs = [str(f["src"]).strip() for f in msoup.find_all("frame", src=True)]
                for fsrc in frame_srcs:
                    furl = urljoin(match_url, fsrc)
                    fresp = client.get(furl)
                    fresp.raise_for_status()
                    if fsrc.endswith("-top.html"):
                        k = f"{archive_prefix}/match_{idx}_top.html"
                        storage.save_bytes(k, fresp.text.encode("utf-8"))
                        page_bundle.top_html_key = k
                        page_bundle.top_html = fresp.text
                    elif fsrc.endswith("-0.html"):
                        k = f"{archive_prefix}/match_{idx}_0.html"
                        storage.save_bytes(k, fresp.text.encode("utf-8"))
                        page_bundle.left_html_key = k
                        page_bundle.left_html = fresp.text
                    elif fsrc.endswith("-1.html"):
                        k = f"{archive_prefix}/match_{idx}_1.html"
                        storage.save_bytes(k, fresp.text.encode("utf-8"))
                        page_bundle.right_html_key = k
                        page_bundle.right_html = fresp.text
            except httpx.HTTPError as exc:
                msg = f"Failed archiving MOSS match page '{match_url}': {exc}"
                logger.warning(msg)
                retrieved.warnings.append(msg)

            retrieved.matches.append(page_bundle)

        return retrieved
    finally:
        if owns_client:
            client.close()
