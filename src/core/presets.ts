// Common opening sizes on Nepali houses, in feet. Only a starting point: every
// opening's width/height can be changed after it is added.
import { ftInToMm } from './units';

export interface OpeningPreset {
  key: 'door' | 'mainDoor' | 'window' | 'smallWindow' | 'vent';
  w: [number, number]; // ft, in
  h: [number, number];
  sill: [number, number];
}

export const OPENING_PRESETS: OpeningPreset[] = [
  { key: 'door', w: [3, 0], h: [7, 0], sill: [0, 0] },
  { key: 'mainDoor', w: [3, 6], h: [7, 0], sill: [0, 0] },
  { key: 'window', w: [4, 0], h: [4, 0], sill: [3, 0] },
  { key: 'smallWindow', w: [2, 0], h: [3, 0], sill: [4, 0] },
  { key: 'vent', w: [2, 0], h: [1, 6], sill: [5, 6] }
];

export function presetMm(p: OpeningPreset) {
  return { w: ftInToMm(...p.w), h: ftInToMm(...p.h), sill: ftInToMm(...p.sill) };
}
