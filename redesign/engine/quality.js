// Lowers resolution when frames are persistently slow (soft light hides it well).
// A display or battery saver capped at 30 fps looks identical to a slow GPU, so
// a step that doesn't make frames faster is undone and we stop trying.
export function adaptiveQuality() {
  let samples = [], trial = null, settled = false;
  return {
    value: 1,
    sample(ms) {
      if (settled || ms > 250 || samples.push(ms) < 45) return;
      const median = samples.sort((a, b) => a - b)[22];
      samples = [];
      if (trial && median > trial.ms * 0.88) { this.value = trial.value; settled = true; return; }
      if (median > 22 && this.value > 0.45) { trial = { value: this.value, ms: median }; this.value *= 0.75; } else trial = null;
    },
  };
}
