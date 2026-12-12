// Lengths are stored as millimetres (number). Feet-inch is what the mistri types and reads.
export const MM_PER_FT = 304.8;
export const MM_PER_IN = 25.4;
export const CFT_PER_M3 = 35.314666721488590; // (1 / 0.3048)^3
export const SQFT_PER_M2 = 10.763910416709722; // (1 / 0.3048)^2

export function ftInToMm(ft: number, inch: number): number {
  return ft * MM_PER_FT + inch * MM_PER_IN;
}

/** Splits mm into whole feet and inches, inches rounded to `inchStep` (default ½"). */
export function mmToFtIn(mm: number, inchStep = 0.5): { ft: number; inch: number } {
  const totalIn = Math.round(mm / MM_PER_IN / inchStep) * inchStep;
  let ft = Math.floor(totalIn / 12 + 1e-9);
  let inch = +(totalIn - ft * 12).toFixed(3);
  if (inch >= 12) { ft += 1; inch -= 12; }
  return { ft, inch };
}

export const mToMm = (m: number) => m * 1000;
export const mmToM = (mm: number) => mm / 1000;
export const m3ToCft = (m3: number) => m3 * CFT_PER_M3;
export const cftToM3 = (cft: number) => cft / CFT_PER_M3;
export const m2ToSqft = (m2: number) => m2 * SQFT_PER_M2;
