// Screenshot mode: ?shot=1..4 loads one of the four agreed checkpoints
// whole, so a screenshot always shows the agreed numbers. ?shot=start,
// ?shot=play and ?shot=end are the starter's names for shots 1, 2 and 4.
// When the shot is ready, window.__shotReady is set for the capture script.
import { checkpointState } from "./state.js";

const ALIASES = { start: 1, play: 2, end: 4 };

export function shotFromQuery(search) {
  const q = new URLSearchParams(search);
  const raw = q.get("shot");
  if (!raw) return 0;
  if (ALIASES[raw]) return ALIASES[raw];
  const n = Number(raw);
  return n >= 1 && n <= 4 ? n : 0;
}

export function stateForQuery(search) {
  const n = shotFromQuery(search);
  return n ? checkpointState(n) : null;
}

export function markShotReady() {
  window.__shotReady = true;
}
