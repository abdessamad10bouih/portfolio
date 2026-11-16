/**
 * "App ready" signal: the loader marks the app ready as its curtain lifts, and
 * entrance animations (hero, nav, portrait assembly) wait for it so they don't
 * play hidden behind the loading screen.
 */
let ready = false;
const listeners = new Set<() => void>();

export function markAppReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((cb) => cb());
  listeners.clear();
}

/** Runs `cb` once the app is ready (immediately if it already is). Returns an unsubscribe. */
export function onAppReady(cb: () => void) {
  if (ready) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
