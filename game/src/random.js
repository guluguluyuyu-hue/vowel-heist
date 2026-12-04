// A tiny seeded random source (mulberry32): the same seed always deals the same round,
// which is what makes the screenshot scenes reproducible. Nothing here touches the DOM.

/** A random generator seeded by `seed`: call it for a float in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number from `min` to `max`, both included, drawn from `random`. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One item of `items`, drawn from `random`. */
export function pickRandom(random, items) {
  return items[Math.floor(random() * items.length)];
}
