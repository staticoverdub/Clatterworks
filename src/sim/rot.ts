// Rotations are stored as an integer number of 15° steps (0..23).
// cos/sin come from exact square-root formulas, never Math.sin/Math.cos,
// because sqrt is correctly rounded in every JS engine and the trig functions are not.

const S2 = Math.sqrt(2);
const S3 = Math.sqrt(3);
const S6 = Math.sqrt(6);

// cos of 0°, 15°, 30°, 45°, 60°, 75°, 90°
const COS_Q = [1, (S6 + S2) / 4, S3 / 2, S2 / 2, 0.5, (S6 - S2) / 4, 0];

export const ROT_STEPS = 24;
export const ROT_STEP_RAD = Math.PI / 12;

function cosStep(k: number): number {
  k = ((k % 24) + 24) % 24;
  if (k <= 6) return COS_Q[k];
  if (k <= 12) return -COS_Q[12 - k];
  if (k <= 18) return -COS_Q[k - 12];
  return COS_Q[24 - k];
}

export function rotCos(k: number): number {
  return cosStep(k);
}

export function rotSin(k: number): number {
  return cosStep(k - 6);
}

export function normRot(k: number): number {
  return ((k % 24) + 24) % 24;
}
