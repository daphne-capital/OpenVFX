import { defineEffect } from '../../core/index.ts';
import { brickBond, castElbow, blownElbow } from '../../shapes/glass-pipe-on-brick.ts';

export default defineEffect({
  id: 'shadow.glass-pipe-on-brick',
  title: 'Glass pipe shadow on brick',
  category: 'shadow',
  use: 'Place at the centre of a brick wall where a passing light casts a hollow glass elbow’s shadow.',
  find: {
    en: ['glass pipe shadow on brick', 'bent glass tube casting a shadow', 'refracted light on a brick wall', 'hollow pipe caustic', 'moving plumbing shadow'],
    zh: ['砖墙上的玻璃管影子', '玻璃弯管投影', '透过玻璃管的光', '砖墙折射光斑'],
  },
  events: ['objective'],
  timing: 'loop',
  duration: 4,
  release: 0.45,
  extent: 2.2,
  kind: 'shadow',
  objects: ['bricks', 'pipe'],
  params: {
    courses: { default: 7, min: 5, max: 11, about: 'Number of horizontal courses of staggered bricks.' },
    joint: { default: 0.009, min: 0.004, max: 0.019, about: 'Width of the recessed joint around each brick face.' },
    bore: { default: 0.112, min: 0.078, max: 0.145, about: 'Radius of the glass tube and its projected shadow.' },
    offset: { default: 0.26, min: 0.17, max: 0.33, about: 'Horizontal separation between the shadow and the elbow.' },
    drop: { default: 0.22, min: 0.14, max: 0.31, about: 'Vertical fall of the shadow down the wall.' },
    sweep: { default: 0.092, min: 0.025, max: 0.15, about: 'Distance the moving lamp swings the projection either way.' },
    focus: { default: 0.16, min: 0.07, max: 0.31, about: 'Breadth of the concentrated light inside the shadow.' },
    silver: { default: 0.16, min: 0.08, max: 0.29, about: 'Width of the sliding reflection along the glass.' },
  },
  variants: {
    kiln: { about: 'A wide glass duct throws a deep shadow across warm kiln brick.', colors: ['#f19058', '#9a3d30', '#9fe3f5', '#fff1bb'], params: { courses: 5, bore: 0.14, drop: 0.31, focus: 0.1 } },
    frost: { about: 'A narrow icy tube focuses a broad blue streak on fine masonry.', colors: ['#81aed3', '#273355', '#84f9fa', '#ebfcff'], params: { courses: 11, bore: 0.085, focus: 0.28, silver: 0.24 } },
    lantern: { about: 'A swinging lantern sends the shadow quickly across dark green brick.', speed: 1.5, colors: ['#497f78', '#25333e', '#ffcb70', '#ffffc6'], params: { sweep: 0.15, offset: 0.29, drop: 0.17, joint: 0.016 } },
  },
  build(fx) {
    const { courses, joint, bore, offset, drop, sweep, focus, silver } = fx.p;
    const size = 2.2 * Math.sqrt(fx.intensity);
    const close = { size: (u: number) => Math.max(0, 1 - u * u * 1.5) ** 2 };
    const phase = fx.rand.range(0, 2 * Math.PI);
    const angle = (u: number) => u * 2 * Math.PI + phase;
    const swing = (u: number) => Math.sin(angle(u));
    const bond = { courses: Math.round(courses), joint };
    fx.shape(brickBond, {
      name: 'bricks', size, close, color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { ...bond, beam: u => -0.52 * swing(u) },
    });
    fx.shape(castElbow, {
      name: 'shadow', size, close, color: 'dark', color2: 'secondary', color3: 'primary', glow: 0,
      p: { ...bond, bore, focus, drift: angle, dx: u => offset + sweep * swing(u),
        dy: u => drop + 0.48 * sweep * Math.cos(angle(u)) },
    });
    fx.shape(blownElbow, {
      name: 'pipe', size, close, color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
      p: { bore, silver, glint: u => 1.1 * swing(u) - 0.14 },
    });
    fx.sound('hum' as Parameters<typeof fx.sound>[0], { loop: true, volume: 0.12 });
  },
});
