/*
 * How long each photo holds in a photos → short video (M15.4). Client-safe, so
 * Create shows the same length the worker renders. Whole beats near 3 s, so the
 * cuts land on the beat; with no tempo it is 3 s flat.
 */
export const SLIDESHOW = { width: 1080, height: 1920, fps: 30, targetSeconds: 3 } as const;

export function secondsPerPhoto(bpm: number | null): number {
  if (!bpm || bpm < 40 || bpm > 240) return SLIDESHOW.targetSeconds;
  const beat = 60 / bpm;
  return Number((Math.max(1, Math.round(SLIDESHOW.targetSeconds / beat)) * beat).toFixed(3));
}

export const slideshowSeconds = (photos: number, bpm: number | null) => Number((photos * secondsPerPhoto(bpm)).toFixed(3));
