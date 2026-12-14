// The gallery's sound: the built-in synthesiser, made on the first switch-on (browsers start audio only after a
// click). Kept behind one small function so the page still works where audio is unavailable.
import type { HostCallbacks } from '../core/types.ts';
import { createSynth } from '../hosts/sound.ts';

export interface PageSound { callbacks: Pick<HostCallbacks, 'sound' | 'soundStop'>; resume(): Promise<void> }

export function openSound(): PageSound | null {
  if (typeof AudioContext === 'undefined') return null;
  const synth = createSynth({ volume: 0.45 });
  return { callbacks: synth.callbacks, resume: () => synth.resume() };
}
