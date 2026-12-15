// Runs the ancestor-argument Monte Carlo off the main thread, so the page keeps
// responding on slow devices. Same engine, same seed: the result is identical to a
// call on the main thread.
import { runUncertainty } from "/engine/index.mjs";

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ id: data.id, result: runUncertainty(data.ranges, data.options) });
  } catch (e) {
    self.postMessage({ id: data.id, error: e.message });
  }
};
