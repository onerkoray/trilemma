"""Optional Playwright integration test against a running local server."""

import os
import subprocess
from pathlib import Path
import sys
import csv
import json
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173"
assert __debug__
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=["--disable-gpu", "--disable-dev-shm-usage"],
    )
    page = browser.new_page(permissions=["clipboard-read", "clipboard-write"])
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "request",
        lambda req: (
            errors.append(req.url) if not req.url.startswith(url + "/") else None
        ),
    )
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)
    page.set_default_timeout(5000)

    def sizes():
        for width in [1340, 1024, 768, 390, 320]:
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), (width, page.url, page.evaluate("document.documentElement.scrollWidth"))

    page.goto(url + "/lab/")
    for tab, model in [
        ("atlas", "atlas"),
        ("selection", "selection"),
        ("neal", "neal"),
        ("observers", "compare"),
        ("evidence", "compare"),
        ("trees", "tree"),
        ("cost", "cascade"),
        ("physics", "resources"),
        ("library", None),
    ]:
        page.click(f'#tabs [href="#{tab}"]')
        page.wait_for_selector(f'#tabs [href="#{tab}"][aria-current]')
        sizes()
        if not model:
            assert page.locator(".read a").count() == 17
            continue
        assert not page.is_visible("#error"), page.inner_text("#error")
        if tab == "atlas":
            assert page.locator("[data-pick]").count() == 169
            page.click('[data-pick="44"]')
            page.keyboard.press("ArrowRight")
            assert page.get_attribute('[data-pick="45"]', "aria-pressed") == "true"
            page.select_option('[data-axis="local"]', "1")
            page.select_option('[data-field="target"]', "sim")
        if tab == "selection":
            page.fill('[data-cell="2,1"]', "3")
            page.select_option('[data-field="mode"]', "gate")
        if tab == "neal":
            page.fill('[data-field="volume"]', "4.5")
        if tab == "observers":
            page.select_option("#preset", "Rare giant")
            page.fill('[data-cell="1,0"]', "-25")
            page.select_option('[data-field="mode"]', "gate")
        if tab == "evidence":
            page.select_option('[data-field="outcome"]', "miss")
            page.fill('[data-field="trials"]', "3")
        if tab == "trees":
            page.focus('[data-field="lambda"]')
            page.keyboard.press("ArrowLeft")
        for ext in ["json", "csv"]:
            with page.expect_download() as item:
                page.click("#" + ext)
            with item.value.path().open() as file:
                if ext == "json":
                    doc = json.load(file)
                    assert doc["model"] == model
                    if tab == "atlas":
                        assert doc["pick"] == 45
                    if tab == "evidence":
                        assert doc["input"]["rows"][1][0] == -25
                    resp = page.request.post(
                        url + "/api/research",
                        data={"model": model, "input": doc["input"]},
                    )
                    assert resp.ok
                    reproduced = json.loads(
                        subprocess.check_output(
                            ["node", "scripts/replay.mjs", str(item.value.path())],
                            cwd=Path(__file__).resolve().parents[1],
                        )
                    )
                    assert reproduced.pop("input") == doc["input"]
                    assert reproduced == resp.json()
                else:
                    data = list(csv.reader(file))
                    assert len(data) > 1 and all(len(x) == len(data[0]) for x in data)
                    if model == "compare":
                        assert len(data) == 42
        before = page.inner_text("#results")
        page.set_input_files(
            "#import",
            {
                "name": "export.json",
                "mimeType": "application/json",
                "buffer": json.dumps(doc).encode(),
            },
        )
        page.wait_for_function(
            "() => document.getElementById('message').textContent.includes('Verified')"
        )
        assert page.inner_text("#results") == before
        page.click("#copy")
        page.wait_for_selector("#message:visible")
        link = page.evaluate("navigator.clipboard.readText()")
        assert link.startswith(url + "/#" + tab + "?v=3")
        page.goto(url + "/")
        page.goto(link)
        page.wait_for_selector(f'#tabs [href="#{tab}"][aria-current]')
        assert page.inner_text("#results") == before
        page.reload()
        assert page.inner_text("#results") == before
        if tab != "observers":
            page.click("#reset")
    page.goto(url + "/#atlas")
    page.wait_for_selector("[data-pick]")
    page.click('[data-pick="6"]')
    expected = page.locator(".ruleBar b").all_text_contents()
    page.click(".jump")
    page.wait_for_selector("#fromObservers")
    assert page.locator("#results .metrics strong").all_text_contents() == expected
    page.click("#fromObservers")
    page.wait_for_selector("#fromObservers")
    page.set_input_files(
        "#import",
        {
            "name": "fake.json",
            "mimeType": "application/json",
            "buffer": json.dumps({**doc, "result": {}}).encode(),
        },
    )
    page.wait_for_function(
        "() => document.getElementById('message').textContent.includes('Import stopped')"
    )
    page.click(".examples a:first-child")
    page.wait_for_function(
        "() => document.querySelector('#results .metrics strong:last-child')!=null && document.querySelector('#results .metrics').innerText.includes('98.43%')"
    )
    page.click(".examples a:nth-child(2)")
    page.wait_for_function(
        "() => document.querySelector('#results .metrics').innerText.includes('33.33%')"
    )
    page.set_input_files(
        "#import",
        str(Path(__file__).resolve().parents[1] / "replication/rare-giant.json"),
    )
    page.wait_for_selector("#preset")
    assert page.input_value('[data-cell="1,0"]') == "-30"
    page.goto(url + "/methods.html")
    sizes()
    page.goto(url + "/classic/")
    sizes()
    page.click("#r-run")
    page.wait_for_selector("#mc-estimate")
    page.click("#stance-form button")
    page.wait_for_selector("#stance-result a")
    page.click("#stance-result a")
    page.wait_for_selector("#permalink-banner:visible")
    assert "Viewing recorded position" in page.inner_text("#permalink-banner")
    sizes()
    for kind in ["local", "full"]:
        page.click("#as-" + kind)
        page.wait_for_selector("#results .metrics")
        values = page.locator("#results .metrics strong").all_text_contents()
        assert values[0] == "50.00%" and values[1 if kind == "local" else 2] == "0%", (
            values
        )
        page.goto(url + "/classic/")
    page.goto(url + "/research/")
    page.wait_for_selector("#bounds tr.outside")
    sizes()
    assert page.locator("#bounds tr").count() == 8
    assert page.locator("#bounds tr.outside").count() == 2
    assert page.inner_text("#ex") == "98.43%"
    assert page.inner_text("#ssa") == "0.99%" and page.inner_text("#sia") == "0.01%"
    pdf = page.request.get(url + "/paper.pdf")
    assert pdf.headers["content-type"] == "application/pdf" and pdf.body().startswith(
        b"%PDF"
    )
    page.select_option("#mode", "pair")
    assert page.locator("#cRow").is_hidden()
    page.select_option("#mode", "ordered")
    page.focus("#red")
    page.keyboard.press("ArrowRight")
    assert page.input_value("#red") == "4"
    page.click("#copy")
    cached = page.evaluate("navigator.clipboard.readText()")
    page.goto(url + "/")
    page.goto(cached)
    page.wait_for_selector("#bounds tr")
    assert page.input_value("#red") == "4" and page.input_value("#mode") == "ordered"
    page.click("#reset")
    for button, model in [("save", "ordering"), ("save2", "cycles"), ("csv", "csv")]:
        with page.expect_download() as item:
            page.click("#" + button)
        path = item.value.path()
        if model == "csv":
            assert len(path.read_text().splitlines()) == 322
            continue
        doc = json.loads(path.read_text())
        assert doc["model"] == model
        api = page.request.post(
            url + "/api/research", data={"model": model, "input": doc["input"]}
        )
        replay = json.loads(
            subprocess.check_output(
                ["node", "scripts/replay.mjs", str(path)],
                cwd=Path(__file__).resolve().parents[1],
            )
        )
        assert replay.pop("input") == doc["input"] and replay == api.json()
    page.click("#open")
    page.wait_for_function(
        "() => document.querySelector('#results .metrics')?.innerText.includes('98.43%')"
    )
    page.goto(url + "/research/?mode=invalid&red=40")
    page.wait_for_function(
        "() => document.querySelector('#status').textContent.includes('Invalid')"
    )
    assert page.input_value("#red") == "3"
    print(
        "PASS research note, both experiments, replays, data table, invalid query, selection handoff and PDF"
    )
    page.goto(url + "/lab/")
    page.click('a[href="/quantum/"]')
    page.wait_for_selector("#counts tr", state="attached")
    assert page.inner_text("#pvalue") == "0.039078"
    assert page.inner_text("#post") == "50.00%"
    assert page.locator("#catalog tr").count() == 6
    page.click("details summary >> nth=0")
    sizes()
    for i, count in enumerate([4, 8, 8, 8, 8, 8]):
        page.locator("#catalog button").nth(i).click()
        assert page.locator("#counts tr").count() == count
        assert page.inner_text("#source")
        assert page.input_value("#ppm") == ("0" if i < 2 else "630")
    sizes()
    page.click("#different")
    assert page.inner_text("#bf") == "3.2625"
    p = page.inner_text("#pvalue")
    page.focus("#visibility")
    for _ in range(6):
        page.keyboard.press("ArrowLeft")
    assert page.inner_text("#bf") == "-1.8486" and page.inner_text("#pvalue") == p
    page.click("#swap")
    assert page.inner_text("#bf") == "1.8486"
    page.click("#fair")
    assert page.inner_text("#bf") == "1.8486" and page.inner_text("#pvalue") != p
    page.click("#copy")
    page.wait_for_function("() => document.querySelector('#copy').innerText==='Copied'")
    setup = page.evaluate("navigator.clipboard.readText()")
    page.goto(url + "/")
    page.goto(setup)
    page.wait_for_function("() => document.querySelector('#bf').innerText==='1.8486'")
    with page.expect_download() as item:
        page.click("#save")
    path = item.value.path()
    doc = json.loads(path.read_text())
    assert doc["model"] == "bell" and doc["input"]["visibility"] == 0.74
    api = page.request.post(
        url + "/api/research", data={"model": "bell", "input": doc["input"]}
    )
    replay = json.loads(
        subprocess.check_output(
            ["node", "scripts/replay.mjs", str(path)],
            cwd=Path(__file__).resolve().parents[1],
        )
    )
    assert replay.pop("input") == doc["input"] and replay == api.json()
    page.click("#same")
    assert page.inner_text("#post") == "50.00%"
    page.click("#reset")
    assert page.input_value("#run") == "delft-1"
    for name, lines in [("cells", 45), ("runs", 7)]:
        r = page.request.get(url + "/data/bell-" + name + "-v1.csv")
        assert len(r.text().splitlines()) == lines
    response = page.request.get(url + "/bell.pdf")
    assert response.headers[
        "content-type"
    ] == "application/pdf" and response.body().startswith(b"%PDF")
    page.goto(url + "/")
    page.goto(url + "/quantum/#visibility=4")
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Invalid')"
    )
    assert page.input_value("#visibility") == "80"
    print(
        "PASS six Bell runs, table, two predictors, setup, CSV and PDF responses, API, CLI and invalid inputs"
    )

    page.goto(url + "/studies/")
    page.wait_for_selector("#launch")
    assert page.locator(".item").count() == 14
    sizes()
    page.set_viewport_size({"width": 1340, "height": 920})
    page.click("#theme")
    assert page.get_attribute("html", "data-theme") == "dark"
    page.reload()
    page.wait_for_selector("#launch")
    assert page.get_attribute("html", "data-theme") == "dark"
    page.click("#filters button:nth-child(2)")
    assert page.locator(".item").count() == 4
    page.keyboard.press("/")
    assert page.evaluate("document.activeElement.id") == "find"
    page.keyboard.type("Bell")
    assert page.locator(".item").count() == 1
    page.fill("#find", "noresultszzz")
    assert page.is_visible("#empty")
    page.keyboard.press("Escape")
    assert page.locator(".item").count() == 14
    page.click(".item[data-id=limits]")
    page.keyboard.press("ArrowDown")
    assert page.get_attribute("#launch", "href") == "/quantum/"
    page.keyboard.press("ArrowUp")
    assert page.get_attribute("#launch", "href") == "/limits/"
    for i in range(14):
        page.locator(".item").nth(i).click()
        assert page.locator(".item[aria-current]").count() == 1
        assert page.locator("#detail table").count() == 1
        for link in page.locator("#detail a").all():
            address = link.get_attribute("href").split("#")[0]
            assert address.startswith("/")
            response = page.request.get(url + address)
            assert response.ok
            if address.endswith(".pdf"):
                assert response.body().startswith(b"%PDF")
    page.click(".item[data-id=limits]")
    page.click("#launch")
    page.wait_for_selector(".stripe")
    sizes()
    assert page.get_attribute("html", "data-theme") == "dark"
    assert "54" in page.inner_text("#frontier")
    page.select_option("#preset", "reversible")
    assert "133" in page.inner_text("#frontier")
    page.select_option("#preset", "horizon")
    assert page.inner_text("#regime") == "Outside model"
    assert page.locator(".stripe").count() == 0
    page.click("#reset")
    page.fill("#supportBits", "110")
    assert page.is_disabled("#json")
    page.fill("#qubits", "130")
    assert not page.is_disabled("#json")
    page.click("#copy")
    page.wait_for_function(
        "() => document.querySelector('#status').textContent.includes('copied')"
    )
    setup = page.evaluate("navigator.clipboard.readText()")
    page.goto(url + "/")
    page.goto(setup)
    page.wait_for_selector(".stripe")
    assert page.input_value("#qubits") == "130"
    for kind in ["csv", "json"]:
        with page.expect_download() as item:
            page.click("#" + kind)
        path = item.value.path()
        if kind == "csv":
            rows = list(csv.reader(path.read_text().splitlines()))
            assert len(rows) == 4 and all(len(x) == 10 for x in rows)
        else:
            doc = json.loads(path.read_text())
            assert doc["model"] == "limits" and doc["input"]["qubits"] == 130
            api = page.request.post(
                url + "/api/research", data={"model": "limits", "input": doc["input"]}
            )
            replay = json.loads(
                subprocess.check_output(
                    ["node", "scripts/replay.mjs", str(path)],
                    cwd=Path(__file__).resolve().parents[1],
                )
            )
            assert replay.pop("input") == doc["input"] and replay == api.json()
    page.click("#reset")
    page.set_input_files("#file", str(path))
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Verified')"
    )
    assert page.input_value("#qubits") == "130"
    wrong = {**doc, "result": {}}
    page.set_input_files(
        "#file",
        {
            "name": "different.json",
            "mimeType": "application/json",
            "buffer": json.dumps(wrong).encode(),
        },
    )
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Import stopped')"
    )
    assert page.input_value("#qubits") == "130"
    page.click("#theme")
    page.goto(url + "/")
    page.goto(url + "/limits/#qubits=0")
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Invalid')"
    )
    assert page.input_value("#qubits") == "100"
    print(
        "PASS directory, search, navigation, dark theme, limits comparison, export and replay"
    )
    page.goto(url + "/studies/")
    page.wait_for_selector("#launch")
    assert page.get_attribute("#launch", "href") == "/measure/"
    page.click("#launch")
    page.wait_for_selector("#chart svg")
    sizes()
    assert "90.09%" in page.inner_text("#values")
    assert page.locator("#values .lead").count() == 4
    for preset in ["reverse", "steady", "immortal", "delayOnly"]:
        page.select_option("#preset", preset)
        assert page.locator("#chart polyline").count() == 2
    assert "88.89%" in page.inner_text("#values")
    page.select_option("#target", "ordinary")
    page.click("#copy")
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('copied')"
    )
    setup = page.evaluate("navigator.clipboard.readText()")
    page.goto(url + "/")
    page.goto(setup)
    page.wait_for_selector("#chart svg")
    assert page.input_value("#logRate") == ""
    assert page.input_value("#delay") == "3"
    for kind in ["csv", "json"]:
        with page.expect_download() as item:
            page.click("#" + kind)
        path = item.value.path()
        if kind == "csv":
            rows = list(csv.reader(path.read_text().splitlines()))
            assert len(rows) > 12 and all(len(x) == 15 for x in rows)
            assert rows[-1][7] == "limit"
        else:
            doc = json.loads(path.read_text())
            assert doc["model"] == "measure" and doc["input"]["logRate"] is None
            api = page.request.post(
                url + "/api/research", data={"model": "measure", "input": doc["input"]}
            )
            # The CLI verifies browser floats with the project tolerance, then
            # the local server and CLI (same runtime) must agree exactly.
            replay = json.loads(
                subprocess.check_output(
                    ["node", "scripts/replay.mjs", str(path)],
                    cwd=Path(__file__).resolve().parents[1],
                )
            )
            assert replay.pop("input") == doc["input"] and replay == api.json()
    page.click("#reset")
    page.set_input_files("#file", str(path))
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Verified')"
    )
    assert page.input_value("#delay") == "3"
    doc["result"]["limit"]["box"]["simulation"] = 0.93
    page.set_input_files(
        "#file",
        {
            "name": "changed.json",
            "mimeType": "application/json",
            "buffer": json.dumps(doc).encode(),
        },
    )
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Import stopped')"
    )
    page.fill("#delay", "-1")
    assert page.is_hidden("#results") and page.is_disabled("#json")
    page.click("#reset")
    page.fill("#cutoff", "0")
    assert page.is_visible("#results")
    page.goto(url + "/measure/#growth=0")
    page.wait_for_function(
        "() => document.querySelector('#status').innerText.includes('Invalid')"
    )
    print(
        "PASS measure scenarios, setup replay, API, exports, invalid inputs and modified results"
    )

    page.goto(url + "/")
    page.wait_for_selector(".bar")
    sizes()
    page.set_viewport_size({"width": 1340, "height": 900})
    text = page.inner_text("#overview")
    for value in ["Ordinary 75.05%", "Fluctuation 90.09%", "0.99%", "0.01%", "98.43%", "50.00%", "18.25% to 81.75%", "196 wins in 245 trials"]:
        assert value in text, value
    for link in page.locator("#overview a, header a").all():
        address = link.get_attribute("href").split("#")[0]
        if address.startswith("/"):
            response = page.request.get(url + address)
            assert response.ok, address
            if address.endswith(".pdf"):
                assert response.body().startswith(b"%PDF")
    page.goto(url + "/#study=bell")
    page.wait_for_url(url + "/studies/#study=bell")
    page.wait_for_selector("#launch")
    assert page.get_attribute("#launch", "href") == "/quantum/"
    page.goto(url + "/#library")
    page.wait_for_url(url + "/lab/#library")
    print("PASS overview figures from the engines, links, report and old directory links")
    assert not errors, errors
    print(
        "PASS 8 experiment views, reading room, methods, 5 widths, local API, exports, setup links, original position registry and permalink, no console errors or external requests"
    )
    browser.close()
