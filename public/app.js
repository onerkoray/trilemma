import {
  defaults,
  classify,
  HORN_TEXT,
  log10NIFromCompute,
  runUncertainty,
  twoClass,
  patch1LowerBound,
  kipping,
} from "/engine/index.mjs";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const HORN_COLOR = {
  1: "var(--h1)",
  2: "var(--h2)",
  "1+2": "var(--h12)",
  3: "var(--h3)",
  unresolved: "var(--h0)",
};
const HORN_LABEL = { 1: "Horn 1", 2: "Horn 2", "1+2": "Horns 1+2", 3: "Horn 3", unresolved: "None" };
const STANCE_LABEL = { 1: "Horn 1", 2: "Horn 2", 3: "Horn 3", undecided: "Undecided" };

// ── formatting ─────────────────────────────────────────────────────────────
const sign = (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : 1);
const pow = (l) => `10<sup>${sign(l)}</sup>`;
function prob(p, log10x) {
  if (log10x !== undefined && log10x > 4) return `1 − ${pow(-log10x)}`;
  if (p > 0 && p < 1e-4) return pow(Math.log10(p));
  if (p > 0.9999 && p < 1) return `1 − ${pow(Math.log10(1 - p))}`;
  if (p < 0.5 && 0.5 - p < 5e-4) return `½ − ${pow(Math.log10(0.5 - p))}`;
  return `${(p * 100).toFixed(p < 0.1 || p > 0.9 ? 2 : 1)}%`;
}
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

// ── 01 position ────────────────────────────────────────────────────────────
const point = () =>
  Object.fromEntries($$("#position .slider").map((s) => [s.dataset.key, Number($("input", s).value)]));

function setPoint(p) {
  for (const s of $$("#position .slider"))
    if (p[s.dataset.key] !== undefined) $("input", s).value = p[s.dataset.key];
  renderPosition();
}

const V = { h3: [200, 34], h1: [34, 322], h2: [366, 322] };
function drawTriangle(svg, weights, horn) {
  svg.replaceChildren();
  const pts = [V.h3, V.h1, V.h2].map((v) => v.join(",")).join(" ");
  svg.append(svgEl("polygon", { points: pts, "data-css": "fill:var(--wash);stroke:var(--line)", "stroke-width": 1.5 }));
  // the unresolved band: 0.01 < f_sim < 0.99 → between two lines parallel to the base
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (const t of [0.01, 0.99]) {
    const a = lerp(V.h1, V.h3, t),
      b = lerp(V.h2, V.h3, t);
    svg.append(
      svgEl("line", {
        x1: a[0],
        y1: a[1],
        x2: b[0],
        y2: b[1],
        stroke: "var(--line)",
        "stroke-dasharray": "4 4",
      }),
    );
  }
  const lab = (x, y, t, c, anchor = "middle") =>
    svg.append(
      svgEl("text", { x, y, "text-anchor": anchor, "font-size": 13, "font-weight": 600, fill: c }, t),
    );
  lab(200, 22, "3 · simulated", "var(--h3)");
  lab(24, 344, "1 · no posthumans", "var(--h1)", "start");
  lab(376, 344, "2 · no simulations", "var(--h2)", "end");
  const x = weights.h1 * V.h1[0] + weights.h2 * V.h2[0] + weights.h3 * V.h3[0];
  const y = weights.h1 * V.h1[1] + weights.h2 * V.h2[1] + weights.h3 * V.h3[1];
  svg.append(svgEl("circle", { cx: x, cy: y, r: 14, fill: HORN_COLOR[horn], opacity: 0.18 }));
  svg.append(
    svgEl("circle", { cx: x, cy: y, r: 6.5, fill: HORN_COLOR[horn], stroke: "var(--paper)", "stroke-width": 2 }),
  );
}

function renderPosition() {
  const p = point();
  for (const s of $$("#position .slider")) $("output", s).innerHTML = pow(Number($("input", s).value));
  const c = classify(p);
  drawTriangle($("#tri"), c.weights, c.horn);
  const line = $("#horn-line");
  line.textContent = HORN_TEXT[c.horn];
  line.style.borderLeftColor = HORN_COLOR[c.horn];
  $("#v-x").innerHTML = pow(c.log10x);
  $("#v-fsim").innerHTML = prob(c.fsim, c.log10x);

  const filter = p.log10fP + p.log10fI;
  let text;
  if (c.horn === "3") {
    const need = Math.log10(99) - p.log10NI;
    text = `To leave horn 3, f<sub>P</sub>·f<sub>I</sub> would have to fall below about ${pow(need)}. Yours is ${pow(filter)} — ${sign(filter - need).replace("−", "")} orders of magnitude above that boundary.`;
  } else if (c.horn === "unresolved") {
    text = `This point lies between 1% and 99%. The display rule leaves it unclassified.`;
  } else {
    const who =
      c.horn === "1"
        ? "f<sub>P</sub> (survival)"
        : c.horn === "2"
          ? "f<sub>I</sub> (interest)"
          : "f<sub>P</sub> and f<sub>I</sub> together";
    text = `Your filter clears 1/N<sub>I</sub> by ${sign(-c.log10x - 0).replace("−", "")} orders of magnitude, carried mostly by ${who}.`;
  }
  $("#v-explain").innerHTML = text;
  for (const kind of ["full", "local"]) {
    const empty = [null, 0, null, null];
    const mass = [0, 0, null, null];
    mass[kind === "full" ? 2 : 3] = c.log10x;
    const setup = { ...defaults, rows: [[0, 0, null, null], mass, empty, empty] };
    $("#as-" + kind).href = "/#observers?v=2&setup=" + encodeURIComponent(JSON.stringify(setup));
  }
}

function renderCompute() {
  const v = (id) => $(id).valueAsNumber;
  try {
    const l = log10NIFromCompute({
      log10OpsPerSecond: v("#c-ops"),
      log10Share: v("#c-share"),
      years: v("#c-years"),
      log10BrainOps: v("#c-brain"),
      log10Humans: v("#c-humans"),
      lifespanYears: v("#c-life"),
      log10Compression: v("#c-comp"),
    });
    if (l < 0 || l > 100) {
      $("#c-out").textContent =
        l < 0 ? "Budget below one complete run." : "Above the slider limit of 10^100.";
      return null;
    }
    $("#c-out").innerHTML = `Buys N<sub>I</sub> ≈ ${pow(l)} full ancestor-simulations.`;
    return l;
  } catch (e) {
    $("#c-out").textContent = e.message;
    return null;
  }
}

$$("#position .slider input").forEach((i) => i.addEventListener("input", renderPosition));
$$(".derive input").forEach((i) => i.addEventListener("input", renderCompute));
$("#c-apply").addEventListener("click", () => {
  const l = renderCompute();
  if (l !== null) setPoint({ log10NI: Math.round(l * 100) / 100 });
});

$("#stance-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const btn = $("button[type=submit]", ev.target);
  const out = $("#stance-result");
  btn.disabled = true;
  try {
    const stance = new FormData(ev.target).get("stance");
    const r = await fetch("/api/positions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...point(), stance }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || r.statusText);
    const link = new URL(j.url, location.origin).href;
    let verdict;
    if (j.coherent === null) verdict = `Your numbers imply <b>${HORN_LABEL[j.implied]}</b>.`;
    else if (j.coherent) verdict = `You chose <b>${STANCE_LABEL[j.stance]}</b>, and your numbers agree.`;
    else
      verdict = `You chose <b>${STANCE_LABEL[j.stance]}</b>, but your own numbers imply <b>${HORN_LABEL[j.implied]}</b>.`;
    out.className = `result ${j.coherent === false ? "bad" : j.coherent ? "ok" : ""}`;
    out.innerHTML = `${verdict}<br><span class="note">Permalink: <a href="${link}">${link}</a></span>`;
    out.hidden = false;
    loadStats();
  } catch (e) {
    out.className = "result bad";
    out.textContent = `Could not record: ${e.message}`;
    out.hidden = false;
  } finally {
    btn.disabled = false;
  }
});

// ── 02 registry ────────────────────────────────────────────────────────────
async function loadStats() {
  const box = $("#stats");
  try {
    const r = await fetch("/api/stats");
    if (!r.ok) throw new Error(r.statusText);
    const s = await r.json();
    if (!s.total) {
      box.innerHTML = `<p class="note">No positions recorded yet.</p>`;
      return;
    }
    const cols = ["1", "2", "1+2", "3", "unresolved"];
    const rows = ["1", "2", "3", "undecided"];
    const diag = (row, col) => row === col || (col === "1+2" && (row === "1" || row === "2"));
    const table = `<table class="matrix"><thead><tr><th>Says ↓ / implies →</th>${cols.map((c) => `<th>${HORN_LABEL[c]}</th>`).join("")}</tr></thead><tbody>${rows
      .map(
        (r) =>
          `<tr><td>${STANCE_LABEL[r]}</td>${cols.map((c) => `<td class="${diag(r, c) ? "diag" : ""}">${s.matrix?.[r]?.[c] || ""}</td>`).join("")}</tr>`,
      )
      .join("")}</tbody></table>`;
    box.innerHTML = `
      <div><h3>Positions</h3><p class="big">${s.total}</p>
        <h3 class="sub">Coherent</h3><p class="big">${s.coherenceRate === null ? "—" : `${Math.round(s.coherenceRate * 100)}%`}</p>
        <p class="note">Of those who picked a horn, the share whose own numbers imply it.</p></div>
      <div><h3>Stated vs. implied</h3>${table}</div>
      <div><h3>Where the numbers fall · log<sub>10</sub> x</h3><svg id="reg-hist" viewBox="0 0 360 200"></svg></div>`;
    drawRegistryHist($("#reg-hist"), s.histogram);
  } catch (e) {
    box.innerHTML = `<p class="note">The registry needs the API (run <code>npm run dev</code> or deploy the Worker). ${e.message}</p>`;
  }
}

function drawRegistryHist(svg, bins) {
  const W = 360,
    H = 200,
    pad = 26;
  const lo = Math.min(-30, ...bins.map((b) => b.log10xBin)),
    hi = Math.max(30, ...bins.map((b) => b.log10xBin + 5));
  const max = Math.max(...bins.map((b) => b.n));
  const X = (v) => pad + ((v - lo) / (hi - lo)) * (W - 2 * pad);
  svg.append(svgEl("rect", { x: X(-2), y: 8, width: X(2) - X(-2), height: H - pad - 8, fill: "var(--wash)" }));
  for (const b of bins) {
    const h = (b.n / max) * (H - pad - 16);
    const col = b.log10xBin >= 2 ? "var(--h3)" : b.log10xBin + 5 <= -2 ? "var(--h1)" : "var(--h0)";
    svg.append(
      svgEl("rect", {
        x: X(b.log10xBin) + 1,
        y: H - pad - h,
        width: X(b.log10xBin + 5) - X(b.log10xBin) - 2,
        height: h,
        fill: col,
      }),
    );
  }
  svg.append(svgEl("line", { x1: pad, x2: W - pad, y1: H - pad, y2: H - pad, stroke: "var(--slate)" }));
  for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10)
    svg.append(
      svgEl(
        "text",
        { x: X(v), y: H - 8, "font-size": 11, "text-anchor": "middle", fill: "var(--muted)" },
        String(v),
      ),
    );
}

// ── 03 uncertainty ─────────────────────────────────────────────────────────
const PRESETS = {
  agnostic: { fp: [-30, 0], fi: [-30, 0], ni: [0, 40] },
  optimist: { fp: [-3, 0], fi: [-3, 0], ni: [10, 30] },
  filter: { fp: [-40, -20], fi: [-10, 0], ni: [5, 25] },
};
function setPreset(name) {
  const p = PRESETS[name];
  for (const k of ["fp", "fi", "ni"]) {
    $(`#r-${k}-lo`).value = p[k][0];
    $(`#r-${k}-hi`).value = p[k][1];
  }
  $$("#presets .chip").forEach((c) => c.classList.toggle("on", c.dataset.preset === name));
  runMC();
}
$$("#presets .chip").forEach((c) => c.addEventListener("click", () => setPreset(c.dataset.preset)));
$$(".ranges input").forEach((i) =>
  i.addEventListener("input", () => $$("#presets .chip").forEach((c) => c.classList.remove("on"))),
);
$("#r-run").addEventListener("click", runMC);

// 20,000 draws take about 65 ms on a desktop and 250 ms on a slow phone. A module
// worker keeps the page responsive; without one the same call runs here.
let mcWorker = null,
  mcRequest = 0;
try {
  mcWorker = new Worker("/uncertainty-worker.mjs", { type: "module" });
} catch {}

function runMC() {
  const v = (id) => $(id).valueAsNumber;
  const ranges = {
    log10fP: [v("#r-fp-lo"), v("#r-fp-hi")],
    log10fI: [v("#r-fi-lo"), v("#r-fi-hi")],
    log10NI: [v("#r-ni-lo"), v("#r-ni-hi")],
  };
  const options = { draws: 20000, seed: "ui" };
  const button = $("#r-run");
  if (!mcWorker) {
    try {
      return showMC(runUncertainty(ranges, options));
    } catch (e) {
      return showMC(null, e.message);
    }
  }
  const id = ++mcRequest;
  button.setAttribute("aria-busy", "true");
  mcWorker.onmessage = ({ data }) => {
    if (data.id !== mcRequest) return;
    button.removeAttribute("aria-busy");
    showMC(data.result, data.error);
  };
  mcWorker.onerror = () => {
    mcWorker = null;
    button.removeAttribute("aria-busy");
    runMC();
  };
  mcWorker.postMessage({ id, ranges, options });
}

function showMC(r, message) {
  const err = $("#r-error");
  if (message) {
    err.textContent = message;
    err.hidden = false;
    $("#mc-out").hidden = true;
    return;
  }
  err.hidden = true;
  $("#mc-out").hidden = false;
  $("#mc-ssa").innerHTML = prob(r.ssa);
  $("#mc-sia").innerHTML = prob(r.exactSia, r.log10MeanX);
  $("#mc-estimate").innerHTML = prob(r.sia);

  const order = ["1", "1+2", "2", "unresolved", "3"];
  $("#mc-horns").innerHTML = order
    .filter((k) => r.horns[k] > 0)
    .map(
      (k) =>
        `<div data-css="width:${r.horns[k] * 100}%;background:${HORN_COLOR[k]}" title="${HORN_LABEL[k]} ${(r.horns[k] * 100).toFixed(1)}%">${r.horns[k] > 0.08 ? `${(r.horns[k] * 100).toFixed(0)}%` : ""}</div>`,
    )
    .join("");
  $("#mc-horns").insertAdjacentHTML("afterend", "");
  let leg = $("#mc-legend");
  if (!leg) {
    leg = document.createElement("div");
    leg.id = "mc-legend";
    leg.className = "legend";
    $("#mc-horns").after(leg);
  }
  leg.innerHTML = order
    .map(
      (k) =>
        `<span><i data-css="background:${HORN_COLOR[k]}"></i>${HORN_LABEL[k]} ${(r.horns[k] * 100).toFixed(1)}%</span>`,
    )
    .join("");

  const names = { log10fP: "f<sub>P</sub>", log10fI: "f<sub>I</sub>", log10NI: "N<sub>I</sub>" };
  $("#mc-sens").innerHTML = r.sensitivity
    .map(
      (s) =>
        `<div class="sens"><span>${names[s.key]}</span><div class="track"><div class="fill" data-css="width:${Math.abs(s.rho) * 100}%"></div></div><span>${s.rho.toFixed(2)}</span></div>`,
    )
    .join("");

  drawMCHist($("#mc-hist"), r.histogram);
}

function drawMCHist(svg, h) {
  svg.replaceChildren();
  const W = 420,
    H = 220,
    pad = 28,
    n = h.counts.length;
  const max = Math.max(1, ...h.counts);
  const bw = (W - 2 * pad) / n;
  const X = (v) => pad + (v - h.from) * bw;
  svg.append(
    svgEl("rect", { x: X(-2), y: 10, width: X(2) - X(-2), height: H - pad - 10, fill: "var(--wash)" }),
  );
  h.counts.forEach((c, i) => {
    const v = h.from + i;
    const hh = (c / max) * (H - pad - 20);
    const col = v >= 2 ? "var(--h3)" : v + 1 <= -2 ? "var(--h1)" : "var(--h0)";
    svg.append(svgEl("rect", { x: X(v) + 1, y: H - pad - hh, width: bw - 2, height: hh, fill: col }));
  });
  svg.append(svgEl("line", { x1: pad, x2: W - pad, y1: H - pad, y2: H - pad, stroke: "var(--slate)" }));
  for (const v of [-12, -6, -2, 2, 6, 12])
    svg.append(
      svgEl(
        "text",
        { x: X(v), y: H - 10, "font-size": 11, "text-anchor": "middle", fill: "var(--muted)" },
        v === -12 ? "≤ −12" : v === 12 ? "≥ 12" : String(v),
      ),
    );
}

// ── 04 the 2011 bug ────────────────────────────────────────────────────────
function renderBug() {
  const g = (k) => Number($(`[data-bug=${k}] input`).value);
  for (const s of $$("[data-bug]")) $("output", s).innerHTML = pow(Number($("input", s).value));
  const lq = g("q"),
    lN = g("N"),
    lr = g("ratio");
  const q = 10 ** lq,
    N = 10 ** lN,
    ratio = 10 ** lr;
  const { exact, naive } = twoClass({ q, N, ratio });
  const bound = patch1LowerBound({ q, N, K: 1e6 });
  $("#bug-naive").innerHTML = prob(naive);
  $("#bug-exact").innerHTML = prob(exact);
  const gap = Math.abs(Math.log10(exact) - Math.log10(naive));
  let t =
    gap < 0.05
      ? `The two fractions are close at this setting.`
      : lr < 0
        ? "The averaged formula understates the share because simulators are larger."
        : `The averaged formula overstates the simulated share because the civilizations that never simulate hold ${pow(lr)} times as many people each.`;
  if (lr > 6)
    t += ` This setting breaks the first patch's assumption (ratio ≤ 10<sup>6</sup>); under that assumption the true share could not fall below ${prob(bound)}.`;
  else if (lr > 0)
    t += ` It satisfies the first patch's assumption (ratio ≤ 10<sup>6</sup>), which guarantees at least ${prob(bound)}.`;
  $("#bug-explain").innerHTML = t;
}
$$("[data-bug] input").forEach((i) => i.addEventListener("input", renderBug));

// ── 05 Kipping ─────────────────────────────────────────────────────────────
function renderKipping() {
  const g = (k) => Number($(`[data-kip=${k}] input`).value);
  const lambda = 10 ** g("lambda"),
    p = g("p"),
    G = g("G"),
    prior = g("prior");
  $("[data-kip=lambda] output").innerHTML = lambda < 100 ? lambda.toFixed(1) : pow(g("lambda"));
  $("[data-kip=p] output").textContent = p.toFixed(2);
  $("[data-kip=G] output").textContent = String(G);
  $("[data-kip=prior] output").textContent = prior.toFixed(2);
  const k = kipping({ lambda, p, G, priorHS: prior });
  $("#k-n").innerHTML = pow(k.log10Nsim);
  $("#k-hs").innerHTML = prob(k.pSimGivenHS, k.log10Nsim);
  $("#k-p").innerHTML =
    prior === 0.5 && k.log10BaseCorrection < -3 ? "½ − " + pow(k.log10BaseCorrection) : prob(k.pSim);
  $("#k-null").innerHTML = prob(k.pSimGivenNull);
  $("#k-par").innerHTML = prob(k.pSimGivenParous, k.log10Nparous);

  const svg = $("#kip-gens");
  svg.replaceChildren();
  const gens = [0, ...k.log10Generations].map((v) => (v === -Infinity ? null : v));
  const W = 420,
    H = 160,
    pad = 22;
  const top = Math.max(1, ...gens.filter((v) => v !== null));
  const bw = (W - 2 * pad) / gens.length;
  gens.forEach((v, i) => {
    if (v === null) return;
    const h = Math.max(2, (v / top) * (H - pad - 12));
    svg.append(
      svgEl("rect", {
        x: pad + i * bw + 1,
        y: H - pad - h,
        width: Math.max(1, bw - 2),
        height: h,
        fill: i === 0 ? "var(--h0)" : "var(--h3)",
      }),
    );
  });
  svg.append(svgEl("line", { x1: pad, x2: W - pad, y1: H - pad, y2: H - pad, stroke: "var(--slate)" }));
  svg.append(svgEl("text", { x: pad, y: H - 6, "font-size": 11, fill: "var(--muted)" }, "g = 1 (base)"));
  svg.append(
    svgEl(
      "text",
      { x: W - pad, y: H - 6, "font-size": 11, fill: "var(--muted)", "text-anchor": "end" },
      `g = ${G}`,
    ),
  );
  svg.append(
    svgEl("text", { x: pad, y: 12, "font-size": 11, fill: "var(--muted)" }, `top: 10^${top.toFixed(1)}`),
  );
}
$$("[data-kip] input").forEach((i) => i.addEventListener("input", renderKipping));

// ── permalinks ─────────────────────────────────────────────────────────────
async function loadPermalink() {
  const m = location.pathname.match(/^\/p\/([a-z0-9]{8})$/);
  if (!m) return;
  const banner = $("#permalink-banner");
  try {
    const r = await fetch(`/api/positions/${m[1]}`);
    if (!r.ok) throw new Error(r.status === 404 ? "not found" : r.statusText);
    const j = await r.json();
    setPoint(j.params);
    const coh =
      j.coherent === null
        ? ""
        : j.coherent
          ? " — consistent."
          : ` — but the numbers imply ${HORN_LABEL[j.implied]}.`;
    banner.innerHTML = `Viewing recorded position <b>${j.id}</b> (${j.created_at.slice(0, 10)}): stated <b>${STANCE_LABEL[j.stance]}</b>${coh} <a href="/classic/">Start your own</a>`;
  } catch (e) {
    banner.textContent = `Position ${m[1]}: ${e.message}`;
  }
  banner.hidden = false;
}

// ── boot ───────────────────────────────────────────────────────────────────
for (const slider of $$(".slider")) {
  const input = $("input", slider);
  input.setAttribute("aria-label", $("label", slider).textContent);
}
for (const el of $$(".ranges input")) el.setAttribute("aria-label", el.id.replaceAll("-", " "));
renderPosition();
renderCompute();
renderBug();
renderKipping();
setPreset("agnostic");
loadStats();
loadPermalink();
