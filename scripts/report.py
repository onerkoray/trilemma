"""Assemble the technical report: four front pages, then notes 04, 01, 02 and 03.

Run after scripts/paper.py, bell_paper.py, limits_paper.py and measure_paper.py.
"""

from pathlib import Path
import io, os
from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

root = Path(__file__).resolve().parents[1]
import sys
from fractions import Fraction
sys.path.insert(0, str(root / "replication"))
from followup import margin, audit
audit()

case = Fraction(2), Fraction(10), 10, Fraction(45,100), Fraction(1,10000)
chart = ['<svg viewBox="0 0 630 112" role="img" aria-label="Fluctuation majority at K from 1 to 8 and from 23 onward"><g font-family="Inter" font-size="11" fill="#111318">']
chart.append('<path d="M34 39 H622" stroke="#788997"/><text x="5" y="42">0</text>')
for k in range(26):
    x = 43 + 22.5*k
    val = float(margin(*case,k))
    h = abs(val)*8.2
    color = "#2b47b5" if val > 0 else "#935200"
    chart.append(f'<rect x="{x-8}" y="{39-h if val>0 else 39}" width="16" height="{h}" fill="{color}"/>')
    if k in [0,1,4,8,9,10,15,20,23,25]:
        chart.append(f'<text x="{x}" y="100" text-anchor="middle">{k}</text>')
for x, label in [(43,"−"),(144,"+"),(390,"−"),(583,"+")]:
    chart.append(f'<text x="{x}" y="11" text-anchor="middle" font-weight="bold">{label}</text>')
chart.append('<text x="4" y="100">K</text><text x="4" y="12">M</text></g></svg>')

parts = [
    ("Part I · Counting observers at infinity (note 04)", "public/measure.pdf"),
    ("Part II · When the middle wins (note 01)", "public/paper.pdf"),
    ("Part III · Bell tests and simulated worlds (note 02)", "public/bell.pdf"),
    ("Part IV · Computational limits (note 03)", "public/limits.pdf"),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=["--disable-gpu", "--disable-dev-shm-usage"],
    )
    page = browser.new_page()
    page.goto((root / "paper/report.html").as_uri())
    page.evaluate("""svg => {
        const node = document.getElementById('lag-figure');
        node.innerHTML = svg;
    }""", ''.join(chart))
    page.emulate_media(media="print")
    gaps = page.evaluate(
        """async()=>{await document.fonts.ready;return [...document.querySelectorAll('footer')].map(f=>Math.round(f.getBoundingClientRect().top-f.previousElementSibling.getBoundingClientRect().bottom))}"""
    )
    print("Footer clearance in CSS pixels", gaps)
    if len(gaps) != 4 or min(gaps) < 12:
        raise SystemExit("Page overflow. Check the print fonts and layout.")
    front = page.pdf(print_background=True, prefer_css_page_size=True, tagged=True)
    browser.close()

out = PdfWriter()
if len(PdfReader(io.BytesIO(front)).pages) != 4:
    raise ValueError("Expected four front pages")
out.append(PdfReader(io.BytesIO(front)), outline_item="Summary, position and follow-up")
out.add_outline_item("Follow-up sensitivity", 2)
out.add_outline_item("Selection across priors", 3)
for title, name in parts:
    out.append(PdfReader(root / name), outline_item=title)
out.add_metadata({"/Title": "What decides a simulated fraction? Trilemma technical report", "/Author": "Koray Öner"})
with open(root / "public/report.pdf", "wb") as f:
    out.write(f)
print("Wrote public/report.pdf with", len(out.pages), "pages")
