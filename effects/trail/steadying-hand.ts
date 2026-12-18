import { defineEffect } from '../../core/index.ts';
import { steadyingHand } from '../../shapes/steadying-hand.ts';

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function presence(u: number) {
  return (0.74 + 0.26 * smooth(u / 0.095)) * (1 - smooth((u - 0.77) / 0.21));
}

export default defineEffect({
  id: 'trail.steadying-hand',
  title: 'Nervous hand steadying',
  category: 'trail',
  use: 'Place over the palm as a character regains composure: the wrist trembles, then the blurred fingers merge into one steady hand.',
  find: {
    en: ['nervous hand blur steadying', 'shaking hand coming into focus', 'hand tremor subsides', 'unsteady fingers', 'steady your nerves', 'trembling palm afterimages'],
    zh: ['紧张的手从模糊到稳定', '手抖逐渐平息', '颤抖的手掌', '手指残影', '稳住双手'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.8,
  extent: 1.58,
  extentMax: 1.95,
  kind: 'echo',
  objects: ['hand'],
  params: {
    radius: { default: 1.56, min: 1.16, max: 1.92, about: 'Size of the palm and its blurred exposures together.' },
    tremor: { default: 0.071, min: 0.025, max: 0.098, about: 'Sideways excursion of the trembling wrist.' },
    beats: { default: 9, min: 5, max: 13, about: 'Number of tremor cycles per full play before damping.' },
    settle: { default: 0.6, min: 0.37, max: 0.74, about: 'Fraction of the play until the fingers hold still.' },
    exposure: { default: 0.113, min: 0.053, max: 0.144, about: 'Separation of the outermost motion echoes from the palm.' },
    fan: { default: 1, min: 0.54, max: 1.31, about: 'How far apart the fingertips spread.' },
    breadth: { default: 1, min: 0.84, max: 1.09, about: 'Width of the hand relative to its length.' },
  },
  variants: {
    stageFright: { about: 'A prolonged, pronounced shake with violet shadows for a moment of panic.', params: { tremor: 0.097, exposure: 0.139, beats: 12, settle: 0.73, fan: 1.28 }, colors: ['#ffa366', '#703682', '#ff5478'] },
    composure: { about: 'A small shiver quickly settles into a narrow, quiet hand without motion marks.', params: { tremor: 0.033, exposure: 0.06, settle: 0.39, fan: 0.61 }, parts: { shivers: { off: true } }, scale: 0.81 },
    coldFingers: { about: 'A blue, close-fingered shudder with a slow recovery from the cold.', colors: ['#8ceaff', '#28569c', '#bebaff'], speed: 0.78, params: { fan: 0.56, breadth: 0.88, beats: 13, settle: 0.69 } },
  },
  build(fx) {
    const { radius, tremor, beats, settle, exposure, fan, breadth } = fx.p as Record<'radius' | 'tremor' | 'beats' | 'settle' | 'exposure' | 'fan' | 'breadth', number>;
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * presence(u);
    const damping = (u: number) => 1 - smooth((u / settle - 0.14) / 0.86);
    const phase = (u: number) => 2 * Math.PI * beats * u + 0.65 * Math.sin(19 * u) + 0.31 * Math.sin(49 * u);
    const shift = (u: number) => tremor * damping(u) * (0.79 * Math.sin(phase(u)) + 0.21 * Math.sin(phase(u) * 1.71));
    const turn = (u: number) => 0.068 + tremor * damping(u) * Math.sin(phase(u) - 0.87);
    const pose = { shift, turn, fan, breadth };
    // Opposite shutter edges converge on the same pose as the wrist comes to rest.
    for (const side of [-1, 1]) {
      for (const depth of (fx.look.solid > 0 ? [0.84] : [1, 0.52])) {
        fx.shape(steadyingHand, {
          name: 'blur', size: u => u < settle ? size(u) : 0, color: side < 0 ? 'secondary' : 'accent', color2: side < 0 ? 'accent' : 'primary',
          p: { ...pose, pass: 1, drift: u => side * depth * exposure * damping(u),
            strength: u => damping(u) * (fx.look.solid > 0 ? 1 : 0.66 - 0.34 * depth) },
        });
      }
    }
    fx.shape(steadyingHand, { name: 'shivers', size: u => u < settle ? size(u) : 0, color: 'accent', color2: 'primary',
      p: { ...pose, pass: 2, strength: u => Math.sqrt(damping(u)) } });
    fx.shape(steadyingHand, { name: 'hand', size, color: 'primary', color2: 'secondary', color3: 'accent', p: pose });
    fx.sound('whoosh', { volume: 0.18, pitch: 0.85 });
  },
  reduced(fx) {
    const { radius, settle, exposure, fan, breadth } = fx.p as Record<'radius' | 'settle' | 'exposure' | 'fan' | 'breadth', number>;
    const size = (u: number) => radius * Math.sqrt(fx.intensity) * presence(u);
    const calm = (u: number) => 1 - smooth(u / settle);
    const pose = { turn: 0.068, fan, breadth };
    for (const side of [-1, 1]) {
      fx.shape(steadyingHand, { name: 'blur', size: u => u < settle ? size(u) : 0, color: 'secondary', color2: 'accent',
        p: { ...pose, pass: 1, drift: u => side * exposure * 0.6 * calm(u), strength: u => 0.55 * calm(u) } });
    }
    fx.shape(steadyingHand, { name: 'shivers', size: u => u < settle ? size(u) : 0, color: 'accent', color2: 'primary',
      p: { ...pose, pass: 2, strength: u => 0.72 * calm(u) } });
    fx.shape(steadyingHand, { name: 'hand', size, color: 'primary', color2: 'secondary', color3: 'accent', p: pose });
    fx.sound('whoosh', { volume: 0.18, pitch: 0.85 });
  },
});
