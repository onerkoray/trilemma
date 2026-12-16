"""Render the editable note with Playwright and frozen, tested JSON artifacts."""

from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((root / name).read_text(encoding="utf8"))


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=["--disable-gpu", "--disable-dev-shm-usage"],
    )
    page = browser.new_page()
    page.goto((root / "paper/note.html").as_uri())
    page.emulate_media(media="print")
    page.evaluate(
        """([first,second,cert])=>{
 const table=(id,cols,rows)=>{
 const t=document.getElementById(id);
 for(const name of cols){
 const h=document.createElement("th");h.textContent=name;t.append(h)
 }
 const head=document.createElement("tr")
 head.append(...t.children);t.append(head)
 for(const row of rows){
 const tr=t.insertRow()
 if(row.at(-1)==="outside")tr.className="out"
 for(const val of row)tr.insertCell().textContent=val
 }
 }
 const x=t=>50+(t+16)*35,y=p=>149-132*p
 const d=first.result
 document.getElementById("curve").innerHTML=`<svg viewBox="0 0 630 193" xmlns="http://www.w3.org/2000/svg">
 <g fill="#5e6470" font-family="Liberation Sans,sans-serif" font-size="12">
 ${[0,.5,1].map(v=>`<path stroke="#d9dce6" d="M50 ${y(v)}H610"/><text text-anchor="end" x="42" y="${y(v)+4}">${100*v}%</text>`).join("")}
 ${[-16,-12,-8,-4,0].map(v=>`<text x="${x(v)}" y="167" text-anchor="middle">${v}</text>`).join("")}
 <text x="330" y="188" text-anchor="middle">Log₁₀ match rate</text></g>
 <path d="M${d.curve.map(v=>x(v.rarity)+","+y(v.full)).join(" L")} V149 H50 Z" fill="#eceff8"/>
 <path d="M${d.curve.map(v=>x(v.rarity)+","+y(v.full)).join(" L")}" stroke="#2b47b5" stroke-width="2.5" fill="none"/>
 <circle cx="${x(d.peak.rarity)}" cy="${y(d.peak.full)}" r="4.6" fill="#935200"/>
 <path d="M${x(d.peak.rarity)-6} ${y(d.peak.full)}H350L335 36" fill="none" stroke="#935200"/>
 <text x="330" y="40" font-family="Liberation Sans" font-size="13" text-anchor="end" fill="#935200">Maximum 98.9543%</text></svg>`
 table("peak",["Quantity","Lower endpoint","Upper endpoint"],[["Rate r",...cert.peak.rate],["Maximum X",...cert.peak.full]])
 table("cycle",["Selection pool","All red","Mixed","Bayes factor","Posterior"],["matching","observers"].map((v,i)=>[i?"All observers":"Red observers",...["all","some","bayesFactor","posterior"].map(k=>second.result[v][k].toFixed(6))]))
 table("neal",["V","Mean","Printed","Lower bound","Upper bound","Bin"],cert.neal.rows.map(v=>[v.volume,v.component==="p1"?"p₁":"f₁",v.printed,v.lower,v.upper,v.status]))
 }""",
        [
            read("replication/ordering.json"),
            read("replication/cycles.json"),
            read("public/data/enclosures-v1.json"),
        ],
    )
    gaps = page.evaluate(
        """async()=>{await document.fonts.ready;return [...document.querySelectorAll('footer')].map(f=>Math.round(f.getBoundingClientRect().top-f.previousElementSibling.getBoundingClientRect().bottom))}"""
    )
    print("Footer clearance in CSS pixels", gaps)
    if min(gaps) < 12:
        raise SystemExit("Page overflow. Check the print fonts and layout.")
    page.pdf(
        path=root / "public/paper.pdf",
        print_background=True,
        prefer_css_page_size=True,
        tagged=True,
    )
    browser.close()
