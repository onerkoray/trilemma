"""Alternate numerical path using integer counts and 70-place decimal arithmetic."""

from pathlib import Path
from decimal import Decimal as D, getcontext
from math import comb
import csv

getcontext().prec = 70
root = Path(__file__).resolve().parents[1] / "public/data"
# n, wins, rounded published per-state S (where available), printed p-value
targets = {
    "delft-1": (245, 196, ["2.46"], "0.039"),
    "delft-2": (300, 237, [], "0.061"),
    "munich-2015-11-27": (300, 241, ["2.160", "2.609"], "0.0186"),
    "munich-2016-04-07": (3711, 2899, ["2.234", "2.284"], "7.027e-6"),
    "munich-2016-04-15": (10000, 7775, ["2.204", "2.240"], "1.739e-10"),
    "munich-2016-06-14": (10000, 7626, ["2.057", "2.134"], "2.818e-3"),
}


def read(name):
    with (root / f"bell-{name}-v1.csv").open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def tail(n, w, tau):
    # Direct first mass via exact integer binomial coefficient. No mode normalisation.
    p = 1 - (D(".5") - tau) ** 2
    mass = D(comb(n, w)) * p**w * (1 - p) ** (n - w)
    total = mass
    for k in range(w, n):
        mass *= D(n - k) * p / ((k + 1) * (1 - p))
        total += mass
    return total


def printed(x, label):
    y = D(label)
    assert abs(x - y) < D(10) ** y.as_tuple().exponent / 2, (x, label)


if not __debug__:
    raise SystemExit("Use Python without -O")
rows = read("cells")
summary = read("runs")
assert len(rows) == 44 and [s["run"] for s in summary] == list(targets)
assert len({(r["run"], r["state"], r["input"]) for r in rows}) == 44
for s in summary:
    key = s["run"]
    delft = key.startswith("delft-")
    n, w, ss, reported = targets[key]
    states = (
        ["minus"]
        if key == "delft-1"
        else (["minus", "plus"] if delft else ["plus", "minus"])
    )
    total = wins = 0
    scores = []
    for state in states:
        S = D(0)
        block = [x for x in rows if x["run"] == key and x["state"] == state]
        assert [x["input"] for x in block] == ["s00", "s01", "s10", "s11"]
        for x in block:
            a, b = map(int, x["input"][1:])
            # Derive the target parity from the source convention, ignoring JS masks.
            opposite = (
                (a & (b ^ (state == "plus")))
                if delft
                else 1 - (a & (b ^ (state == "minus")))
            )
            trials, equal = int(x["trials"]), int(x["equal"])
            assert 0 <= equal <= trials and trials > 0
            k = trials - equal if opposite else equal
            assert k == int(x["wins"]) and x["winning_parity"] == (
                "different" if opposite else "same"
            )
            total += trials
            wins += k
            S += (1 - 2 * opposite) * (2 * D(equal) / trials - 1)
        scores.append(S)
    for z, label in zip(scores, ss):
        printed(z, label)
    if key == "delft-2":
        # The source gives a weighted value. Do not treat the individual scores as pooled.
        assert scores[0] < D("2.35") < scores[1]
    assert (total, wins) == (n, w) == (int(s["trials"]), int(s["wins"]))
    tau = D("0") if delft else D("0.00063")
    assert int(s["reference_ppm"]) == tau * 10**6
    t = tail(n, w, tau)
    assert s["reported"] == reported
    printed(t, reported)
    threshold = int(s["crossing_ppm"])
    assert tail(n, w, D(threshold) / 10**6) >= D(".05")
    if threshold:
        assert tail(n, w, D(threshold - 1) / 10**6) < D(".05")
    for input_value, v in [
        (t, s["reference_tail"]),
        (tail(n, w, D(0)), s["ideal_tail"]),
    ]:
        assert abs(input_value / D(v) - 1) < D("1e-9")
    q = D(".5") + D(".8") * D(2).sqrt() / 4
    ratio = (D(".75") / q) ** w * (D(".25") / (1 - q)) ** (n - w)
    assert abs(ratio.log10() - D(s["log10_local_over_q80"])) < D("1e-8")
    print(key, w, "/", n, "tail", format(t, ".10g"))
print(
    "PASS 44 setting cells, 11 state blocks, 6 runs and conditional likelihood ratios"
)
