/* Mouse look in the passage: the mouse turns the camera's gaze a little, eased, and the effect fades out
   while you pass through the gate and near the end of the walk. Scroll still decides where you are.
   (Original note: bounded gaze adds parallax to the authored path, never smoothing scroll progress.) */
export function createEntranceLook() {
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0;
  const clamp = (v) => Math.max(-1, Math.min(1, Number.isFinite(v) ? v : 0));
  const smooth = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  return {
    set(a, b) {
      tx = clamp(a);
      ty = clamp(b);
    },
    reset() {
      tx = ty = x = y = 0;
    },
    step(dt, p, enabled = true) {
      if (!enabled) {
        tx = ty = x = y = 0;
        return { x: 0, y: 0, weight: 0 };
      }
      const a = 1 - Math.exp(-Math.max(0, Math.min(0.05, dt)) * 6.5);
      x += (tx - x) * a;
      y += (ty - y) * a;
      const gateClearance = 1 - 0.4 * smooth(0.35, 0.5, p) * (1 - smooth(0.64, 0.73, p));
      const weight = gateClearance * (1 - smooth(0.79, 0.96, p));
      return { x: x * weight, y: y * weight, weight };
    },
  };
}
