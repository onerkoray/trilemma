"""Reference implementation for Note 04. No imports from the JS generator."""

from decimal import Decimal as D, getcontext
from csv import DictReader
from pathlib import Path
from itertools import product
from collections import Counter
from fractions import Fraction as Q

getcontext().prec = 60
grid = Path(__file__).resolve().parents[1] / "public/data/measure-v1.csv"
axes = [
    ["1", "1.01", "2", "4"],
    ["0", "1", "2"],
    ["0", "3", "10"],
    ["", "-2", "0"],
    ["0", "0.0001", "0.5", "1"],
    ["0", "4", "32", "128"],
]
remaining = set(product(*axes))
names = ["ordinary", "simulation", "fluctuation"]
tally = Counter()


def geometric(x, n):
    if n < 0:
        return D(0)
    if x == 1:
        return D(n + 1)
    return (1 - x ** (n + 1)) / (1 - x)


def norm(m, b):
    den = 1 + m + b
    return [1 / den, m / den, b / den]


def limit(m, r, h):
    if not r:
        return norm(m, D(0))
    if not h:
        return [D(0), D(0), D(1)]
    return norm(m, r / h)


def check(row, stage, rule, shares):
    for key, share in zip(names, shares):
        diff = abs(D(row[f"{stage}_{rule}_{key}"]) - share)
        if not diff <= D("5.01e-11"):
            raise ValueError((row, key, share))


with grid.open(encoding="utf-8") as f:
    for row in DictReader(f):
        key = tuple(
            row[k]
            for k in ("growth", "logCopies", "delay", "logRate", "decay", "cutoff")
        )
        remaining.remove(key)
        g, m, d, r, p, t = key
        g, m, d, r, p, t = (
            D(g),
            D(10) ** int(m),
            int(d),
            D(10) ** int(r) if r else D(0),
            D(p),
            int(t),
        )
        # Sum by launch date using an independent geometric lifetime integral.
        a = geometric(g, t)
        b = sum((g**j) * geometric(1 - p, t - j) for j in range(t + 1))
        check(row, "finite", "triangle", norm(m * geometric(g, t - d) / a, r * b / a))
        check(
            row, "finite", "box", norm(m if t >= d else D(0), r * geometric(1 - p, t))
        )
        tri = limit(m / g**d, r, 1 - (1 - p) / g)
        box = limit(m, r, p)
        check(row, "limit", "triangle", tri)
        check(row, "limit", "box", box)
        if t == 0:
            # Compute strict comparisons exactly, including any half ties.
            G, M, R, P = map(Q, (g, m, r, p))
            threshold_triangle = (1 - (1 - P) / G) * (1 + M / G**d)
            threshold_box = P * (1 + M)
            if threshold_triangle < R < threshold_box:
                tally["triangle only"] += 1
            if threshold_box < R < threshold_triangle:
                tally["box only"] += 1
if tally != {"box only": 63, "triangle only": 4}:
    raise ValueError(("Note 04 majority counts changed", tally))
if remaining:
    raise ValueError("Incomplete grid")
print(
    "PASS 20,736 Decimal comparisons. Strict opposite fluctuation majorities across 432 settings",
    dict(tally),
)
