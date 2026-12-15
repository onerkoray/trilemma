// Conditional necessary tests in SI units. See docs/LIMITS.md for the model.
import { num } from "./worlds.mjs";
export const constants = Object.freeze({ h: 6.62607015e-34, k: 1.380649e-23, c: 299792458, G: 6.6743e-11 });
const { h, k, c, G } = constants,
  log = Math.log10,
  hbar = h / (2 * Math.PI);
export const limitsDefault = Object.freeze({
  massKg: 1,
  radiusM: Math.cbrt(3e-3 / (4 * Math.PI)),
  activeFraction: 0.01,
  seconds: 1,
  temperatureK: 300,
  heatW: 100,
  qubits: 100,
  supportBits: 30,
  logLayers: 6,
  erasures: 1,
  rounds: 1000,
});
export const hosts = {
  desktop: limitsDefault,
  reversible: { ...limitsDefault, erasures: 0 },
  large: {
    ...limitsDefault,
    massKg: 1e12,
    radiusM: 1e4,
    seconds: 1e5,
    heatW: 1e12,
    qubits: 200,
    supportBits: 40,
    logLayers: 9,
  },
  horizon: { ...limitsDefault, massKg: 2e30, radiusM: 1000 },
};
// Lloyd (2000), pp. 5 and 11 of arXiv:quant-ph/9908043v3.
// This ideal photon gas is a separate experiment from the adjustable heat bath.
export function laptop() {
  const E = c * c,
    V = 1e-3,
    a = (8 * Math.PI ** 5 * k ** 4) / (15 * h ** 3 * c ** 3);
  const T = (E / (a * V)) ** 0.25,
    S = (4 * E) / (3 * T);
  return { joules: E, rate: (4 * E) / h, photonK: T, entropy: S, photonBits: S / (k * Math.LN2) };
}
function validate(s) {
  for (const [name, lo, hi] of [
    ["massKg", 1e-15, 1e60],
    ["radiusM", 1e-12, 1e35],
    ["activeFraction", 1e-30, 1],
    ["seconds", 1e-15, 1e30],
    ["temperatureK", 1e-9, 1e12],
    ["heatW", 1e-20, 1e65],
    ["qubits", 1, 1000000],
    ["supportBits", 0, s.qubits],
    ["logLayers", 0, 200],
    ["erasures", 0, 1e9],
    ["rounds", 0, 1e15],
  ])
    num(s[name], lo, hi);
  for (const name of ["qubits", "supportBits", "rounds"])
    if (!Number.isSafeInteger(s[name]))
      throw new RangeError("Use whole numbers for qubits, support bits and rounds");
}
export function limits(s) {
  validate(s);
  const {
    massKg: m,
    radiusM: r,
    activeFraction: f,
    seconds: t,
    temperatureK: T,
    heatW: P,
    qubits: n,
    supportBits: b,
    logLayers: l,
    erasures: e,
    rounds,
  } = s;
  const E = m * c * c,
    rs = (2 * G * m) / (c * c),
    compactness = rs / r;
  // The weak-field threshold is a scope guard, not a universal phase transition.
  const regime = compactness >= 1 ? "horizon" : compactness > 1e-4 ? "outside" : "weak";
  const capacity = {
    bekenstein: log((2 * Math.PI * r * E) / (hbar * c * Math.LN2)),
    area: log((Math.PI * r * r * c ** 3) / (G * hbar * Math.LN2)),
    transitions: log((4 * E * f * t) / h),
    erased: log((P * t) / (k * T * Math.LN2)),
    traversals: log((c * t) / (2 * r)),
  };
  const rows = [
    ["logical", log(n), log(n)], // one binary degree of freedom per logical qubit
    ["dense", n * log(2) + log(128), n * log(2)],
    ["indexed", b * log(2) + log(128 + n), b * log(2)],
  ].map(([id, bits, records]) => {
    const transitions = records + l;
    const demand = {
      bits,
      transitions,
      erased: e === 0 ? null : transitions + log(e),
      traversals: rounds === 0 ? null : log(rounds),
    };
    if (regime !== "weak") return { id, demand, margins: null, status: "unscored", limiting: null };
    const margins = {
      memory: capacity.bekenstein - bits,
      speed: capacity.transitions - transitions,
      heat: e === 0 ? null : capacity.erased - demand.erased,
      signal: rounds === 0 ? null : capacity.traversals - demand.traversals,
    };
    const [limiting, min] = Object.entries(margins)
      .filter(([, x]) => x !== null)
      .sort((a, b) => a[1] - b[1])[0];
    return {
      id,
      demand,
      margins,
      status: min < -1e-12 ? "excluded" : min <= 1e-12 ? "boundary" : "open",
      limiting,
    };
  });
  // Invert each dense-vector inequality for the largest positive qubit count.
  // Use the same numerical tolerance as the forward check.
  const capBits = (x) => Math.max(0, Math.floor((x + 1e-12) / log(2)));
  const memory = capBits(capacity.bekenstein - log(128));
  const speed = capBits(capacity.transitions - l);
  const heat = e === 0 ? null : capBits(capacity.erased - l - log(e));
  const blocked = rounds > 0 && capacity.traversals - log(rounds) < -1e-12;
  const maxQubits = blocked ? 0 : Math.min(memory, speed, heat ?? Infinity);
  const denseFrontier = regime === "weak" ? { memory, speed, heat, blocked, maxQubits } : null;
  return {
    regime,
    compactness,
    schwarzschildM: rs,
    capacity: regime === "weak" ? capacity : null,
    denseFrontier,
    rows,
  };
}
