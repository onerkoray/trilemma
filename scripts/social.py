"""Draw public/social.png, the 1200 x 630 card shown when a Trilemma link is shared.

The card states the home page's question and draws Part I from the engine's limiting
shares, so the numbers on it are the ones the site computes. Run after a model change:
    python scripts/social.py
Needs Node 22+ and Playwright with Chromium.
"""

import base64
import json
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
JS = 'import("./public/engine/measure.mjs").then(m=>console.log(JSON.stringify(m.measure(m.measureDefault).limit)))'
limit = json.loads(subprocess.run(["node", "-e", JS], cwd=ROOT, check=True, capture_output=True, text=True).stdout)


def font(name):
    return base64.b64encode((ROOT / "public/fonts" / name).read_bytes()).decode()


NAMES = {"ordinary": "Ordinary", "simulation": "Simulated", "fluctuation": "Fluctuation"}
COLORS = {"ordinary": "#8b919a", "simulation": "#2b47b5", "fluctuation": "#c88626"}


def bar(label, r):
    d = r["dominant"]
    segs = "".join(
        f'<i style="width:{r[k] * 100:.3f}%;background:{COLORS[k]}"></i>' for k in ("ordinary", "simulation", "fluctuation")
    )
    return (
        f'<div class="row"><span>{label}</span><b>{NAMES[d]} {r[d] * 100:.2f}%</b>'
        f'<div class="track">{segs}</div></div>'
    )


html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Inter;src:url(data:font/woff2;base64,{font("inter.woff2")}) format("woff2");font-weight:100 900}}
@font-face{{font-family:Mono;src:url(data:font/woff2;base64,{font("jetbrains-mono.woff2")}) format("woff2")}}
*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;background:#fff;color:#111318;font-family:Inter;padding:64px 72px;display:flex;flex-direction:column}}
.brand{{display:flex;align-items:center;gap:12px;font-size:24px;font-weight:650;letter-spacing:-.02em}}
.brand small{{font-size:18px;font-weight:450;color:#5e6470}}
h1{{font-size:50px;line-height:1.1;letter-spacing:-.035em;font-weight:650;margin-top:40px;max-width:980px}}
.bars{{margin-top:auto;display:grid;gap:22px}}
.row{{display:grid;grid-template-columns:1fr auto;gap:8px 16px;font-size:22px}}
.row b{{font-family:Mono;font-size:21px;font-weight:500}}
.track{{grid-column:1/-1;height:16px;border-radius:5px;background:#eef0f4;display:flex;gap:3px;overflow:hidden}}
.track i{{display:block;height:100%}}
.foot{{margin-top:26px;display:flex;justify-content:space-between;font-size:18px;color:#5e6470}}
.key span{{margin-right:20px}}.key span::before{{content:"";display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:8px;background:var(--c)}}
</style></head><body>
<div class="brand">{(ROOT / "public/favicon.svg").read_text(encoding="utf8").replace("<svg", '<svg width="34" height="34"', 1)}Trilemma <small>simulation studies by Koray Öner</small></div>
<h1>How much of a simulation estimate comes from the counting rule?</h1>
<div class="bars">{bar("Snapshot through time T", limit["triangle"])}{bar("Equal follow-up by age", limit["box"])}</div>
<div class="foot"><div class="key"><span style="--c:{COLORS["ordinary"]}">Ordinary</span><span style="--c:{COLORS["simulation"]}">Simulated</span><span style="--c:{COLORS["fluctuation"]}">Fluctuation</span></div><span>Same records, two exhaustive windows · trilemma.korayoner.dev</span></div>
</body></html>"""

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
    page.set_content(html)
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    page.screenshot(path=str(ROOT / "public/social.png"))
    browser.close()
print("Wrote public/social.png")
