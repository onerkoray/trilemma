// Compare the stored result with a fresh local computation.
export function verify(got, want, path = "result") {
  if (got === want) return;
  if (
    path === "result.resolutionDelta" &&
    Number.isFinite(got) &&
    got >= 0 &&
    Math.abs(got - want) <= 1e-14
  )
    return;
  if (
    typeof got === "number" &&
    typeof want === "number" &&
    Number.isFinite(got) &&
    Number.isFinite(want) &&
    Math.abs(got - want) <= 1e-11 * Math.max(1e-300, Math.abs(got), Math.abs(want))
  )
    return;
  if (
    got &&
    want &&
    typeof got === "object" &&
    typeof want === "object" &&
    Array.isArray(got) === Array.isArray(want) &&
    Object.keys(got).length === Object.keys(want).length
  ) {
    for (const k of Object.keys(want)) {
      if (!Object.hasOwn(got, k)) throw Error("Missing field at " + path + "." + k);
      verify(got[k], want[k], path + "." + k);
    }
    return;
  }
  throw Error("Mismatch at " + path);
}
