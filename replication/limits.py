"""Independent decimal check of Note 03. Python 3.11+ Decimal.log10."""

from pathlib import Path
from decimal import Decimal as D, getcontext
import json, csv, itertools

if not __debug__:
    raise SystemExit("Use Python with assertions enabled")
getcontext().prec = 58
root = Path(__file__).resolve().parents[1] / "public/data"
pi = D("3.14159265358979323846264338327950288419716939937510582097494")
h = D("6.62607015e-34")
k = D("1.380649e-23")
c = D(299792458)
E = c * c
ln2 = D(2).ln()
V = D(".001")
R = (3 * V / (4 * pi)) ** (D(1) / 3)
# Photon energy density from the Stefan-Boltzmann flux constant.
sigma = 2 * pi**5 * k**4 / (15 * h**3 * c**2)
T = (E * c / (4 * sigma * V)).sqrt().sqrt()
S = 4 * E / (3 * T)
bench = json.loads((root / "lloyd-v1.json").read_text(), parse_float=D, parse_int=D)
for key, value in dict(
    joules=E, rate=4 * E / h, photonK=T, entropy=S, photonBits=S / (k * ln2)
).items():
    assert abs(value / bench[key] - 1) < D("1e-13"), key
# Use exact integer powers for small states and logs for very large states.
powers = [10, 32, 54, 55, 100, 1000, 1000000]
expected = {
    (n, b, e, l, t, kind)
    for n in powers
    for b, e, l, t, kind in itertools.product(
        [0, n // 2, n],
        [0, 1, 128],
        [0, 6, 12],
        map(D, ["1e-9", "1", "1e6"]),
        ["logical", "dense", "indexed"],
    )
}
memory = 4 * pi * pi * R * c / (h * ln2)


def recbits(n):
    return D(2**n).log10() if n <= 1000 else n * D(2).log10()


def dense_ceiling(mem, updates, heat, signal):
    if signal < 1:
        return 0
    # Count powers of two by integer bit length, independent of floating logs.
    return max(
        0,
        min(
            int(x).bit_length() - 1 for x in [mem / 128, updates, heat] if x is not None
        ),
    )


worst = D(0)
with (root / "limits-v1.csv").open(encoding="utf8", newline="") as f:
    for x in csv.DictReader(f):
        n, b, e, l = [
            int(x[col])
            for col in ["qubits", "support_bits", "erasures", "log10_layers"]
        ]
        t = D(x["seconds"])
        kind = x["representation"]
        expected.remove((n, b, e, l, t, kind))
        nr = {"logical": D(n).log10(), "dense": recbits(n), "indexed": recbits(b)}[kind]
        bits_per_record = {"logical": 1, "dense": 128, "indexed": 128 + n}[kind]
        update_capacity = t / (h / (4 * E * D(".01"))) / 10**l
        heat_capacity = (100 * t) / (k * 300 * ln2 * e * 10**l) if e else None
        signal = t / (2 * R / c * 1000)
        margins = dict(
            memory=(memory / bits_per_record).log10() - nr,
            speed=update_capacity.log10() - nr,
            heat=None if not e else heat_capacity.log10() - nr,
            signal=signal.log10(),
        )
        for key, value in margins.items():
            raw = x[key + "_margin"]
            if value is None:
                assert raw == ""
            else:
                worst = max(worst, abs(D(raw) - value))
        status = (
            "excluded"
            if min(z for z in margins.values() if z is not None) < 0
            else "open"
        )
        assert x["status"] == status
        assert dense_ceiling(memory, update_capacity, heat_capacity, signal) == int(
            x["dense_max_qubits"]
        )
assert not expected and worst < D("6e-9"), worst
print(
    f"PASS decimal check of all physical rows, dense thresholds and photon benchmark. Max log error {worst:.3g}"
)
