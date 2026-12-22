import {FPS} from '../brand/tokens';
import {EASE, clamp} from '../lib/anim';

/**
 * E023 · Find One Crack (Qur'an 67:3-4). The picture is a Three.js plate (tools/e023, frames 0-1199 = 40 s, itself a pure function of t);
 * this file holds the text cues on top of it. 120 BPM grid; tools/e023_audio.py mirrors these numbers and tools/e023/world/path.js holds the camera.
 */
export const EP_SECONDS = 37.0;
export const OUTRO_SECONDS = 3;
export const EP_FRAMES = Math.round(EP_SECONDS * FPS); // 1110
export const TOTAL_FRAMES = EP_FRAMES + OUTRO_SECONDS * FPS; // 1200
export const LOOP_SECONDS = TOTAL_FRAMES / FPS; // 40

export const CUE = {
  crack: 0.5, // the word splits
  dare: 1.2,
  hookOut: 3.05,
  look: 4.3, lookEn: 5.0, lookOut: 7.35, // 67:3
  moon: 8.05, moonOut: 10.0,
  saturn: 10.5, saturnOut: 12.45,
  milky: 15.1, milkyOut: 17.8,
  far: 18.2, farOut: 20.85,
  dot: 21.15, dotOut: 23.0,
  again: 23.3, againEn: 23.9, againOut: 25.75, // 67:4a
  back: 26.1, backEn: 26.5, backOut: 28.95, // 67:4b
  tired: 29.3, tiredEn: 29.75, tiredOut: 31.2, // 67:4c
  sky: 31.4, eyes: 32.4, lessonOut: 34.1,
  lens1: 34.35, lens2: 35.1, lensOut: 37.0,
} as const;

/** The plate's own dive into the pupil (tools/e023/world/path.js: dive0 = 2.5, dive1 = 4.35). */
export const dive = (t: number) => {
  const c = clamp((t - 2.5) / 1.85);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
export const PUPIL = {x: 540, y: 930, r: 395} as const;
export {EASE};
