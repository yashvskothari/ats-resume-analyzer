"""Structured experience extraction and date-based duration calculation."""
import re
from datetime import date

from app.schemas.resume_schema import ExperienceEntry

MONTHS = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}
_MONTH = (
    r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|"
    r"aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
)
_DATE = rf"(?:{_MONTH}\.?,?\s+)?(?:19|20)\d{{2}}|\d{{1,2}}/(?:19|20)\d{{2}}"
_END = rf"(?:{_DATE}|present|current|till\s+date|to\s+date|now|ongoing)"
DATE_RANGE = re.compile(
    rf"(?P<start>{_DATE})\s*(?:-|–|—|to|until|·)\s*(?P<end>{_END})",
    re.IGNORECASE,
)
BULLET = re.compile(r"^\s*[•●▪◦‣∙*\-–·]\s*")
SEPARATORS = re.compile(r"\s*(?:\||·|—|–|@|,|\bat\b|\s-\s)\s*", re.IGNORECASE)
TITLE_WORDS = (
    "engineer", "developer", "analyst", "intern", "manager", "consultant",
    "scientist", "designer", "architect", "lead", "administrator",
    "associate", "specialist", "trainee", "executive", "officer",
    "programmer", "tester", "qa", "director", "head", "researcher",
    "assistant", "freelance", "founder", "coordinator",
)


def _parse_point(text, *, is_end=False, today=None):
    """Return (year, month) for a date token, or None for open-ended."""
    today = today or date.today()
    t = text.strip().lower().replace(".", "")
    if re.fullmatch(r"present|current|till date|to date|now|ongoing", t):
        return today.year, today.month
    m = re.match(rf"({_MONTH})\w*,?\s+((?:19|20)\d{{2}})", t)
    if m:
        return int(m.group(2)), MONTHS[m.group(1)[:3]]
    m = re.match(r"(\d{1,2})/((?:19|20)\d{2})", t)
    if m and 1 <= int(m.group(1)) <= 12:
        return int(m.group(2)), int(m.group(1))
    m = re.match(r"((?:19|20)\d{2})", t)
    if m:
        # Year-only: start = January, end = December (capped at today).
        month = 12 if is_end else 1
        year = int(m.group(1))
        if is_end and (year, month) > (today.year, today.month):
            return today.year, today.month
        return year, month
    return None


def months_between(start, end, today=None):
    a = _parse_point(start, today=today)
    b = _parse_point(end, is_end=True, today=today)
    if not a or not b:
        return None
    months = (b[0] - a[0]) * 12 + (b[1] - a[1]) + 1
    return months if months > 0 else None


def merge_total_months(ranges):
    """Total months across ranges without double counting overlaps."""
    spans = []
    for start, end in ranges:
        a, b = _parse_point(start), _parse_point(end, is_end=True)
        if a and b:
            s, e = a[0] * 12 + a[1], b[0] * 12 + b[1]
            if e >= s:
                spans.append((s, e))
    spans.sort()
    total, cur = 0, None
    for s, e in spans:
        if cur is None:
            cur = [s, e]
        elif s <= cur[1] + 1:
            cur[1] = max(cur[1], e)
        else:
            total += cur[1] - cur[0] + 1
            cur = [s, e]
    if cur:
        total += cur[1] - cur[0] + 1
    return total


def _split_title_company(header):
    header = header.strip(" ,|-–—·")
    if not header:
        return None, None
    parts = [p.strip() for p in SEPARATORS.split(header) if p and p.strip()
             and p.strip().lower() not in {"at", "|", "·", "-", "–", "—", "@", ","}]
    if not parts:
        return None, None
    if len(parts) == 1:
        only = parts[0]
        if any(w in only.lower() for w in TITLE_WORDS):
            return only, None
        return None, only
    first, second = parts[0], parts[1]
    first_is_title = any(w in first.lower() for w in TITLE_WORDS)
    second_is_title = any(w in second.lower() for w in TITLE_WORDS)
    if second_is_title and not first_is_title:
        return second, first
    return first, second


def extract_experience_entries(experience_text, today=None):
    """Split an experience section into structured entries.

    An entry starts at the line holding a date range (or at the line just
    above it when the dates sit on their own line).
    """
    if not experience_text:
        return []
    lines = [l.strip() for l in experience_text.splitlines() if l.strip()]
    entries, current, pending = [], None, []

    for line in lines:
        is_bullet = bool(BULLET.match(line))
        m = DATE_RANGE.search(line)

        if m and not is_bullet:
            header = (line[: m.start()] + " " + line[m.end():]).strip(" |,-–—·()")
            if len(header) < 3 and pending:
                # Dates on their own line: title/company are the lines above.
                header = " | ".join(pending[-2:])
            pending = []
            current = {
                "header": header, "start": m.group("start"),
                "end": m.group("end"), "bullets": [], "raw": line,
            }
            entries.append(current)

        elif is_bullet or (current and len(line) > 60):
            if current is not None:
                current["bullets"].append(BULLET.sub("", line))
            pending = []

        elif (
            current is not None and not current["bullets"]
            and not pending and current["header"] and not current.get("sub")
        ):
            current["sub"] = line  # company / location under the title line

        else:
            pending.append(line)

    results = []
    for e in entries:
        title, company = _split_title_company(e["header"])
        sub = e.get("sub")
        if sub:
            if title and not company:
                company = sub
            elif company and not title:
                title = sub
            elif not title and not company:
                title, company = _split_title_company(sub)
        results.append(ExperienceEntry(
            title=title, company=company,
            start_date=e["start"], end_date=e["end"],
            duration_months=(
                months_between(e["start"], e["end"], today)
                if e["start"] else None
            ),
            bullets=e["bullets"], raw=e["raw"],
        ))
    return results


def total_experience_years(entries, today=None):
    ranges = [(e.start_date, e.end_date) for e in entries
              if e.start_date and e.end_date]
    months = merge_total_months(ranges)
    return round(months / 12, 1) if months else None
