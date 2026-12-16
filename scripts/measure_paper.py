"""Build Research Note 04 from checked numerical artifacts."""

from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def read(p):
    return json.loads((root / p).read_text(encoding="utf8"))


with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=["--disable-gpu", "--disable-dev-shm-usage"],
    )
    page = b.new_page()
    page.goto((root / "paper/measure.html").as_uri())
    page.emulate_media(media="print")
    page.evaluate(
        """({curve,limit})=>{
 const svg=(s,h)=>'<svg viewBox="0 0 624 '+h+'" font-family="Liberation Sans" font-size="12" fill="#5e6470">'+s+'</svg>';
 let art='';
 for (let h=0;h<2;h++){
   let x=16+315*h;
   art+='<text x="'+x+'" y="17" font-weight="bold">'+(h?'Box':'Triangle')+'</text><text x="'+x+'" y="40">'+(h?'t ≤ 5, a ≤ 5':'t + a ≤ 5')+'</text><text x="'+x+'" y="69">Age ↑</text><text x="'+x+'" y="94">Launch →</text>';
   for(let t=0;t<6;t++)for(let a=0;a<6;a++)art+='<circle cx="'+(x+117+19*t)+'" cy="'+(103-18*a)+'" r="6" fill="'+(h||t+a<=5?'#2b47b5':'#d9dce6')+'"/>';
 }
 document.getElementById('windows').innerHTML=svg(art,116)+'<figcaption>Figure 1. Green dots mark included (launch, age) pairs at T = 5. Dot size does not encode weight.</figcaption>';
 const table=document.getElementById('results');
 table.innerHTML='<thead><tr><th>Window</th><th>Ordinary</th><th>Simulated</th><th>Fluctuation</th></tr></thead>';
 for(const [label,row] of [[128,curve.at(-1)],['limit',limit]])for(const rule of ['triangle','box']){
 const tr=table.insertRow();tr.insertCell().textContent=rule+' · '+label;
 for(const k of ['ordinary','simulation','fluctuation']){
 const cell=tr.insertCell();cell.textContent=(100*row[rule][k]).toFixed(3)+'%';
 if(k===row[rule].dominant)cell.style.cssText='color:#2b47b5;font-weight:bold;background:#eceff8';
 }
 }
 let plot='';
 const x=t=>47+556*t/128,y=p=>117-105*p;
 for(const n of [0,.5,1])plot+='<path d="M47 '+y(n)+'H603" stroke="#d9dce6"/><text x="40" text-anchor="end" y="'+(y(n)+4)+'">'+n*100+'%</text>';
 for(const t of [0,5,32,64,96,128])plot+='<text text-anchor="middle" x="'+x(t)+'" y="136">'+t+'</text>';
 for(const rule of ['triangle','box'])plot+='<polyline fill="none" stroke-width="2.4" stroke="'+(rule==='box'?'#935200" stroke-dasharray="6 3':'#2b47b5')+'" points="'+curve.map(r=>x(r.t)+','+y(r[rule].simulation)).join(' ')+'"/>';
 document.getElementById("plot").innerHTML=svg(plot,145)+'<figcaption>Figure 2. Simulated share by cutoff tick T. The solid triangle and dashed box first admit copies at tick 5. The lines connect sampled integer ticks. Limiting values appear separately above.</figcaption>';
 }""",
        read("replication/measure.json")["result"],
    )
    gaps = page.evaluate(
        """async()=>{await document.fonts.ready;return [...document.querySelectorAll('footer')].map(f=>Math.round(f.getBoundingClientRect().top-f.previousElementSibling.getBoundingClientRect().bottom))}"""
    )
    print("Footer clearance", gaps)
    if len(gaps) != 3 or min(gaps) < 12:
        raise SystemExit("Check page fit")
    page.pdf(
        path=root / "public/measure.pdf",
        print_background=True,
        prefer_css_page_size=True,
        tagged=True,
    )
    b.close()
