"""Independent rational arithmetic reference. Python standard library plus Node."""

from fractions import Fraction as Q
from itertools import product
import json
from math import isclose
from pathlib import Path
import random
import sqlite3
import subprocess
import re

ROOT = Path(__file__).resolve().parents[1]
if not __debug__:
    raise RuntimeError("Do not disable assertions")


def rational(x):
    return Q(str(x))


def masses(row):
    return [Q(0) if x is None else Q(10) ** x for x in row]


def reference(s, alpha):
    # Explicit probability tree with independent factors, no logarithms.
    out = [Q(0)] * 3
    q = rational(s["eligibility"])
    m = s["trials"]
    c = rational(s["coverage"])
    bg = (1 - rational(s["falseAlarm"])) ** m
    hit = (1 - rational(s["power"])) ** m
    outcomes = {
        "none": [1, 1, 1],
        "miss": [bg, c * hit + (1 - c) * bg, bg],
        "hit": [1 - bg, c * (1 - hit) + (1 - c) * (1 - bg), 1 - bg],
    }
    for row in s["rows"]:
        prior, b, f, l = masses(row)
        branches = [(1, q)] if s["mode"] == "fraction" else [(q, 1), (1 - q, 0)]
        for branch, scale in branches:
            people = [b, f * scale, l * scale]
            for k, x in enumerate(people):
                chance = x if alpha else x / sum(people)
                out[k] += prior * branch * chance * outcomes[s["outcome"]][k]
    return [float(x / sum(out)) for x in out]


def scenarios():
    rng = random.Random(20261214)
    for mode, outcome, q, c in product(
        ("gate", "fraction"),
        ("none", "miss", "hit"),
        (0, 0.2, 0.7, 1),
        (0, 0.15, 0.75, 1),
    ):
        rows = [
            [
                rng.randint(-6, 0),
                rng.randint(0, 8),
                rng.randint(0, 9),
                rng.choice([None, rng.randint(0, 8)]),
            ]
            for _ in range(4)
        ]
        yield dict(
            rows=rows,
            mode=mode,
            outcome=outcome,
            eligibility=q,
            coverage=c,
            trials=rng.randint(1, 8),
            power=0.75,
            falseAlarm=0.03,
            alpha=0,
            width=0.3,
        )


def models():
    batch = list(scenarios())
    program = """
    import {compare} from './public/engine/worlds.mjs';
    import {readFileSync} from 'node:fs';
    console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(s=>{
      const r=compare(s);
      return [r.ssa,r.sia].map(v=>[v.base,v.full,v.local]);
    })));
    """
    observed = json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", program],
            cwd=ROOT,
            input=json.dumps(batch).encode(),
        )
    )
    errors = []
    for s, pair in zip(batch, observed, strict=True):
        for a in [0, 1]:
            for x, y in zip(reference(s, a), pair[a], strict=True):
                assert isclose(x, y, rel_tol=1e-11, abs_tol=1e-30), (s, x, y)
                errors.append(abs(x - y))
    print(
        "PASS",
        len(batch),
        "rational reference scenarios,",
        len(errors),
        "class comparisons, maximum absolute error",
        max(errors),
    )


def registry():
    db = sqlite3.connect(":memory:")
    for f in sorted((ROOT / "migrations").glob("*.sql")):
        db.executescript(f.read_text())
    columns = [r[1] for r in db.execute("PRAGMA table_info(positions)")]
    assert columns == [
        "id", "created_at", "stance", "log10_fp", "log10_fi", "log10_ni", "log10_x", "implied", "coherent",
    ], columns
    assert not db.execute(
        "SELECT name FROM sqlite_master WHERE name='idx_positions_client_time'"
    ).fetchall()
    text = (ROOT / "worker/stores.mjs").read_text()
    statement = re.search(r"`(INSERT INTO positions[^`]+)`", text).group(1)
    # D1 uses numbered placeholders ?1..?9. Python 3.13 warns and 3.14 refuses to bind a
    # sequence to them, so check they are in order and bind positionally.
    assert re.findall(r"\?(\d+)", statement) == [str(i) for i in range(1, 10)], statement
    statement = re.sub(r"\?\d+", "?", statement)
    for i in range(3):
        db.execute(statement, (str(i), "2026-01-02T00:00:00.000Z", "3", -1, -1, 6, 4, "3", 1))
    assert db.execute("SELECT COUNT(*) FROM positions").fetchone() == (3,)
    try:
        db.execute(statement, ("x", "2026-01-02T00:00:00.000Z", "4", -1, -1, 6, 4, "3", 1))
        raise AssertionError("invalid stance accepted")
    except sqlite3.IntegrityError:
        pass
    assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
    print("PASS SQLite migrations, no client columns, insert and stance constraint")


if __name__ == "__main__":
    models()
    registry()
