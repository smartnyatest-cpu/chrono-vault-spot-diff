/**
 * Stage layout rectangles, interactive accusation hitboxes, and warm studio lighting presets.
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
  daylight: { label: 'Day', sky: 0x4a301e, hemiSky: 0xfffaf0, hemiGnd: 0x9c8c7a, sunColor: 0xfff4d8, sunInt: 1.85 },
  sunset: { label: 'Sunset', sky: 0x3f2418, hemiSky: 0xffedd5, hemiGnd: 0x7c5c48, sunColor: 0xfdba74, sunInt: 1.75 },
  night: { label: 'Night', sky: 0x251e1a, hemiSky: 0xdbeafe, hemiGnd: 0x475569, sunColor: 0xfef3c7, sunInt: 1.35 },
};
