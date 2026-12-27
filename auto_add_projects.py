"""
Zero-code project auto-processor for Rahma's portfolio.
Drop any .pdf, .docx, .pptx, .csv, .ipynb, .py, .md, .txt, or .json file into
projects_inbox/ and run Add_Project_Here.bat.
It automatically extracts title, category, metrics, tags, visualization,
generates a real .pptx deck in slides/, and updates custom_projects.js.
"""
import csv
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
import zipfile
import zlib
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent
INBOX = ROOT / "projects_inbox"
PROCESSED = INBOX / "processed"
SLIDES_DIR = ROOT / "slides"
CUSTOM_JS = ROOT / "custom_projects.js"

SUPPORTED = {".pdf", ".docx", ".pptx", ".txt", ".md", ".csv", ".json", ".py", ".ipynb"}

BG_DARK = RGBColor(7, 9, 14)
BG_CARD = RGBColor(15, 23, 42)
BG_PANEL = RGBColor(20, 30, 52)
BORDER_SUB = RGBColor(51, 65, 85)
TEXT_MAIN = RGBColor(241, 245, 249)
TEXT_MUTED = RGBColor(148, 163, 184)
CYAN = RGBColor(56, 189, 248)
EMERALD = RGBColor(52, 211, 153)
INDIGO = RGBColor(129, 140, 248)
CORAL = RGBColor(248, 113, 113)


def clean_title(filename: str) -> str:
    stem = Path(filename).stem
    noise = {"fix", "fixx", "fixxx", "final", "revisi", "rev", "draft", "new", "copy"}
    acronyms = {"ml", "ai", "cnn", "eda", "sql", "mysql", "api", "db", "osn", "ols", "kpi", "csv", "pdf", "ppt", "pptx", "erd", "r", "c", "pos", "crm", "gui", "nlp", "iot"}
    words = [w for w in re.split(r"[_\-\s.]+", stem) if w and w.lower() not in noise]
    if not words:
        return "Uploaded Project"
    return " ".join(w.upper() if w.lower() in acronyms else w.capitalize() for w in words)


def extract_xml_text(raw_xml: bytes) -> str:
    try:
        root = ET.fromstring(raw_xml)
        texts = [t.strip() for t in root.itertext() if t and t.strip()]
        return " ".join(texts)
    except ET.ParseError:
        return re.sub(r"<[^>]+>", " ", raw_xml.decode("utf-8", errors="ignore"))


def extract_text_from_file(path: Path):
    ext = path.suffix.lower()
    csv_info = None
    if ext == ".csv":
        raw = path.read_text(encoding="utf-8", errors="ignore")
        lines = [l for l in raw.splitlines() if l.strip()]
        if len(lines) >= 2:
            delim = ";" if (";" in lines[0] and "," not in lines[0]) else ","
            rows = list(csv.reader(lines, delimiter=delim))
            headers = [h.strip() for h in rows[0]]
            data_rows = rows[1:]
            num_col = -1
            lbl_col = 0
            for c in range(len(headers)):
                vals = []
                for r in data_rows[:40]:
                    if c < len(r):
                        try:
                            vals.append(float(r[c].strip()))
                        except ValueError:
                            pass
                if len(vals) >= min(3, len(data_rows)):
                    num_col = c
                    lbl_col = 1 if (c == 0 and len(headers) > 1) else 0
                    break
            viz = None
            if num_col >= 0:
                items = []
                for i, r in enumerate(data_rows[:5]):
                    if num_col < len(r):
                        try:
                            v = round(float(r[num_col].strip()), 2)
                            lbl = (r[lbl_col].strip() if lbl_col < len(r) else f"Row {i+1}")[:14]
                            items.append({"label": lbl, "val": v, "display": str(v)})
                        except ValueError:
                            pass
                if len(items) >= 2:
                    viz = {
                        "type": "bars",
                        "title": f"Auto Chart: {headers[num_col][:26]}",
                        "highlight": f"{len(data_rows)} Rows · {len(headers)} Cols",
                        "maxVal": max(abs(x["val"]) for x in items) * 1.15 or 1.0,
                        "items": items,
                    }
            csv_info = {"rowCount": len(data_rows), "colCount": len(headers), "headers": headers, "viz": viz}
            return f"CSV dataset with columns: {', '.join(headers)}. " + raw[:1500], csv_info
        return raw[:4000], None

    if ext == ".ipynb":
        raw = path.read_text(encoding="utf-8", errors="ignore")
        try:
            nb = json.loads(raw)
            parts = []
            for cell in nb.get("cells", []):
                src = cell.get("source", [])
                parts.append("".join(src) if isinstance(src, list) else str(src))
            return "\n".join(parts)[:12000], None
        except Exception:
            return raw[:8000], None

    if ext in {".txt", ".md", ".py", ".json"}:
        return path.read_text(encoding="utf-8", errors="ignore")[:12000], None

    if ext == ".docx":
        try:
            with zipfile.ZipFile(path, "r") as zf:
                if "word/document.xml" in zf.namelist():
                    return extract_xml_text(zf.read("word/document.xml"))[:12000], None
        except Exception:
            pass
        return "", None

    if ext == ".pptx":
        try:
            prs = Presentation(path)
            chunks = []
            for slide in prs.slides:
                for shp in slide.shapes:
                    if shp.has_text_frame:
                        t = shp.text_frame.text.strip()
                        if t:
                            chunks.append(t)
            return "\n".join(chunks)[:12000], None
        except Exception:
            return "", None

    if ext == ".pdf":
        data = path.read_bytes()
        chunks = []
        for m in re.finditer(rb"\(([^()\\]{4,180})\)\s*Tj", data):
            s = re.sub(r"[^\x20-\x7E]+", " ", m.group(1).decode("latin1", errors="ignore")).strip()
            if len(s) >= 4 and re.search(r"[A-Za-z]", s):
                chunks.append(s)
        for m in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", data, re.S):
            try:
                dec = zlib.decompress(m.group(1))
                for tm in re.finditer(rb"\(([^()\\]{4,140})\)\s*Tj", dec):
                    s = re.sub(r"[^\x20-\x7E]+", " ", tm.group(1).decode("latin1", errors="ignore")).strip()
                    if len(s) >= 4 and re.search(r"[A-Za-z]", s):
                        chunks.append(s)
            except Exception:
                continue
        return " ".join(chunks)[:12000], None

    return "", None


def classify(text: str, filename: str):
    hay = f"{filename} {text}".lower()
    buckets = [
        ("ml", "ML & Modeling", "ML · AUTO", ["regression", "random forest", "xgboost", "classification", "accuracy", "r2", "r²", "rmse", "mae", "mape", "model", "machine learning", "deep learning", "cnn", "neural", "feature", "training", "sklearn", "ols", "prediction"]),
        ("db", "Databases & Viz", "DB & VIZ · AUTO", ["sql", "mysql", "database", "basis data", "erd", "schema", "tabel", "table", "query", "join", "dashboard", "visualisasi", "visualization", "chart", "normalisasi", "foreign key"]),
        ("algo", "Algorithms & Systems", "ALGO · AUTO", ["dijkstra", "graph", "tree", "linked list", "recursion", "algorithm", "algoritma", "stack", "queue", "pointer", "complexity", "c99", "struct", "tkinter", "gui", "routing"]),
        ("eda", "EDA & Civic", "EDA · AUTO", ["eda", "exploratory", "time series", "anomaly", "outlier", "survey", "sosialisasi", "education", "pendidikan", "inequality", "bps", "dapodik", "statistik", "anova", "correlation", "trend", "laporan", "report"]),
    ]
    best = buckets[-1]
    best_score = -1
    for b in buckets:
        score = sum(1 for w in b[3] if w in hay)
        if score > best_score:
            best_score = score
            best = b
    return best[0], best[1], best[2]


def detect_tags(text: str, ext: str):
    hay = text.lower()
    pairs = [
        ("Python", ["python", "pandas", "numpy", "ipynb"]),
        ("R", ["ggplot", "rstudio", "dbinom", "tukey", "shapiro"]),
        ("Scikit-learn", ["sklearn", "scikit", "gridsearch", "random forest"]),
        ("Statsmodels", ["statsmodels", "ols", "breusch", "durbin"]),
        ("MySQL / SQL", ["mysql", "sql", "select ", "create table", "join"]),
        ("ERD Modeling", ["erd", "entity relationship", "primary key", "foreign key"]),
        ("CNN / Deep Learning", ["cnn", "mobilenet", "deep learning", "tensorflow", "pytorch"]),
        ("Time Series", ["time series", "seasonality", "acf", "decompose", "mad"]),
        ("Data Viz", ["visualization", "visualisasi", "dashboard", "chart", "matplotlib", "seaborn"]),
        ("Graph / Tree", ["dijkstra", "graph", "n-ary", "linked list", "recursion"]),
        ("C Language", ["stdio.h", "stdlib.h", "scanf", "printf"]),
    ]
    tags = [ext.lstrip(".").upper()] + [name for name, keys in pairs if any(k in hay for k in keys)]
    return list(dict.fromkeys(tags))[:5]


def extract_metrics(text: str, path: Path, csv_info):
    if csv_info:
        return [
            {"val": f"{csv_info['rowCount']} Rows", "lbl": "CSV Records Parsed"},
            {"val": f"{csv_info['colCount']} Cols", "lbl": "Dataset Columns"},
        ]
    metrics = []
    checks = [
        (r"r(?:\^2|²|2)\s*[:=]?\s*(0\.\d{2,4})", lambda m: {"val": m.group(1), "lbl": "Detected R² Score"}),
        (r"accuracy\s*[:=]?\s*(\d{1,3}(?:\.\d{1,2})?\s*%)", lambda m: {"val": m.group(1).replace(" ", ""), "lbl": "Detected Accuracy"}),
        (r"mape\s*[:=]?\s*(\d{1,3}(?:\.\d{1,2})?\s*%)", lambda m: {"val": m.group(1).replace(" ", ""), "lbl": "Detected MAPE"}),
        (r"rmse\s*[:=]?\s*(\d+(?:\.\d{1,3})?)", lambda m: {"val": m.group(1), "lbl": "Detected RMSE"}),
        (r"(\d+(?:,\d{3})*)\s+(rows|records|students|samples|observations|tables|slides|classes)", lambda m: {"val": m.group(1), "lbl": f"Detected {m.group(2)}"}),
    ]
    for pat, fn in checks:
        m = re.search(pat, text, re.I)
        if m:
            metrics.append(fn(m))
        if len(metrics) >= 2:
            break
    words = len(text.split())
    if len(metrics) < 2 and words > 20:
        metrics.append({"val": str(words), "lbl": "Words Auto-Parsed"})
    if len(metrics) < 2:
        metrics.append({"val": f"{max(1, round(path.stat().st_size / 1024))} KB", "lbl": "Source File Size"})
    return metrics[:2]


def extract_sentences(text: str, limit=6):
    parts = re.split(r"(?<=[.!?])\s+|\n+", re.sub(r"\s+", " ", text))
    return [p.strip() for p in parts if 30 <= len(p.strip()) <= 240][:limit]


def build_pptx_for_project(proj: dict, out_path: Path):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    def bg(s):
        f = s.background.fill
        f.solid()
        f.fore_color.rgb = BG_DARK

    def rect(s, x, y, w, h, fill=BG_CARD, border=BORDER_SUB):
        shp = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
        shp.line.color.rgb = border
        shp.line.width = Pt(1.2)
        return shp

    def tb(s, x, y, w, h, text, size=14, color=TEXT_MAIN, bold=False, align=PP_ALIGN.LEFT):
        box = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = box.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.alignment = align
        r = p.add_run()
        r.text = str(text)
        r.font.name = "Segoe UI"
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color

    # Slide 1: Cover
    s1 = prs.slides.add_slide(blank)
    bg(s1)
    tb(s1, 0.75, 0.65, 11.8, 0.4, f"{proj['categoryLabel'].upper()} · {proj['badge']}", size=11, color=CYAN, bold=True)
    tb(s1, 0.75, 1.25, 11.8, 1.4, proj["title"], size=32, color=TEXT_MAIN, bold=True)
    tb(s1, 0.75, 2.75, 11.6, 1.1, proj["summary"], size=15.5, color=TEXT_MUTED)
    for idx, m in enumerate(proj["metrics"]):
        mx = 0.75 + idx * 4.2
        rect(s1, mx, 4.15, 3.85, 1.25, fill=BG_CARD, border=EMERALD if idx == 0 else INDIGO)
        tb(s1, mx + 0.25, 4.35, 3.35, 0.5, m["val"], size=24, color=EMERALD if idx == 0 else CYAN, bold=True)
        tb(s1, mx + 0.25, 4.9, 3.35, 0.35, m["lbl"], size=12, color=TEXT_MUTED)
    tb(s1, 0.75, 6.45, 11.8, 0.35, "Auto-generated for Rahma Aulia Azzahra Laeho · S1 Sains Data UTY", size=11, color=TEXT_MUTED)

    # Slide 2: Problem & Pipeline
    s2 = prs.slides.add_slide(blank)
    bg(s2)
    tb(s2, 0.75, 0.55, 11.8, 0.45, "Problem & Auto-Extracted Pipeline", size=24, color=TEXT_MAIN, bold=True)
    rect(s2, 0.75, 1.35, 11.8, 2.1, fill=BG_CARD, border=CORAL)
    tb(s2, 1.0, 1.55, 11.3, 0.35, "OVERVIEW / PROBLEM", size=11, color=CORAL, bold=True)
    tb(s2, 1.0, 1.98, 11.3, 1.25, proj["caseStudy"]["problem"], size=15, color=TEXT_MAIN)
    rect(s2, 0.75, 3.75, 11.8, 2.3, fill=BG_PANEL, border=CYAN)
    tb(s2, 1.0, 3.95, 11.3, 0.35, "PIPELINE ARCHITECTURE", size=11, color=CYAN, bold=True)
    tb(s2, 1.0, 4.45, 11.3, 1.25, proj["caseStudy"]["architecture"], size=15, color=CYAN, bold=True)

    # Slide 3: Key Notes / Approach
    s3 = prs.slides.add_slide(blank)
    bg(s3)
    tb(s3, 0.75, 0.55, 11.8, 0.45, "Auto-Extracted Methodology & Key Points", size=24, color=TEXT_MAIN, bold=True)
    for idx, item in enumerate(proj["caseStudy"]["approach"][:4]):
        cy = 1.35 + idx * 1.35
        rect(s3, 0.75, cy, 11.8, 1.15, fill=BG_CARD, border=CYAN if idx % 2 == 0 else INDIGO)
        tb(s3, 1.0, cy + 0.25, 11.3, 0.7, f"0{idx+1}.  {item}", size=14, color=TEXT_MAIN)

    # Slide 4: Impact & Summary
    s4 = prs.slides.add_slide(blank)
    bg(s4)
    tb(s4, 0.75, 0.55, 11.8, 0.45, "Summary & Impact", size=24, color=TEXT_MAIN, bold=True)
    rect(s4, 0.75, 1.5, 11.8, 2.5, fill=BG_CARD, border=EMERALD)
    tb(s4, 1.0, 1.75, 11.3, 0.35, "RESULTS & IMPACT", size=11, color=EMERALD, bold=True)
    tb(s4, 1.0, 2.2, 11.3, 1.5, proj["caseStudy"]["impact"], size=17, color=TEXT_MAIN, bold=True)
    tb(s4, 0.75, 4.5, 11.8, 0.45, f"Tags: {' · '.join(proj['tags'])}   |   Source: {proj['reportFile']}", size=12, color=TEXT_MUTED)

    prs.save(out_path)


def load_existing_projects():
    if not CUSTOM_JS.exists():
        return []
    raw = CUSTOM_JS.read_text(encoding="utf-8")
    m = re.search(r"window\.IMPORTED_PROJECTS\s*=\s*(\[.*\]);", raw, re.S)
    if not m:
        return []
    try:
        return json.loads(m.group(1))
    except Exception:
        return []


def save_projects(items: list):
    payload = (
        "// Auto-populated by Add_Project_Here.bat (auto_add_projects.py).\n"
        "// You never need to edit this file manually.\n"
        f"window.IMPORTED_PROJECTS = {json.dumps(items, indent=2, ensure_ascii=False)};\n"
    )
    CUSTOM_JS.write_text(payload, encoding="utf-8")


def main():
    INBOX.mkdir(parents=True, exist_ok=True)
    PROCESSED.mkdir(parents=True, exist_ok=True)
    SLIDES_DIR.mkdir(parents=True, exist_ok=True)

    files = [p for p in INBOX.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED]
    if not files:
        print("No new project files found in projects_inbox/.")
        print(f"Drop any file ({', '.join(sorted(SUPPORTED))}) into: {INBOX}")
        return

    existing = load_existing_projects()
    existing_ids = {p["id"] for p in existing}
    added = 0

    for path in files:
        print(f"Processing: {path.name}")
        text, csv_info = extract_text_from_file(path)
        title = clean_title(path.name)
        cat, cat_lbl, badge = classify(text, path.name)
        tags = detect_tags(text, path.suffix)
        metrics = extract_metrics(text, path, csv_info)
        sentences = extract_sentences(text, 6)

        slug = re.sub(r"[^a-z0-9]+", "-", path.stem.lower()).strip("-") or "project"
        pid = f"inbox-{slug}"
        if pid in existing_ids:
            pid = f"{pid}-{len(existing) + 1}"

        ppt_name = f"{re.sub(r'[^A-Za-z0-9_-]+', '_', path.stem).strip('_') or 'Project'}.pptx"
        ppt_path = SLIDES_DIR / ppt_name

        summary = (
            sentences[0]
            if sentences
            else f"Automatically imported {path.suffix.upper()} project ({path.name}). Title, tags, metrics, visualization, and PPT deck were generated without manual input."
        )
        approach = (
            sentences[1:4]
            if len(sentences) >= 2
            else [
                f"Auto-ingested {path.name} ({max(1, round(path.stat().st_size / 1024))} KB) from projects_inbox/.",
                f"Auto-classified under {cat_lbl} ({', '.join(tags)}).",
                "Generated real PowerPoint (.pptx) deck and live portfolio card automatically.",
            ]
        )
        viz = (csv_info["viz"] if csv_info and csv_info.get("viz") else None) or {
            "type": "flow",
            "title": f"Auto-Processed {path.suffix.lstrip('.').upper()} Pipeline",
            "highlight": cat_lbl,
            "nodes": [
                {"title": f"{path.suffix.lstrip('.').upper()} File", "sub": f"{max(1, round(path.stat().st_size / 1024))} KB", "accent": "#38bdf8"},
                {"title": "Auto Parse", "sub": tags[1] if len(tags) > 1 else "Content", "accent": "#818cf8"},
                {"title": "Metrics", "sub": metrics[0]["val"], "accent": "#fbbf24"},
                {"title": "PPT Deck", "sub": "4 Slides", "accent": "#34d399"},
            ],
            "footer": f"Auto-generated from {path.name} -> slides/{ppt_name}",
        }

        proj = {
            "id": pid,
            "category": cat,
            "categoryLabel": cat_lbl,
            "badge": badge,
            "title": title,
            "summary": summary,
            "metrics": metrics,
            "tags": tags,
            "reportFile": ppt_name,
            "pptFile": f"slides/{ppt_name}",
            "viz": viz,
            "caseStudy": {
                "problem": sentences[0] if sentences else f"Imported report '{path.name}' requiring structured summary and presentation slides.",
                "architecture": f"{path.name} -> Auto Parser -> {cat_lbl} Classifier -> SVG Viz -> slides/{ppt_name}",
                "approach": approach,
                "impact": sentences[-1] if sentences else f"Generated permanent portfolio card and slides/{ppt_name} automatically.",
            },
        }

        build_pptx_for_project(proj, ppt_path)
        existing.insert(0, proj)
        existing_ids.add(pid)
        shutil.move(str(path), str(PROCESSED / path.name))
        added += 1
        print(f" -> Added '{title}' + generated slides/{ppt_name}")

    save_projects(existing)
    print(f"Done! Permanently added {added} project(s) to custom_projects.js.")


if __name__ == "__main__":
    main()
