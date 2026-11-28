"""Genera docs/INFORME-Grupo04.pdf con el formato del informe de referencia
(portada UNMSM, encabezado, pie 'Página X de Y', índice, tablas con bordes,
figuras numeradas, tipografía serif justificada).

Flujo en 2 pasadas:
  1. python docs/build_informe_pdf.py pass1  -> HTML sin números de índice
     + Chrome --print-to-pdf -> .informe-pass1.pdf
     + localizar páginas de cada sección con pypdf -> .informe-toc.json
  2. python docs/build_informe_pdf.py pass2  -> HTML con índice numerado
     + Chrome --print-to-pdf -> PDF base
     + overlay de encabezado/pie (reportlab + pypdf, sin portada)
     -> docs/INFORME-Grupo04.pdf
"""
import json
import re
import sys
from pathlib import Path

import markdown

BASE = Path(__file__).resolve().parent
MD = BASE / "INFORME.md"
PDF = BASE / "INFORME-Grupo04.pdf"
HTML = BASE / ".informe-tmp.html"
PASS1 = BASE / ".informe-pass1.pdf"
TOC_JSON = BASE / ".informe-toc.json"

HEADER_TXT = "UNMSM \u2014 FISI | Taller de construcci\u00f3n de software web"

COVER_TITLE = "Sistema de gesti\u00f3n universitaria con React, Spring Boot y PostgreSQL"
COVER_SUB = "Actividad pr\u00e1ctica: integraci\u00f3n frontend y backend"
STUDENTS = [
    "Joshua Nicolas Chavez Cerna",
    "Guevara Ch\u00e1vez Luis Rodrigo (coordinador)",
    "Montes Ramos Carol",
    "Toro Vargas Karlo Andr\u00e9s",
    "N\u00fa\u00f1ez Cardenas Ivan Joaquin",
]

CSS = """
@page { size: A4; margin: 2.5cm 2.5cm 2.8cm 2.5cm; }
* { box-sizing: border-box; }
body { font-family: "Times New Roman", Times, serif; font-size: 12pt; line-height: 1.35;
       color: #000; text-align: justify; margin: 0; }
h1.doc-title { font-size: 21pt; text-align: left; margin: 0 0 6pt 0; line-height: 1.2; }
p.doc-meta { margin: 0 0 14pt 0; }
h2 { font-size: 16pt; margin: 22pt 0 8pt 0; text-align: left; }
h3 { font-size: 13pt; margin: 16pt 0 6pt 0; text-align: left; }
p { margin: 6pt 0; }
ul, ol { margin: 6pt 0; padding-left: 22pt; }
li { margin: 2pt 0; }
table { width: 100%; border-collapse: collapse; margin: 10pt 0; font-size: 10.5pt;
        text-align: left; }
th, td { border: 1px solid #000; padding: 4pt 6pt; vertical-align: top; }
th { font-weight: normal; }
td { overflow-wrap: break-word; }
code { font-family: Consolas, "Courier New", monospace; font-size: 10pt; }
pre { background: #f2f2f2; padding: 8pt 10pt; font-size: 9pt; line-height: 1.4;
      white-space: pre-wrap; text-align: left; }
pre code { background: none; }
figure { margin: 14pt 0; text-align: center; page-break-inside: avoid; }
figure img { max-width: 100%; }
figcaption { font-style: italic; font-size: 11pt; text-align: left; margin-top: 6pt; }
.cover { background: #fff; text-align: center; padding: 1.5cm 1cm 1cm 1cm;
         page-break-after: always; }
.cover h1 { font-size: 15pt; margin: 0; letter-spacing: 0.5pt; }
.cover .founded { font-size: 12pt; margin: 4pt 0 26pt 0; }
.cover .faculty { font-size: 14pt; font-weight: bold; margin: 0; }
.cover .school { font-size: 11.5pt; font-weight: bold; margin: 2pt 0 14pt 0; }
.cover img.shield { width: 250px; margin: 4pt 0 12pt 0; }
.cover .work-title { font-size: 20pt; font-weight: bold; margin: 0 0 4pt 0; line-height: 1.25; }
.cover .work-sub { font-style: italic; font-size: 12pt; margin: 0 0 10pt 0; }
.cover .group { font-size: 14pt; font-weight: bold; margin: 0 0 4pt 0; }
.cover .label { font-size: 12pt; font-weight: bold; margin: 8pt 0 2pt 0; }
.cover .names p { margin: 1pt 0; font-size: 12pt; }
.toc { list-style: none; padding-left: 0; }
.toc li { display: flex; align-items: baseline; gap: 4pt; margin: 1pt 0; text-align: left; }
.toc .dots { flex: 1; border-bottom: 1px dotted #000; height: 1em; }
.toc-title { font-size: 20pt; font-weight: bold; margin: 0 0 14pt 0; text-align: left; }
"""

COVER_HTML = (
    '<div class="cover">\n<h1>UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS</h1>\n'
    '<p class="founded">Fundada en 1551</p>\n'
    '<p class="faculty">FACULTAD DE INGENIER\u00cdA DE SISTEMAS E INFORM\u00c1TICA</p>\n'
    '<p class="school">ESCUELA PROFESIONAL DE INGENIER\u00cdA DE SOFTWARE \u2013 LIMA</p>\n'
    '<img class="shield" src="escudo-unmsm.jpg" alt="Escudo UNMSM" />\n'
    f'<p class="work-title">{COVER_TITLE}</p>\n'
    f'<p class="work-sub">{COVER_SUB}</p>\n'
    '<p class="group">Grupo 04</p>\n<p class="label">Estudiantes:</p>\n<div class="names">'
    + "".join(f"<p>{s}</p>" for s in STUDENTS)
    + "</div>\n<p class=\"label\">Docente:</p>\n<div class=\"names\">"
    "<p>Candela Arce, David Felix</p></div>\n<p class=\"label\">Asignatura:</p>\n"
    "<div class=\"names\"><p>Taller de construcci\u00f3n de software web</p>"
    "<p>Lima \u2014 2026</p></div>\n</div>\n"
)


def build_figures(text):
    """Convierte '**leyenda** + ![](src)' (1 o más imágenes) en <figure> numeradas."""
    lines = text.split("\n")
    out, i, n = [], 0, 0
    while i < len(lines):
        m_cap = re.match(r"^\*\*(.+?)\*\*\s*$", lines[i])
        if m_cap and i + 1 < len(lines) and lines[i + 1].strip() == "":
            j = i + 2
            imgs = []
            while j < len(lines):
                mi = re.match(r"^!\[(.*?)\]\((.*?)\)\s*$", lines[j])
                if not mi:
                    break
                imgs.append((mi.group(1), mi.group(2)))
                j += 1
                if j < len(lines) and lines[j].strip() == "":
                    j += 1
            if imgs:
                for k, (alt, src) in enumerate(imgs):
                    n += 1
                    cap = m_cap.group(1) + (" (continuaci\u00f3n)" if k else "")
                    out.append(
                        f'<figure><img src="{src}" alt="{alt}" />'
                        f"<figcaption>Figura {n}. {cap}</figcaption></figure>"
                    )
                i = j
                continue
        m_img = re.match(r"^!\[(.*?)\]\((.*?)\)\s*$", lines[i])
        if m_img and (i == 0 or lines[i - 1].strip() == ""):
            # Imagen sola (sin leyenda previa): usa el alt como leyenda
            n += 1
            out.append(
                f'<figure><img src="{m_img.group(2)}" alt="{m_img.group(1)}" />'
                f"<figcaption>Figura {n}. {m_img.group(1)}</figcaption></figure>"
            )
            i += 1
            continue
        out.append(lines[i])
        i += 1
    return "\n".join(out)


def load_body():
    text = MD.read_text(encoding="utf-8")
    lines = text.split("\n")
    start = next(i for i, ln in enumerate(lines) if ln.startswith("| Dato"))
    return build_figures("\n".join(lines[start:]))


def headings(body_md):
    return [ln[3:].strip() for ln in body_md.split("\n") if ln.startswith("## ")]


def render(toc):
    body_md = load_body()
    html_body = markdown.markdown(
        body_md, extensions=["tables", "fenced_code", "sane_lists"]
    )
    toc_items = "".join(
        f'<li><span>{t}</span><span class="dots"></span><span>{p or ""}</span></li>'
        for t, p in toc
    )
    return (
        '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" />\n'
        f"<title>{COVER_TITLE} \u2014 Grupo 04</title><style>{CSS}</style></head><body>\n"
        f"{COVER_HTML}\n"
        '<h1 class="toc-title">\u00cdndice</h1>\n'
        f'<ul class="toc">{toc_items}</ul>\n'
        f'<h1 class="doc-title">{COVER_TITLE}</h1>\n'
        "<p class=\"doc-meta\"><b>Actividad pr\u00e1ctica \u2014 Integraci\u00f3n "
        "frontend y backend.</b> <b>Grupo:</b> 04 <b>Fecha:</b> noviembre de 2026</p>\n"
        f"{html_body}\n</body></html>"
    )


def locate_pages(heads):
    from pypdf import PdfReader

    reader = PdfReader(str(PASS1))
    norm = lambda s: re.sub(r"\s+", " ", s).lower()
    page_texts = [norm(p.extract_text() or "") for p in reader.pages]
    # Fragmento inicial del cuerpo de cada sección (el título también está en el índice)
    body_md = load_body().split("\n")
    frags = []
    for idx, ln in enumerate(body_md):
        if ln.startswith("## "):
            frag = ""
            for nxt in body_md[idx + 1 :]:
                s = nxt.strip()
                if not s or s.startswith(("!", "<")):
                    continue
                s = re.sub(r"^(\d+\.\s*|[-*#>|\|]+\s*)", "", s)
                s = re.sub(r"[*_`]", "", s).strip()
                if len(s) >= 12:
                    frag = norm(s)[:45]
                    break
            frags.append(frag)
    toc = []
    for h, frag in zip(heads, frags):
        page = None
        if frag:
            for i, txt in enumerate(page_texts):
                if frag in txt:
                    page = i + 1
                    break
        toc.append((h, page))
    return toc, len(reader.pages)


def stamp(total):
    from io import BytesIO

    from pypdf import PdfReader, PdfWriter
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    W, H = A4
    reader = PdfReader(str(PDF.with_name(".informe-base.pdf")))
    writer = PdfWriter()
    for i, page in enumerate(reader.pages):
        target = writer.add_page(page)
        if i > 0:  # portada sin encabezado ni pie
            buf = BytesIO()
            c = canvas.Canvas(buf, pagesize=A4)
            c.setFont("Times-Italic", 10)
            c.drawRightString(W - 70.87, H - 45, HEADER_TXT)
            c.setFont("Times-Roman", 10.5)
            c.drawCentredString(W / 2, 40, f"P\u00e1gina {i + 1} de {total}")
            c.save()
            buf.seek(0)
            target.merge_page(PdfReader(buf).pages[0])
    with open(PDF, "wb") as f:
        writer.write(f)
    print("PDF final:", PDF, "páginas:", total)


def main():
    mode = sys.argv[1]
    if mode == "pass1":
        toc = [(h, None) for h in headings(load_body())]
        HTML.write_text(render(toc), encoding="utf-8")
        print("HTML pass1 listo:", HTML)
    elif mode == "analyze":
        toc, total = locate_pages([h for h, _ in json.loads(sys.argv[2])] if len(sys.argv) > 2 else headings(load_body()))
        TOC_JSON.write_text(
            json.dumps({"toc": toc, "total": total}, ensure_ascii=False), encoding="utf-8"
        )
        print("TOC:", TOC_JSON, "total:", total)
    elif mode == "pass2":
        data = json.loads(TOC_JSON.read_text(encoding="utf-8"))
        HTML.write_text(render([tuple(x) for x in data["toc"]]), encoding="utf-8")
        print("HTML pass2 listo")
    elif mode == "stamp":
        stamp(int(sys.argv[2]))


if __name__ == "__main__":
    main()
