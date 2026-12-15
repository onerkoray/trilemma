"""Independent enclosures for the fixed cases of Research Note 01.

Run with python-flint 0.8.0. No JS, integration data or stored answers enter
the calculation. --write replaces the artifact after all inequalities pass.
"""

from flint import arb, ctx
from pathlib import Path
import argparse
import json

ctx.prec = 160
L = arb(10).log()
N = 32768
D = 10
A = arb(5) / 4
B = arb(3) / 4
C = arb(1) / 5
shift = (L * C) ** 2
beta = L * (A * A + B * B).sqrt()
assert beta < 4


def bounds(value, places):
    """Candidate digits from a midpoint, accepted only by strict ball tests."""
    scale = 10**places
    k = int(float(value.mid() * scale))
    j = 1
    while not (arb(k - j) / scale < value and value < arb(k + j) / scale):
        j *= 2
        if j > 10000:
            raise ArithmeticError("insufficient accuracy")

    def fixed(i):
        return f"{i // scale}.{i % scale:0{places}d}"

    assert k > j
    return [fixed(k - j), fixed(k + j)]


def neal():
    h = arb(2 * D) / N
    error = 2 * D * h**4 * 10000 / 180 + 2 * arb(-50).exp() / D
    assert error < arb("1.55e-10")
    volumes = ["0", "0.1", "1", "10"]
    printed = [
        ("0.137", "0.111"),
        ("0.120", "0.097"),
        ("0.116", "0.093"),
        ("0.111", "0.089"),
    ]
    v = [arb(x) for x in volumes[1:]]
    sums = [[arb(0), arb(0)] for _ in v]
    multiplier = shift.exp()
    for i in range(N + 1):
        z = i * h - D
        w = (-z * z / 2).exp() * (1 if i == 0 or i == N else 4 if i % 2 else 2)
        t = ((A * L) ** 2 + beta * z).exp()
        for row, volume in zip(sums, v):
            x = volume * t
            row[0] += w * (-x).exp()
            row[1] += w * (-x * multiplier).exp()
    ratios = [arb(1)]
    for total, tilted in sums:
        bottom = total * h / 3 + arb(0, error)
        assert bottom > 0
        ratios.append((tilted * h / 3 + arb(0, error)) / bottom)
    rows = []
    for volume, ratio, pair in zip(volumes, ratios, printed):
        f = (shift / 2).exp() * ratio / 10
        for name, x, target in zip(["p1", "f1"], [f * multiplier, f], pair):
            low, high = bounds(x, 10)
            gap = arb("0.0005")
            left, right = arb(target) - gap, arb(target) + gap
            if arb(low) > left and arb(high) < right:
                status = "inside"
            elif arb(low) > right or arb(high) < left:
                status = "outside"
            else:
                raise ArithmeticError("indeterminate rounding")
            rows.append(
                dict(
                    volume=volume,
                    component=name,
                    printed=target,
                    lower=low,
                    upper=high,
                    status=status,
                )
            )
    return dict(panels=N, cutoff=D, maxIntegralError="1.55e-10", rows=rows)


def peak():
    # Derivative of (w_A*g_A + w_C*g_C) / g_B, scaled by g_B^2.
    T = 1000001
    U = 1000000000001

    def terms(r):
        a, b, c = [(-r * n).exp() for n in [1, T, U]]
        num = (1 - b) * 10000 / T
        den = (1 - a) + (1 - b) / 100 + (1 - c) / 10000
        q = (1 - b) * (a + U * c / 10000) - T * b * ((1 - a) + (1 - c) / 10000)
        return q, num, den

    assert T - 1 < U * (U - T) // 10000
    # Exact decimal endpoints. The proof in Note 01 establishes uniqueness.
    den = 10**19
    lo, hi = 10**12, 10**15
    while hi - lo > 1:
        m = (lo + hi) // 2
        q = terms(arb(m) / den)[0]
        if q > 0:
            hi = m
        elif q < 0:
            lo = m
        else:
            raise ArithmeticError("ambiguous derivative")
    # Allow portable binary64 comparisons with the decimal reference bracket.
    lo, hi = lo - 1, hi + 1
    left, right = arb(lo) / den, arb(hi) / den
    q0, n0, d0 = terms(left)
    q1, n1, d1 = terms(right)
    assert q0 < 0 and q1 > 0 and d0 > 0
    p = (n0 / d1).union(n1 / d0)
    return dict(
        rate=[f"0.{lo:019d}", f"0.{hi:019d}"],
        full=bounds(p, 12),
        atMinusSix=bounds(terms(arb("0.000001"))[1] / terms(arb("0.000001"))[2], 12),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    path = Path(__file__).resolve().parents[1] / "public/data/enclosures-v1.json"
    artifact = dict(precisionBits=ctx.prec, peak=peak(), neal=neal())
    if args.write:
        path.write_text(json.dumps(artifact, indent=2) + "\n", encoding="utf-8")
    if json.loads(path.read_text(encoding="utf-8")) != artifact:
        raise SystemExit("Certificate mismatch")
    print("PASS peak bracket, probability bounds and eight posterior intervals")
