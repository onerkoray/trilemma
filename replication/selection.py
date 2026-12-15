"""Independent Python checks for the selection grid and Neal section 7.1."""

import csv
import hashlib
import json
import math
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
if not __debug__:
    raise RuntimeError("Assertions must be enabled")


def grid():
    directory = ROOT / "public/data"
    source = directory / "selection-v1.csv"
    meta = json.loads((directory / "selection-v1.json").read_text())
    assert hashlib.sha256(source.read_bytes()).hexdigest() == meta["sha256"]
    seen = set()
    err = 0
    counts = dict(full=0, sim=0)
    with source.open() as handle:
        for d in csv.DictReader(handle):
            key = tuple(
                d[k] for k in ("prior", "base", "full", "local", "rarity", "fullBias")
            )
            assert key not in seen
            seen.add(key)
            w, b, f, l, r, c = [10.0 ** int(s) if s else 0 for s in key]
            assert w <= 1 and b >= 1 and f >= 1
            eligible = b + f + l
            intensity = b + f * c + l
            factors = {
                "ssa": intensity / eligible,
                "sia": intensity,
                "existence": math.expm1(-r * intensity) / math.expm1(-r),
            }
            for t, mass in [("full", f * c), ("sim", f * c + l)]:
                answers = []
                for k, mult in factors.items():
                    odds = w * mult
                    value = odds / (1 + odds) * mass / intensity
                    observed = float(d[k + "_" + t])
                    assert math.isclose(
                        observed, value, rel_tol=2e-11, abs_tol=1e-28
                    ), (key, value, observed)
                    err = max(err, abs(value - observed))
                    answers.append(value)
                counts[t] += min(answers) < 0.5 - 1e-12 and max(answers) > 0.5 + 1e-12
    assert len(seen) == 22815 == meta["rows"]
    assert counts == {k: v["crossings"] for k, v in meta["summary"].items()}
    print("PASS 22,815 scenarios, 136,890 probability checks, max absolute error", err)
    print("Cases straddling 0.5", counts)


def direct(s, volume):
    # Midpoint product grid over independent, untilted Gaussian deviations.
    # Conditional expectations of the factors given their respective totals.
    def points(sigma):
        for i in range(-220, 220):
            z = (i + 0.5) / 20
            x = z * sigma
            share = (s["sigmaPart"] / sigma) ** 2
            mu = -1 + x * share
            variance = s["sigmaPart"] ** 2 * (1 - share)
            factor = 10**mu * math.exp(0.5 * math.log(10) ** 2 * variance)
            yield 10**x, math.exp(-0.5 * z * z), factor

    f_axis = list(points(s["sigmaF"]))
    norm = ep = ef = 0.0
    for p, u, component_p in points(s["sigmaP"]):
        for f, v, component_f in f_axis:
            a = u * v * p * math.exp(-volume * p * f)
            norm += a
            ep += a * component_p
            ef += a * component_f
    return ep / norm, ef / norm


def benchmark():
    program = """
    import {neal,nealDefault} from './public/engine/conditioning.mjs';
    const settings=[nealDefault,{sigmaP:.8,sigmaF:1,sigmaPart:.3,volume:5},
      {sigmaP:1.8,sigmaF:.5,sigmaPart:.12,volume:.001}];
    console.log(JSON.stringify(settings.map(s=>[s,neal(s)])));
    """
    results = json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", program], cwd=ROOT
        )
    )
    err = 0
    for i, (s, data) in enumerate(results):
        for row in data["benchmark"] if i == 0 else [data["selected"]]:
            p, f = direct(s, row["volume"])
            err = max(err, abs(p - row["p"]), abs(f - row["f"]))
            if i == 0:
                print(
                    f"V={row['volume']:4} p1={p:.10f} f1={f:.10f} printed={row['publishedP']:.3f}, {row['publishedF']:.3f}"
                )
    assert err < 2e-10, err
    print(
        "PASS independent 2D quadrature against 1D tilted Gaussian, max absolute error",
        err,
    )


if __name__ == "__main__":
    grid()
    benchmark()
