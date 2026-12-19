import { defineEffect, ease } from '../../core/index.ts';
import { relayView, relayMarks, relayStrip } from '../../shapes/broadcast-freeze.ts';

const lockAt = 0.2;
const duration = 2.4;

export default defineEffect({
  id: 'screen.broadcast-freeze', title: 'Broadcast freeze with glitching captions', category: 'screen',
  use: 'Centre on a video feed when reception fails; pass the caption as text, or hide the scenery and hold your own footage between the freeze and resume signals.',
  find: {
    en: ['broadcast freeze with glitching captions', 'frozen broadcast', 'tearing subtitles', 'stalled video feed', 'closed caption glitch', 'signal dropout', 'stuck television picture'],
    zh: ['直播画面卡住字幕闪烁', '电视画面冻结', '字幕撕裂', '信号中断', '视频卡顿'],
  },
  events: ['level.start', 'checkpoint'], timing: 'once', duration, extent: 3.25, extentMax: 4.2,
  kind: 'hud', objects: ['scenery'], needs: ['text'],
  params: {
    width: { default: 6.2, min: 4, max: 8, about: 'Width of the receiver picture in effect units.' },
    hold: { default: 1.18, min: 0.68, max: 1.42, about: 'Seconds the decoder repeats a single frame before recovery.' },
    blockCount: { default: 12, min: 6, max: 24, about: 'Packet columns across a half picture before aspect correction.' },
    damage: { default: 0.8, min: 0.2, max: 1.4, about: 'Displacement and colour loss inside the stuck video packets.' },
    caption: { default: 1, min: 0.72, max: 1.26, about: 'Relative height of the caption strip and lettering.' },
    rate: { default: 10, min: 4, max: 18, about: 'Caption decoder updates per second while the picture is stuck.' },
    tear: { default: 0.09, min: 0.025, max: 0.15, about: 'Horizontal excursion of damaged caption rows as a fraction of strip width.' },
  },
  variants: {
    emergency: { about: 'An amber emergency relay with oversized captions and broad frozen blocks.', colors: ['#ff633c', '#542456', '#ffdf63'], params: { blockCount: 7, caption: 1.22, damage: 1.24 } },
    monitor: { about: 'A small green security monitor loses sync for a short beat.', colors: ['#30efb3', '#124956', '#bbffcb'], params: { width: 4.5, hold: 0.72, rate: 5, tear: 0.035 } },
    scrambled: { about: 'A prolonged digital failure throws fast strips across a finely tiled image.', params: { hold: 1.4, rate: 16, blockCount: 22, tear: 0.146, damage: 1.34 }, parts: { viewfinder: { off: true } } },
  },
  build(fx) {
    const { width, hold, blockCount, damage, caption, rate, tear } = fx.p as Record<'width' | 'hold' | 'blockCount' | 'damage' | 'caption' | 'rate' | 'tear', number>;
    const seed = fx.rand.range(1, 42);
    const pan = fx.rand.range(0.44, 0.64);
    const calm = fx.reduced;
    const strength = Math.min(1.1, Math.sqrt(fx.intensity)) * (calm ? 0.24 : 1);
    const release = lockAt + hold / duration;
    const locked = (u: number) => u >= lockAt && u < release ? 1 : 0;
    const frame = (u: number) => (Math.min(0, u - lockAt) + Math.max(0, u - release)) * pan * (calm ? 0.12 : 1);
    const tick = (u: number) => Math.floor(Math.max(0, u - lockAt) * duration * (calm ? 2 : rate));
    const visible = (u: number) => ease.outCubic(Math.min(1, u / 0.12))
      * ease.smooth(Math.max(0, Math.min(1, (0.973 - u) / 0.17)));
    const w = width / 2;
    const h = w * 0.57;
    const wide = (u: number) => w * visible(u);
    const high = (u: number) => h * visible(u);
    const y = (u: number) => -0.55 * high(u);
    const jitter = (u: number) => Math.sin(tick(u) * 7.82 + seed) * strength * tear * locked(u);
    const echo = (u: number) => Math.sin(tick(u) * 2.51 + seed);
    const noise = (u: number) => locked(u) * strength;
    const strip = {
      pos: (u: number): [number, number] => [0, y(u)],
      size: [(u: number) => 0.89 * wide(u), (u: number) => 0.267 * high(u) * caption],
      color: 'secondary', color2: 'primary', color3: 'accent',
    } as const;
    const rows = { seed, stepId: tick, bright: fx.look.backdrop === 'light' ? 1 : 0, tear: (u: number) => tear * noise(u) };
    fx.shape(relayView, { name: 'scenery', size: [(u) => wide(u) / 0.88, (u) => high(u) / 0.88], color: 'secondary', color2: 'primary', color3: 'accent',
      p: { seed, frame, grain: blockCount, damage: (u) => damage * noise(u) } });
    fx.shape(relayMarks, { name: 'viewfinder', size: [wide, high], color: 'primary', color2: 'secondary', color3: 'core',
      p: { seed: fx.rand.next(), lock: locked } });
    fx.shape(relayStrip, { ...strip, name: 'captionBar', p: rows });

    const text = fx.label.trim() || 'SIGNAL LOST';
    const units = Array.from(text).reduce((n, ch) => n + (ch.codePointAt(0)! >= 0x2e80 ? 1.14 : 0.77), 0);
    const cap = Math.min(0.4 * caption, 2.32 / units);
    const size = (u: number) => cap * high(u);
    for (const side of [-1, 1]) {
      fx.text({ name: 'echoes', text, color: side < 0 ? 'primary' : 'accent', size,
        pos: (u) => [wide(u) * (jitter(u) + side * tear * noise(u) * 0.68), y(u) + side * size(u) * 0.09 * noise(u)],
        alpha: (u) => 0.73 * noise(u) * Math.max(0, side * echo(u)) });
    }
    fx.text({ name: 'caption', text, size, color: 'core', pos: (u) => [wide(u) * jitter(u) * 0.48, y(u)] });
    fx.shape(relayStrip, { ...strip, name: 'dropouts', alpha: (u) => 0.88 * noise(u), p: { ...rows, noise: 1 } });
    fx.signal('freeze', lockAt * duration);
    fx.signal('resume', release * duration);
    fx.feel({ at: lockAt * duration, hitstop: 55 });
    fx.sound('hit', { at: lockAt * duration, pitch: 1.6, volume: 0.25 });
    fx.sound('sweep', { at: release * duration, pitch: 1.35, volume: 0.16 });
  },
});
