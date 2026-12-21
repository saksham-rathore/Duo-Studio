// JS equivalents of the transitions.dev tokens in app/globals.css.
export const motionValues = {
  quick: 0.15,
  fast: 0.25,
  medium: 0.35,
  slow: 0.4,
  smoothOut: [0.22, 1, 0.36, 1],
};

export function readMotionMs(name, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(value) ? value : fallback;
}
