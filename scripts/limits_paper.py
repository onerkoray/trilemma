"""Build Research Note 03 from checked numerical artifacts."""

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
    page.goto((root / "paper/limits.html").as_uri())
    page.emulate_media(media="print")
    page.evaluate(
        """([fixture,bench])=>{
 function table(id,cols,values){
 const el=document.getElementById(id),tr=el.createTHead().insertRow()
 for(const x of cols){const th=document.createElement('th');th.textContent=x;tr.append(th)}
 const body=el.createTBody()
 for(const row of values){
 const tr=body.insertRow()
 for(const val of row){const td=tr.insertCell();td.textContent=val;if(Number(val)<0)td.className='out'}
 }
 }
 table("margins",["Representation","Memory","Speed","Heat","Signals"],fixture.result.rows.map((r,i)=>[["Logical register","Dense vector","Indexed vector"][i],...["memory","speed","heat","signal"].map(k=>r.margins[k].toFixed(3))]))
 table("lloyd",["Quantity","Printed","Recomputed"],[["Transitions per second","5.4258e50","rate"],["Temperature (K)","5.87e8","photonK"],["Entropy (J/K)","2.04e8","entropy"],["Information (bits)","2.13e31","photonBits"]].map(([key,p,k])=>[key,p,bench[k].toExponential(6)]))
 }""",
        [read("replication/limits.json"), read("public/data/lloyd-v1.json")],
    )
    gaps = page.evaluate(
        """async()=>{await document.fonts.ready;return [...document.querySelectorAll('footer')].map(f=>Math.round(f.getBoundingClientRect().top-f.previousElementSibling.getBoundingClientRect().bottom))}"""
    )
    print("Footer clearance", gaps)
    if len(gaps) != 3 or min(gaps) < 12:
        raise SystemExit("Check page fit")
    page.pdf(
        path=root / "public/limits.pdf",
        print_background=True,
        prefer_css_page_size=True,
        tagged=True,
    )
    b.close()
