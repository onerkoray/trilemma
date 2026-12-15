// Neal, arXiv math/0608592, section 7.1, equations 23–29.
// Integrate the exponential tilt of a Gaussian prior on log10(p f).
import { num } from "./worlds.mjs";

export const nealDefault = { sigmaP: 1.25, sigmaF: 0.75, sigmaPart: 0.2, volume: 1 };
const L = Math.LN10;
const cases = [
  [0, 0.137, 0.111],
  [0.1, 0.12, 0.097],
  [1, 0.116, 0.093],
  [10, 0.111, 0.089],
];
function solve(s, volume, steps) {
  const a = s.sigmaP ** 2,
    b = s.sigmaF ** 2,
    t = s.sigmaPart ** 2;
  const scale = Math.sqrt(a + b);
  const prior = 0.1 * Math.exp((L * L * t) / 2);
  if (volume === 0) return { volume, p: prior * Math.exp(L * L * t), f: prior };
  // E exp(-V*10^Y) under two normal location shifts.
  let norm = 0,
    tilt = 0;
  for (let i = 0; i <= steps; i++) {
    const z = -12 + (24 * i) / steps;
    const weight = (i === 0 || i === steps ? 1 : i % 2 ? 4 : 2) * Math.exp((-z * z) / 2);
    const mean = volume * 10 ** (a * L + scale * z);
    norm += weight * Math.exp(-mean);
    tilt += weight * Math.exp(-mean * Math.exp(t * L * L));
  }
  const f = (prior * tilt) / norm;
  return { volume, p: f * Math.exp(t * L * L), f };
}
export function neal(s) {
  num(s.sigmaP, 0.25, 2);
  num(s.sigmaF, 0.25, 2);
  num(s.sigmaPart, 0, Math.min(0.5, s.sigmaP, s.sigmaF));
  num(s.volume, 0, 100);
  const selected = solve(s, s.volume, 2048);
  const coarse = solve(s, s.volume, 1024);
  const prior = 0.1 * Math.exp((L * L * s.sigmaPart ** 2) / 2);
  const curve = [0, ...Array.from({ length: 61 }, (_, i) => 10 ** (-4 + i / 10))].map((v) =>
    solve(s, v, 2048),
  );
  const benchmark = cases.map(([v, publishedP, publishedF]) => {
    const r = solve(nealDefault, v, 4096);
    return {
      ...r,
      publishedP,
      publishedF,
      withinP: Math.abs(r.p - publishedP) < 0.0005,
      withinF: Math.abs(r.f - publishedF) < 0.0005,
    };
  });
  return {
    prior,
    selected,
    curve,
    benchmark,
    resolutionDelta: Math.max(Math.abs(selected.p - coarse.p), Math.abs(selected.f - coarse.f)),
  };
}
