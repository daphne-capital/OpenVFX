import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { stutterBubble } from '../../shapes/dialogue-stutter.ts';

type Controls = 'width' | 'height' | 'rim' | 'letters' | 'tremor' | 'skip' | 'beats' | 'rate';
const duration = 2.2;

function advance(char: string): number {
  if (/\s/.test(char)) return 0.46;
  if (/[ilI!.,:;'|]/.test(char)) return 0.53;
  if (/[MW@%]/.test(char)) return 1.12;
  return char.codePointAt(0)! > 0x2ff ? 1.12 : 0.73;
}

function dialogue(calm: boolean) {
  return (fx: Fx<Controls>) => {
    const { width, height, rim, letters, tremor, skip, beats, rate } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const w = width / 2, h = height / 2;
    const flat = fx.look.solid > 0;
    const phase = fx.rand.next() * Math.PI * 2;
    const tail = -0.57 + fx.rand.next() * 0.19;
    const scale = (u: number) => ease.outCubic(clamp01(u / 0.12)) * clamp01((0.95 - u) / 0.16);
    const ink = (u: number) => ease.outCubic(clamp01((u - 0.04) / 0.09)) * scale(u);
    const alpha = (u: number) => flat ? (ink(u) > 0.03 ? 1 : 0) : ink(u);
    fx.shape(stutterBubble, {
      name: 'box', dur: duration, size: [u => w * scale(u), u => h * scale(u)],
      color: 'secondary', color2: 'primary', color3: 'accent', p: { ratio: w / h, rim, tail },
    });

    // Keep longer lines intact by moving adjacent letters in small groups.
    const chars = Array.from(fx.label.trim() || 'W-WAIT!');
    const units = chars.reduce((sum, c) => sum + advance(c), 0);
    const cap = Math.min(h * letters, 1.5 * w / units);
    const clearance = h * (0.6 - rim) - 0.41 * cap;
    const stride = Math.ceil(chars.length / 14);
    let cursor = -units * cap * 0.5;
    for (let i = 0; i < chars.length; i += stride) {
      const group = chars.slice(i, i + stride);
      const span = cap * group.reduce((sum, c) => sum + advance(c), 0);
      const x = cursor + span * 0.5;
      cursor += span;
      const text = group.join('');
      const seed = fx.rand.next() * Math.PI * 2;
      const frequency = rate * (0.86 + 0.28 * fx.rand.next());
      const shake = (u: number) => Math.sin(u * duration * frequency * Math.PI * 2 + seed);
      // A missed beat: the letter springs up, drops, then repeats a shorter step.
      const hop = (u: number) => {
        const t = (u * beats + 1 - 0.53 * i / chars.length) % 1;
        if (t < 0.27) return Math.sin(Math.PI * t / 0.27);
        if (t < 0.46) return 0.48 * Math.sin(Math.PI * (t - 0.27) / 0.19);
        return 0;
      };
      const motion = (u: number) => calm ? 0 : Math.min(k, 1.3) * clamp01((0.78 - u) / 0.14);
      if (text.trim()) fx.text({
        name: 'letters', text, dur: duration, color: 'primary',
        size: u => cap * ink(u), alpha,
        pos: u => [scale(u) * (x + cap * motion(u) * tremor * 0.42 * shake(u + 0.013)),
          scale(u) * (h * 0.15 + Math.max(-clearance, Math.min(clearance,
            cap * motion(u) * (tremor * shake(u) + skip * (hop(u) - 0.27)))))],
        rot: u => motion(u) * tremor * 1.3 * shake(u - 0.012),
      });
    }

    // A pair of short agitation strokes outside the upper corner of the box.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        fx.ribbon({
          name: 'ticks', dur: duration, color: j ? 'primary' : 'accent', alpha,
          width: u => h * (0.085 + 0.3 * rim) * ink(u), taper: s => 1 - 0.65 * s,
          path: (s, u) => {
            const reach = calm ? 0.36 : 0.36 + 0.1 * Math.sin(phase + u * beats * Math.PI * 2 + j);
            return [side * (0.77 * w + h * (0.25 * j + s * reach * (0.34 + j * 0.6))) * scale(u),
              h * (0.99 - 0.13 * j + s * reach * (1 - 0.42 * j)) * scale(u)];
          },
        });
      }
    }
    fx.sound('pop', { at: 0.08, volume: 0.26, pitch: 1.15 });
    fx.sound('pop', { at: 0.08 + 0.27 * duration / beats, volume: 0.16, pitch: 1.42 });
  };
}

export default defineEffect({
  id: 'text.dialogue-stutter', title: 'Trembling dialogue box', category: 'text',
  use: 'Play a short line of startled speech at the centre of a dialogue box, with letters that shake and skip twice before settling.',
  find: {
    en: ['trembling skipping dialogue box text', 'stuttering speech bubble', 'shaky letters', 'nervous dialogue', 'jittery text'],
    zh: ['对话框文字颤抖跳动', '结巴的气泡文字', '紧张对白', '抖动字幕'],
  },
  events: ['ui.error'], timing: 'once', duration, extent: 3, extentMax: 3.9,
  kind: 'glyph', objects: ['box', 'ticks'], needs: ['text'],
  params: {
    width: { default: 5.4, min: 4, max: 7, about: 'Full width of the speech box before its rounded inset.' },
    height: { default: 2.25, min: 1.65, max: 2.8, about: 'Height of the box including its speech tail.' },
    rim: { default: 0.095, min: 0.055, max: 0.16, about: 'Thickness of the coloured lip in half-heights.' },
    letters: { default: 0.65, min: 0.42, max: 0.77, about: 'Cap height relative to half the box height, fitted down for long lines.' },
    tremor: { default: 0.105, min: 0.025, max: 0.18, about: 'Amplitude of the independent shivers in letter heights.' },
    skip: { default: 0.34, min: 0.1, max: 0.49, about: 'Height of a skipped beat in letter heights.' },
    beats: { default: 3, min: 1, max: 5, about: 'Number of double hops travelling down the line per play.' },
    rate: { default: 10, min: 4, max: 16, about: 'Average number of fine tremors per second.' },
  },
  variants: {
    whisper: { about: 'A small hushed admission with tiny shivers and no agitation strokes.', scale: 0.8, colors: ['#8de9dd', '#30346d', '#919cff'], params: { height: 1.8, tremor: 0.04, beats: 1, skip: 0.12 }, parts: { ticks: { off: true } } },
    panic: { about: 'A frantic cry with a thick hot rim and rapid, high skips.', colors: ['#ff5b41', '#411641', '#ffbf43'], params: { beats: 5, skip: 0.45, rate: 14, rim: 0.15, height: 2.65 } },
    hesitation: { about: 'A long, slow hesitation stretched across a wide violet box.', speed: 0.73, colors: ['#bf91ff', '#302150', '#e182dd'], params: { width: 6.8, rate: 4, beats: 2, letters: 0.52 } },
  },
  build: dialogue(false), reduced: dialogue(true),
});
