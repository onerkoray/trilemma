"""Exact follow-up sensitivity for note 04. Python 3.10+, standard library."""
import csv, sys, io
if not __debug__:
    raise RuntimeError("Run without -O to enforce all checks")
from fractions import Fraction as Q
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def margin(g, m, d, rate, p, k):
    """Background minus ordinary and copy mass per launch in the limit."""
    if k is None:
        if rate and not p:
            return float("inf")
        return (rate / p if rate else 0) - 1 - m
    s = 1 - p
    if not g - s:
        return float("inf") if rate else -1 - m
    life = sum((s**a for a in range(k)), Q(0)) + s**k * g / (g - s)
    return rate * life - 1 - m / g**max(d-k, 0)


def sign(x):
    return int(x > 0) - int(x < 0)


def audit():
    with (ROOT / "public/data/measure-v1.csv").open(encoding="utf8") as f:
        rows = list(csv.DictReader(f))
    settings = {}
    for row in rows:
        key = (Q(row["growth"]), Q(10)**int(row["logCopies"]), int(row["delay"]),
               Q(10)**int(row["logRate"]) if row["logRate"] else Q(0), Q(row["decay"]))
        times = settings.setdefault(key, set())
        assert int(row["cutoff"]) not in times
        times.add(int(row["cutoff"]))
        for label, k in [("triangle", 0), ("box", None)]:
            share = Q(row["limit_" + label + "_fluctuation"])
            if abs(share - Q(1, 2)) > Q(1, 10**10):
                assert sign(share - Q(1, 2)) == sign(margin(*key, k))
    assert len(settings) == 432 and all(t == {0, 4, 32, 128} for t in settings.values())
    # Integer censoring dates. Ignore exact ties, report them separately.
    counts = [0]*4
    tied = hidden = 0
    hidden_keys = set()
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(["growth","copies","delay","rate","decay",*[f"K{k}" for k in range(11)],"box","switches"])
    for key in sorted(settings):
        path = [sign(margin(*key, k)) for k in [*range(11), None]]
        strict = [x for x in path if x]
        changes = sum(a != b for a, b in zip(strict, strict[1:]))
        writer.writerow([*key,*path,changes])
        counts[changes] += 1
        tied += 0 in path
        if path[0] == path[-1] != 0 and changes > 0:
            hidden += 1
            assert path[0] == 1 and -1 in path
            hidden_keys.add(key)
    assert hidden_keys == {(g,m,d,1,p) for g,m,d in [(2,100,10),(4,10,3),(4,100,10)]
                            for p in [0,Q(1,10000)]}
    assert counts == [353,73,6,0] and (tied,hidden) == (16,6)
    out = ROOT / "public/data/followup-v1.csv"
    if "--write" in sys.argv:
        out.write_bytes(buf.getvalue().encode())
    assert buf.getvalue() == out.read_text(encoding="utf8")
    print("Changes 0/1/2/3", counts, "ties", tied, "same strict endpoints with reversal", hidden)
    case = Q(2), Q(10), 10, Q(45,100), Q(1,10000)
    switches = [k for k in range(1, 51) if sign(margin(*case,k)) != sign(margin(*case,k-1))]
    assert switches == [1,9,23]
    # Finite event sums at T=128, independent of the limiting formula.
    g,m,d,rate,p = case
    for k in range(25):
        # A(n) is the exact number of launches for g=2.
        A = lambda n: 2**(n+1)-1 if n >= 0 else 0
        bg = sum(rate*(1-p)**age*A(min(128,128+k-age)) for age in range(129+k))
        finite = bg - A(128) - m*A(min(128,128+k-d))
        assert sign(finite) == sign(margin(*case,k))
    print("Example", switches, [round(float(margin(*case,k)),6) for k in (0,1,10,23)])
    # Independent finite lattice: explicit launch and age loops vs aggregated mass.
    for g, d, s, t, k in product([Q(1),Q(3,2),Q(2)], [0,2,6], [Q(0),Q(1,2),Q(1)], range(6), range(6)):
        launches = lambda n: sum((g**j for j in range(n+1)), Q(0))
        direct = sum(g**j * (s**a + 3*(a == d)) for j in range(t+1) for a in range(t+k-j+1))
        grouped = sum(s**a * launches(min(t,t+k-a)) for a in range(t+k+1))
        assert direct == grouped + 3*launches(min(t,t+k-d))
    print("PASS 972 finite lattices")


if __name__ == "__main__":
    audit()
