"""Selection supplement and printed-constant checks. Standard library only."""
from fractions import Fraction as F
from decimal import Decimal as D, localcontext
from itertools import product, combinations
from pathlib import Path
import json

if not __debug__:
    raise RuntimeError("Assertions must be enabled")

data = Path(__file__).resolve().parents[1] / "public" / "data"


def selection():
    # With integer exposures and r=ln(2), every occurrence probability is rational.
    checked = [0, 0]
    for times in combinations(range(1, 7), 3):
        a, b, c = times
        for shares in product(map(F, [0, "1/4", "1/2", "3/4", 1]), repeat=3):
            x, y, z = shares
            peak = y > max(x, z)
            valley = y < min(x, z)
            if peak or valley:
                q = (y + (max(x, z) if peak else min(x, z))) / 2
                w = [(c-b)/abs(q-x), (c-a)/abs(q-y), (b-a)/abs(q-z)]
            else:
                w = [1, 3, 2]

            def mean(factors):
                weights = [u*v for u, v in zip(w, factors)]
                return sum(t*s for t, s in zip(weights, shares)) / F(sum(weights))

            ssa = mean([1, 1, 1])
            sia = mean(times)
            observed = mean([1 - F(1, 2**t) for t in times])
            if peak or valley:
                assert ssa == sia == q
                assert (observed > q if peak else observed < q)
            else:
                assert min(ssa, sia) <= observed <= max(ssa, sia)
            checked[int(peak or valley)] += 1
    assert checked == [1300, 1200]
    print("PASS exact triples (ordered, turning)", checked)


def benchmarks():
    with localcontext() as ctx:
        ctx.prec = 50
        pi = D("3.1415926535897932384626433832795028841971693993751")
        hbar = D("1.0545e-34")
        printed = D("5.4258e50")
        from_energy = 2*D("8.9874e16")/(pi*hbar)
        from_speed = 2*D("2.9979e8")**2/(pi*hbar)
        si = 4*D(299792458)**2 / D("6.62607015e-34")
        assert [x.quantize(D("1e46")) for x in (from_energy, from_speed, si)] == [
            printed, D("5.4259e50"), D("5.4256e50")]
        saved = json.loads((data / "lloyd-v1.json").read_text(), parse_float=D)
        assert abs(si / saved["rate"] - 1) < D("1e-14")
        print("PASS Lloyd (E, c, SI)", *[f"{x:.10E}" for x in (from_energy,from_speed,si)])

        # The equal component variances give a fixed ratio for every volume.
        rows = json.loads((data / "enclosures-v1.json").read_text())["neal"]["rows"]
        factor = (D(10).ln()**2 * D("0.04")).exp()
        gap = D("0.0005")
        assert len(rows) == 8
        for volume in ("0", "0.1", "1", "10"):
            p, f = [next(r for r in rows if r["volume"] == volume and
                         r["component"] == key) for key in ("p1", "f1")]
            for bounds in [lambda r: (D(r["lower"]), D(r["upper"])),
                           lambda r: (D(r["printed"])-gap, D(r["printed"])+gap)]:
                lo, hi = bounds(p)
                left, right = bounds(f)
                assert max(lo, left*factor) < min(hi, right*factor)
            outside = D(f["lower"]) - (D(f["printed"])+gap)
            assert (outside > 0) == (volume in ("1", "10"))
            print("Neal", volume, "lower bound minus upper rounding edge", outside)
        print("PASS Neal ratio and rounding intervals", factor)


if __name__ == "__main__":
    selection()
    benchmarks()
