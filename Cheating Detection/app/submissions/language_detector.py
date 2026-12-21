"""Programming language detection and official Stanford MOSS language mapping."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass

# Official Stanford MOSS @languages identifiers verified from the official moss script
MOSS_SUPPORTED_LANGUAGES: frozenset[str] = frozenset(
    {
        "c",
        "cc",
        "java",
        "ml",
        "pascal",
        "ada",
        "lisp",
        "scheme",
        "haskell",
        "fortran",
        "ascii",
        "vhdl",
        "perl",
        "matlab",
        "python",
        "mips",
        "prolog",
        "spice",
        "vb",
        "csharp",
        "modula2",
        "a8086",
        "javascript",
        "plsql",
        "verilog",
    }
)

# Extension -> (canonical_name, moss_language_or_None, default_ext_for_virtual_files)
EXTENSION_LANGUAGE_MAP: dict[str, tuple[str, str | None]] = {
    ".c": ("c", "c"),
    ".h": ("c_or_cpp_header", "cc"),
    ".cpp": ("cpp", "cc"),
    ".cc": ("cpp", "cc"),
    ".cxx": ("cpp", "cc"),
    ".hpp": ("cpp", "cc"),
    ".hh": ("cpp", "cc"),
    ".java": ("java", "java"),
    ".py": ("python", "python"),
    ".pyw": ("python", "python"),
    ".cs": ("csharp", "csharp"),
    ".js": ("javascript", "javascript"),
    ".mjs": ("javascript", "javascript"),
    ".cjs": ("javascript", "javascript"),
    ".pas": ("pascal", "pascal"),
    ".pp": ("pascal", "pascal"),
    ".ada": ("ada", "ada"),
    ".adb": ("ada", "ada"),
    ".ads": ("ada", "ada"),
    ".lisp": ("lisp", "lisp"),
    ".lsp": ("lisp", "lisp"),
    ".scm": ("scheme", "scheme"),
    ".ss": ("scheme", "scheme"),
    ".hs": ("haskell", "haskell"),
    ".f": ("fortran", "fortran"),
    ".f90": ("fortran", "fortran"),
    ".f95": ("fortran", "fortran"),
    ".ml": ("ml", "ml"),
    ".mli": ("ml", "ml"),
    ".vhd": ("vhdl", "vhdl"),
    ".vhdl": ("vhdl", "vhdl"),
    ".v": ("verilog", "verilog"),
    ".pl": ("perl", "perl"),
    ".pm": ("perl", "perl"),
    ".m": ("matlab", "matlab"),
    ".s": ("mips", "mips"),
    ".asm": ("a8086", "a8086"),
    ".pro": ("prolog", "prolog"),
    ".vb": ("vb", "vb"),
    ".sql": ("plsql", "plsql"),
    ".pls": ("plsql", "plsql"),
    # Known programming languages NOT in official MOSS @languages list
    ".ts": ("typescript", None),
    ".tsx": ("typescript", None),
    ".go": ("go", None),
    ".rs": ("rust", None),
    ".rb": ("ruby", None),
    ".php": ("php", None),
    ".kt": ("kotlin", None),
    ".swift": ("swift", None),
    ".r": ("r", None),
}

CANONICAL_TO_EXT: dict[str, str] = {
    "c": ".c",
    "cpp": ".cpp",
    "cc": ".cpp",
    "java": ".java",
    "python": ".py",
    "csharp": ".cs",
    "javascript": ".js",
    "pascal": ".pas",
    "ada": ".adb",
    "lisp": ".lisp",
    "scheme": ".scm",
    "haskell": ".hs",
    "fortran": ".f90",
    "ml": ".ml",
    "vhdl": ".vhd",
    "verilog": ".v",
    "perl": ".pl",
    "matlab": ".m",
    "mips": ".s",
    "a8086": ".asm",
    "prolog": ".pro",
    "vb": ".vb",
    "plsql": ".sql",
}

DOCUMENT_EXTENSIONS: frozenset[str] = frozenset({".docx", ".pdf", ".txt", ".md"})
IMAGE_EXTENSIONS: frozenset[str] = frozenset({".png", ".jpg", ".jpeg", ".bmp", ".webp", ".tiff"})
ARCHIVE_EXTENSIONS: frozenset[str] = frozenset({".zip"})


@dataclass
class LanguageDetectionResult:
    canonical_language: str | None
    moss_language: str | None
    moss_eligible: bool
    exclusion_reason: str | None = None


def infer_language_from_content(code_text: str, hint_language: str | None = None) -> tuple[str | None, str | None]:
    """Infer programming language from source code syntax tokens and optional hint."""
    text = code_text.strip()
    if not text:
        return None, None

    # Check explicit markdown/hint first if valid
    if hint_language:
        normalized = hint_language.strip().lower()
        alias_map = {
            "c++": ("cpp", "cc"),
            "cpp": ("cpp", "cc"),
            "cc": ("cpp", "cc"),
            "c": ("c", "c"),
            "py": ("python", "python"),
            "python": ("python", "python"),
            "python3": ("python", "python"),
            "java": ("java", "java"),
            "c#": ("csharp", "csharp"),
            "cs": ("csharp", "csharp"),
            "csharp": ("csharp", "csharp"),
            "js": ("javascript", "javascript"),
            "javascript": ("javascript", "javascript"),
            "sql": ("plsql", "plsql"),
            "plsql": ("plsql", "plsql"),
            "ts": ("typescript", None),
            "typescript": ("typescript", None),
            "go": ("go", None),
            "rust": ("rust", None),
        }
        if normalized in alias_map:
            return alias_map[normalized]

    # Heuristic syntax signatures
    if (
        re.search(r"#include\s*<(?:iostream|vector|string|algorithm|map|set|sstream|cctype|bits/stdc\+\+\.h)>", text)
        or "std::" in text
        or re.search(r"\bcout\s*<<|\bcin\s*>>", text)
        or re.search(r"\bnullptr\b|\bclass\s+\w+\s*\{|\b(?:public|private|protected)\s*:|\bdelete\s+\w+\s*;|\bnew\s+[A-Z]\w*\s*\(", text)
        or re.search(r"\b(?:vector|map|unordered_map|set|string)\s*<|\bstatic_cast\s*<", text)
    ):
        return "cpp", "cc"
    if re.search(r"#include\s*<(?:stdio\.h|stdlib\.h|string\.h|math\.h)>", text) or re.search(r"\bprintf\s*\(|\bscanf\s*\(", text):
        return "c", "c"
    if re.search(r"\bpublic\s+class\s+\w+|\bpublic\s+static\s+void\s+main\b|System\.out\.print", text):
        return "java", "java"
    if re.search(r"\busing\s+System\s*;|Console\.Write(?:Line)?\s*\(|\bnamespace\s+\w+", text):
        return "csharp", "csharp"
    if re.search(r"^\s*def\s+\w+\s*\(|^\s*import\s+\w+|^\s*from\s+\w+\s+import\b|if\s+__name__\s*==\s*['\"]__main__['\"]", text, re.MULTILINE):
        return "python", "python"
    if re.search(r"\bconsole\.log\s*\(|\b(?:const|let)\s+\w+\s*=|function\s+\w+\s*\(", text):
        return "javascript", "javascript"
    if re.search(r"\bSELECT\b.+\bFROM\b|\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:TABLE|PROCEDURE|FUNCTION)\b", text, re.IGNORECASE | re.DOTALL):
        return "plsql", "plsql"

    # Generic C/C++ typed function/struct signatures without #include (e.g. standalone snippets)
    if re.search(
        r"\b(?:int|void|double|float|char|bool|long|size_t|struct)\s+\w+\s*\([^)]*(?:\[\s*\]|\*|const\b|\bint\b|\bchar\b|\bdouble\b)[^)]*\)\s*\{",
        text,
    ) and re.search(r"\b(?:return|while|for|if)\b", text):
        if hint_language and hint_language.strip().lower() == "c":
            return "c", "c"
        return "cpp", "cc"

    return None, None


def detect_language(
    filename: str, content_text: str | None = None, hint_language: str | None = None
) -> LanguageDetectionResult:
    """Detect language from extension first, refined by content heuristics."""
    _, ext = os.path.splitext(filename.lower())

    if ext in EXTENSION_LANGUAGE_MAP:
        canonical, moss_lang = EXTENSION_LANGUAGE_MAP[ext]
        # Disambiguate .h header files using content
        if ext == ".h" and content_text:
            inferred_canon, inferred_moss = infer_language_from_content(content_text)
            if inferred_canon == "c":
                canonical, moss_lang = "c", "c"
            else:
                canonical, moss_lang = "cpp", "cc"

        if moss_lang and moss_lang in MOSS_SUPPORTED_LANGUAGES:
            return LanguageDetectionResult(
                canonical_language=canonical,
                moss_language=moss_lang,
                moss_eligible=True,
            )
        return LanguageDetectionResult(
            canonical_language=canonical,
            moss_language=None,
            moss_eligible=False,
            exclusion_reason=f"Language '{canonical}' ({ext}) is not supported by Stanford MOSS",
        )

    # No recognized source extension -> try content inference (for extracted code blocks)
    if content_text:
        inferred_canon, inferred_moss = infer_language_from_content(content_text, hint_language)
        if inferred_canon:
            if inferred_moss and inferred_moss in MOSS_SUPPORTED_LANGUAGES:
                return LanguageDetectionResult(
                    canonical_language=inferred_canon,
                    moss_language=inferred_moss,
                    moss_eligible=True,
                )
            return LanguageDetectionResult(
                canonical_language=inferred_canon,
                moss_language=None,
                moss_eligible=False,
                exclusion_reason=f"Language '{inferred_canon}' is not supported by Stanford MOSS",
            )

    return LanguageDetectionResult(
        canonical_language=None,
        moss_language=None,
        moss_eligible=False,
        exclusion_reason=f"Unrecognized or unsupported source-code format ('{ext or 'no extension'}')",
    )


def virtual_extension_for_language(canonical_language: str | None) -> str:
    if not canonical_language:
        return ".txt"
    return CANONICAL_TO_EXT.get(canonical_language.lower(), ".txt")
