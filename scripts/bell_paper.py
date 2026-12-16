"""Build Research Note 02 with the two tables and chart linked to checked data."""

import os
import csv
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with (root / "public/data/bell-runs-v1.csv").open(encoding="utf-8") as fp:
    rows = list(csv.DictReader(fp))
if len(rows) != 6:
    raise ValueError("Unexpected dataset")
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=["--disable-gpu", "--disable-dev-shm-usage"],
    )
    page = browser.new_page()
    page.goto((root / "paper/bell.html").as_uri())
    page.emulate_media(media="print")
    page.evaluate(
        """rows=>{
 const t=document.getElementById("results")
 const head=t.createTHead().insertRow()
 for(const v of ["Run","Wins","Trials","Fair tail","Reference","Reported"]){
 const h=document.createElement("th")
 h.textContent=v
 head.append(h)
 }
 const name=v=>v.replace("delft-","Delft ").replace("munich-","Munich ")
 const f=x=>Number(x)<.0001?Number(x).toExponential(4):Number(x).toPrecision(5)
 const body=t.createTBody()
 for(const r of rows){
 const tr=body.insertRow()
 for(const v of [name(r.run),r.wins,r.trials,f(r.ideal_tail),f(r.reference_tail),r.reported])tr.insertCell().textContent=v
 }
 const x=v=>152+v/21000*401
 document.getElementById("cross").innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 635 193" font-family="Liberation Sans,sans-serif" font-size="13" fill="#111318">
 ${rows.map((r,i)=>`<g transform="translate(0,${8+26*i})"><text x="0" y="11">${name(r.run)}</text>
 <rect x="152" width="401" height="13" fill="#f6f7fa"/><rect x="152" width="${x(+r.crossing_ppm)-152}" height="13" fill="#2b47b5"/>
 ${i>1?`<path d="M${x(630)} -2v17" stroke="#d2782a" stroke-width="3"/>`:""}
 <text x="620" y="11" text-anchor="end">${Number(r.crossing_ppm).toLocaleString("en-US")}</text></g>`).join("")}
 ${[0,5000,10000,15000,20000].map(v=>`<text x="${x(v)}" y="176" text-anchor="middle">${v.toLocaleString("en-US")}</text>`).join("")}
 <text x="620" y="176" text-anchor="end">ppm</text></svg>`
 }""",
        rows,
    )
    gaps = page.evaluate(
        """async()=>{await document.fonts.ready;return [...document.querySelectorAll('footer')].map(f=>Math.round(f.getBoundingClientRect().top-f.previousElementSibling.getBoundingClientRect().bottom))}"""
    )
    print("Footer clearance", gaps)
    if len(gaps) != 4 or min(gaps) < 12:
        raise SystemExit("Check page fit")
    page.pdf(
        path=root / "public/bell.pdf",
        print_background=True,
        prefer_css_page_size=True,
        tagged=True,
    )
    browser.close()
