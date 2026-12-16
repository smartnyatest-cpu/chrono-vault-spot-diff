/**
 * Stage layout rectangles, interactive accusation hitboxes, and sky lighting presets.
 */

export const LEFT_RECT = { x: 46, y: 42, w: 560, h: 490 };
export const RIGHT_RECT = { x: 674, y: 42, w: 560, h: 490 };

export const ACCUSE_BTNS = ['phantom', 'tinker', 'mimic', 'eclipse'].map((id, i) => ({
  id,
  x: 808 + (i % 2) * 206,
  y: 598 + Math.floor(i / 2) * 30,
  w: 198,
  h: 24,
}));

export const SKY_PRESETS = {
  daylight: { label: 'Day', sky: 0x3b82f6, hemiSky: 0xe0f2fe, hemiGnd: 0x475569, sunColor: 0xfffbeb, sunInt: 1.45, fog: 0x3b82f6 },
  sunset: { label: 'Sunset', sky: 0x9a3412, hemiSky: 0xfed7aa, hemiGnd: 0x3b2334, sunColor: 0xfdba74, sunInt: 1.55, fog: 0x9a3412 },
  night: { label: 'Night', sky: 0x0f172a, hemiSky: 0x93c5fd, hemiGnd: 0x1e293b, sunColor: 0xfef3c7, sunInt: 1.05, fog: 0x0f172a },
};
