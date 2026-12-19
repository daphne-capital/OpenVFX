import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { activeHit, hitBalloon } from '../../shapes/ui-damage-stack-bubble.ts';

const life = 1.8;

export default defineEffect({
  id: 'ui.damage-stack-bubble', title: 'Stacked damage bubble', category: 'ui',
  use: 'Place the speech bubble tip above a target during a combo; pass hit values separated by spaces as text, or a single value to repeat.',
  find: {
    en: ['damage numbers stacking in bubble', 'multi hit damage speech balloon', 'stacked combat text', 'combo damage popup'],
    zh: ['气泡内叠加伤害数字', '连击伤害气泡', '多段伤害跳字', '战斗文字堆叠'],
  },
  events: ['hit.heavy'], needs: ['text'], timing: 'once', duration: life,
  center: [0, 1.47], extent: 1.8, extentMax: 3.25, kind: 'hud', objects: [],
  params: {
    count: { default: 3, min: 2, max: 4, about: 'Number of successive hits to show.' },
    interval: { default: 0.31, min: 0.17, max: 0.38, about: 'Seconds between hits.' },
    width: { default: 1.14, min: 0.93, max: 1.46, about: 'Half-width of the speech bubble.' },
    spacing: { default: 0.7, min: 0.6, max: 0.84, about: 'Distance between the centres of neighbouring hits.' },
    digits: { default: 0.53, min: 0.35, max: 0.66, about: 'Height of fresh numbers before fitting them into the row.' },
    tail: { default: 0.46, min: 0.3, max: 0.68, about: 'Length of the pointer under the bubble.' },
    rim: { default: 0.105, min: 0.07, max: 0.16, about: 'Thickness of the coloured lip.' },
  },
  variants: {
    doubleTap: { about: 'Two quick hits in a squat little bubble for a paired strike.', params: { count: 2, interval: 0.19, width: 0.96, spacing: 0.62 }, speed: 1.3 },
    flurry: { about: 'Four closely spaced violet hits from a rapid combo.', params: { count: 4, interval: 0.2, spacing: 0.61, rim: 0.08 }, colors: ['#a584ff', '#512a88', '#ff98dc', '#fff9dc'] },
    finisher: { about: 'A wide crimson callout with a gold lip for heavy closing blows.', params: { width: 1.42, digits: 0.64, spacing: 0.82, rim: 0.15, interval: 0.38 }, colors: ['#ff5043', '#952242', '#ffbf44', '#fffbd5'] },
  },
  build(fx) {
    const { count, interval, width, spacing, digits, tail, rim } = fx.p as Record<'count' | 'interval' | 'width' | 'spacing' | 'digits' | 'tail' | 'rim', number>;
    const calm = fx.reduced;
    const hits = Math.round(count);
    const labels = fx.label.trim().split(/\s+/);
    const lean = fx.rand.sign() * fx.rand.range(0.18, 0.36) * width;
    const { core, primary } = fx.look.rgb;
    const history = core[1] + core[0] * 0.4 > primary[1] + primary[0] * 0.4 ? 'core' : 'primary';
    const strength = Math.sqrt(fx.intensity);
    const scale = (t: number) => strength * ease.outCubic(clamp01(t / 0.16)) * (1 - ease.in(clamp01((t - 1.33) / 0.36)));
    // A row travels with the roof. Its successor appears in the space it just vacated.
    const added = (t: number, i: number) => ease.outCubic(clamp01((t - i * interval) / 0.15));
    const stack = (t: number) => {
      let n = 0;
      for (let j = 1; j < hits; j++) n += added(t, j);
      return n;
    };
    const base = tail + rim + 0.08 + spacing * 0.5;
    const height = (u: number) => (1 + stack(u * life)) * spacing + 2 * (rim + 0.08);
    const middle = (u: number) => (height(u) + tail) * 0.5;
    fx.shape(hitBalloon, {
      name: 'bubble', dur: life, pos: u => [0, middle(u) * scale(u * life)],
      size: [u => (width + 0.09) * scale(u * life), u => (middle(u) + 0.09) * scale(u * life)],
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { halfSpan: width, height, tail, lean, rim },
    });
    const bandWidth = width - rim - 0.055;
    const bandHeight = spacing * 0.52;
    fx.shape(activeHit, {
      name: 'highlight', dur: life, color: 'accent', glow: 0,
      pos: u => [0, base * scale(u * life)],
      size: [u => bandWidth * scale(u * life), u => bandHeight * scale(u * life)],
      p: { ratio: bandWidth / bandHeight },
    });
    for (let i = 0; i < hits; i++) {
      const at = i * interval;
      const dur = life - at;
      const time = (u: number) => at + dur * u;
      const raw = labels[i % labels.length] || String(fx.rand.int(75) + 15);
      const text = raw.replace(/^\+?(?=\d+$)/, '-');
      const units = Array.from(text).reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 1.05 : /[0-9-]/.test(ch) ? 0.49 : 0.84), 0);
      const font = Math.min(digits, spacing * 0.83, (width - rim - 0.1) * 2 / units);
      const row = (t: number) => base + spacing * (stack(t) - i);
      const enter = (t: number) => ease.outCubic(clamp01((t - at - 0.025) / 0.12));
      const age = (t: number) => i === hits - 1 ? 0 : added(t, i + 1);
      fx.text({
        name: i === hits - 1 ? 'finisher' : 'hits', at, dur, text,
        pos: u => [0, row(time(u)) * scale(time(u))],
        size: u => {
          const t = time(u);
          const pop = calm ? 0 : 0.13 * Math.sin(Math.PI * clamp01((t - at) / 0.24));
          return font * scale(t) * enter(t) * (1 + pop - 0.16 * age(t));
        },
        color: i === hits - 1 ? 'accent' : history,
      });
      // Two pairs of short accent marks recoil from the active row on each beat.
      for (const sign of [-1, 1]) {
        for (const dy of [-1, 1]) {
          const length = fx.rand.range(0.21, 0.34) * width * (calm ? 0.45 : 1);
          fx.ribbon({
            name: 'ticks', at: at + 0.045, dur: 0.29, segments: 5,
            path: (s, u) => {
              const k = scale(at + 0.045 + 0.29 * u);
              const reach = length * (s + 0.65 * ease.out(u));
              return [sign * k * (width + 0.045 + reach), k * (base + dy * (0.08 + reach * 0.65))];
            },
            width: u => strength * rim * 1.55 * (1 - u ** 3), taper: s => 1 - 0.65 * s,
            color: ['primary', 'accent'], glow: 0.35,
          });
        }
      }
      fx.sound('hit', { at, volume: 0.35, pitch: 0.96 + 0.1 * i });
    }
  },
});
