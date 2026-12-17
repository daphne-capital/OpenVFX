import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { raisedHand } from '../../shapes/arcane-raised-hands-sparks.ts';
import { palmBird } from '../../shapes/palm-flock.ts';

type Controls = 'count' | 'wingspan' | 'spread' | 'height' | 'beats' | 'handSize' | 'powder' | 'pair';

function release(fx: Fx<Controls>, calm: boolean) {
  const p = fx.p;
  const power = Math.sqrt(fx.intensity);
  const hand = p.handSize * power;
  const open = keys([0, 0.52], [0.17, 1], [0.68, 1], [1, 0]);
  const paired = p.pair >= 0.5;
  for (const side of paired ? [-1, 1] : [1]) {
    const x = paired ? hand * side * 0.58 : 0;
    fx.shape(raisedHand, {
      name: 'hands', dur: 1.32, size: u => hand * open(u),
      pos: u => [x, -hand * (0.1 + (calm ? 0 : 0.22 * (1 - ease.outCubic(clamp01(u * 5)))))],
      rot: u => -side * (0.25 + (calm ? 0 : 0.18 * ease.out(clamp01(u * 4)))),
      color: 'secondary', color2: 'primary', color3: 'accent',
      p: { flip: side > 0 ? 1 : 0, spread: u => 0.4 + ease.out(clamp01(u * 3)), glowAmt: fall(0.22) },
    });
    fx.sprites({
      name: 'powder', at: 0.13, sprite: 'puff', count: 11 * p.powder * fx.intensity, emit: 0.19,
      from: { shape: 'point', at: [x, 0.12 * hand] }, dir: Math.PI / 2, spread: 1.85,
      speed: calm ? [0.7, 1.7] : [1.7, 4.2], gravity: 1.3, drag: 3,
      size: [0.08 * p.powder, 0.16 * p.powder], life: [0.38, 0.73],
      sizeOver: keys([0, 0.35], [0.4, 1], [1, 0]), color: ['core', 'primary', 'secondary'], alpha: 0.8, glow: 0,
    });
    fx.sprites({
      name: 'flecks', at: 0.17, sprite: 'mote', count: 14 * fx.intensity, emit: 0.18,
      from: { shape: 'point', at: [x, 0.14 * hand] }, dir: Math.PI / 2, spread: 2.45,
      speed: calm ? [1, 2] : [2.2, 6], gravity: 3, drag: 2.4, size: [0.035, 0.081],
      life: [0.53, 1.03], sizeOver: fall(0.48), color: ['core', 'accent'], glow: 0.5,
    });
  }

  const count = Math.max(2, Math.round(p.count * power));
  for (let i = 0; i < count; i++) {
    const lane = (2 * i) / (count - 1) - 1;
    const side = lane === 0 ? fx.rand.sign() : Math.sign(lane);
    const phase = fx.rand.angle();
    const at = 0.1 + fx.rand.range(0, 0.09) + (i % 2) * 0.19;
    const dur = fx.rand.range(1.04, 1.32);
    const span = p.wingspan * power * fx.rand.range(0.91, 1.09);
    const silhouette = fade(0.16, 0.3);
    const distance = power * (calm ? 0.67 : 1);
    const height = distance * p.height * (1 - 0.32 * lane * lane) * (i % 2 ? 0.65 : 1);
    const drift = distance * lane * p.spread;
    const beat = (u: number) => Math.sin(phase + TAU * p.beats * u * dur);
    fx.shape(palmBird, {
      name: 'birds', at, dur,
      pos: u => {
        const progress = calm ? 0.39 + 0.61 * u : 0.52 * ease.outCubic(u) + 0.48 * u;
        return [drift * progress, height * progress + hand * 0.13 + (calm ? 0 : 0.048 * beat(u))];
      },
      size: u => span * silhouette(u),
      rot: u => side * (0.19 + 0.49 * (1 - Math.abs(lane)) + (calm ? 0 : 0.32 * (1 - u))),
      color: 'core', color2: 'secondary', color3: i % 2 ? 'accent' : 'primary',
      p: { facing: side, beat: u => calm ? 0.84 : 0.19 + 0.8 * beat(u) },
    });
  }
  fx.sound('whoosh', { at: 0.1, volume: 0.62, pitch: 1.25 });
  fx.sound('sweep', { at: 0.32, volume: 0.32, pitch: 1.65 });
}

export default defineEffect({
  id: 'nature.palm-flock',
  title: 'Birds bursting from a hand',
  category: 'nature',
  use: 'Play at the palm when a spell releases a flock of birds into the air.',
  find: {
    en: ['birds bursting from hand', 'release doves', 'flock taking flight', 'wings fluttering', 'open palm'],
    zh: ['手中飞出鸟群', '放飞白鸽', '群鸟起飞', '振翅', '手掌'],
  },
  events: ['charge.release', 'levelup'],
  timing: 'once',
  duration: 1.8,
  center: [0, 0.87],
  extent: 2.3,
  extentMax: 3.15,
  kind: 'flock',
  objects: ['hands'],
  params: {
    count: { default: 5, min: 2, max: 9, about: 'Number of birds released together.' },
    wingspan: { default: 0.64, min: 0.32, max: 0.8, about: 'Size of each bird from tail to wingtip.' },
    spread: { default: 2.1, min: 1.1, max: 2.8, about: 'How far the outer birds veer to each side.' },
    height: { default: 2.85, min: 1.9, max: 3.5, about: 'Climb of the leading bird above the hand.' },
    beats: { default: 3.3, min: 1.5, max: 4.6, about: 'Wing beats per second.' },
    handSize: { default: 1.17, min: 0.8, max: 1.42, about: 'Size of the open palm and cuff.' },
    powder: { default: 0.85, min: 0.4, max: 2.4, about: 'Volume of dust kicked up by the first wing beat.' },
    pair: { default: 0, min: 0, max: 1, about: 'Use 0 for a single palm or 1 for a pair of hands.' },
  },
  variants: {
    greyPowder: {
      about: 'Both hands throw up a cloud of grey powder with fine grains at its edges.',
      colors: ['#aaaeb4', '#676874', '#d0cfce', '#e8e7e6'],
      params: { pair: 1, powder: 2.4 }, blend: 'normal',
      parts: { birds: { off: true }, powder: { size: 1.32, speed: 0.84 } },
    },
    doves: {
      about: 'Two large ivory doves take off slowly from a golden palm.',
      colors: ['#fff8db', '#c59049', '#d1eeff'], speed: 0.8,
      params: { count: 2, wingspan: 0.72, beats: 2, spread: 1.45, powder: 0.45 },
    },
    migration: {
      about: 'A wide fan of small birds scatters from a hidden source.',
      params: { count: 9, spread: 2.8, wingspan: 0.35, beats: 4.4 }, parts: { hands: { off: true } },
    },
  },
  build: fx => release(fx, false),
  reduced: fx => release(fx, true),
});
