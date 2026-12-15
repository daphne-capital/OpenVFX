import { TAU, clamp01, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { netCone, patchBall } from '../../shapes/ambient-athletics.ts';

const DURATION = 1.3;

export default defineEffect({
  id: 'ambient.athletics',
  title: 'Dent in the net',
  category: 'ambient',
  use: 'A ball is driven into a net, a goal, a catch net or a rebound sheet: the net stretches into a cone around it, snaps back and flicks the ball up. Play it at the middle of the net, the way a camera behind the goal sees it.',
  find: {
    en: ['dent in the net', 'goal net', 'ball hits net', 'net bulge', 'football goal', 'soccer goal', 'net ripple', 'stretched net', 'catch net', 'rebound net', 'score goal'],
    zh: ['球网凹陷', '球网', '进球', '足球入网', '网兜', '球网回弹', '网兜变形'],
  },
  events: ['score.gain', 'reward.big', 'hit.heavy'],
  timing: 'once',
  duration: DURATION,
  extent: 2,
  // The ball rises about 3 units above the middle of the net at its fastest and highest, and the net is up to 1.6 across.
  center: [0, 0.4],
  extentMax: 3.8,
  elemental: true,
  params: {
    tension: { default: 1, min: 0.3, max: 2, about: 'How taut the net is: a slack net takes a deep, narrow cone and wobbles slowly; a drum-tight one dents shallow and wide and snaps back at once.' },
    ballSpeed: { default: 1, min: 0.6, max: 1.8, about: 'How fast the ball arrives: a slow one takes longer to reach the net and pushes it less deep.' },
    rebound: { default: 1.3, min: 0.3, max: 2.4, about: 'How high the ball is flicked up, in units, and how long it takes to get there.' },
    depth: { default: 1.2, min: 0.5, max: 1.7, about: 'How deep the cone is pressed, as a share of the usual depth.' },
    cells: { default: 7, min: 4, max: 12, about: 'How many diamonds of mesh run across the net: 4 a coarse rope net, 12 a fine mesh.' },
    cordWidth: { default: 1, min: 0.5, max: 2, about: 'How thick the net\'s cords are, as a share of the usual width.' },
    netSize: { default: 1.25, min: 0.8, max: 1.6, about: 'Half the width of the net on screen, in units.' },
    ballSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the ball, as a share of the usual size.' },
    wobble: { default: 1, min: 0, max: 2, about: 'How strongly ripples run out across the net from the hit and after the snap back; 0 holds it still.' },
    dust: { default: 12, min: 0, max: 30, about: 'How many flecks of dust shake loose from the cords when the cone snaps back; 0 for none.' },
    spin: { default: 7, min: 0, max: 14, about: 'How fast the ball turns once it leaves the net, in radians a second; 0 for none.' },
  },
  variants: {
    slack: {
      about: 'A loose old net: a deep, narrow cone that wobbles slowly and a low lazy flick.',
      params: { tension: 0.4, depth: 1.4, rebound: 0.7, cordWidth: 1.5, wobble: 1.8, cells: 5 },
    },
    drum: {
      about: 'A drum-tight net: a shallow wide dent that snaps straight back and sends the ball high.',
      params: { tension: 1.9, depth: 0.7, rebound: 2.1, cells: 10, cordWidth: 0.7, wobble: 0.4, ballSpeed: 1.4 },
    },
    screamer: {
      about: 'A thunderous shot: a fast ball buries itself deep in the mesh, with a heavy shake and a spray of dust.',
      params: { ballSpeed: 1.8, depth: 1.5, dust: 30, rebound: 1.6, wobble: 1.6 }, shake: 2, hitstop: 1.5,
    },
    goldenGoal: {
      about: 'A golden winner: a gold net and a bigger ball slowly floated up out of a wide net.',
      colors: ['#ffd23f', '#ff9f1c', '#c4570a', '#fff4c2'], params: { ballSize: 1.35, netSize: 1.5, rebound: 2, spin: 3, ballSpeed: 0.8 },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const speed = fx.p.ballSpeed;
    const tension = fx.p.tension;
    const size = fx.p.netSize;
    const wobble = fx.p.wobble;
    const rebound = fx.p.rebound;
    // Seconds: the ball touches the net, presses it to its deepest, is let go, then flies up.
    const contact = 0.26 / speed;
    const press = 0.14;
    const letGo = contact + press + 0.03;
    const flight = 0.32 + 0.12 * rebound;
    const ballEnd = letGo + flight;
    const depth = Math.min(2, (fx.p.depth * Math.sqrt(speed)) / Math.sqrt(tension));
    const reach = Math.min(0.8, 0.45 + 0.26 * tension);
    const freq = 2.6 * Math.sqrt(tension);
    // Pale shapes on a light backdrop turn deep and saturated by themselves; the net is drawn in the main colour.
    const netAlpha = fade(0.05, 0.28);

    /** How far the middle of the net is pressed toward the viewer at age t (negative: pushed past rest and back). */
    const dent = (t: number): number => {
      if (t < contact) return 0;
      if (t < contact + press) return depth * ease.outCubic((t - contact) / press);
      if (t < letGo) return depth;
      const s = t - letGo;
      return depth * Math.cos(TAU * freq * s) * Math.exp(-3.4 * s);
    };
    // The ripple that runs out from the cone: it starts at the contact and dies away.
    const waveAmp = (t: number): number => (t < contact ? 0 : wobble * 0.3 * depth * Math.exp(-2.4 * (t - contact)));
    const wavePhase = (t: number): number => Math.max(0, t - contact) * 16;
    // The ball: it grows as it comes at the viewer, rides the cone out, then rises and shrinks away.
    const ballY = (t: number): number => (t < letGo ? 0 : rebound * ease.out(clamp01((t - letGo) / flight)));
    const ballScale = (t: number): number => {
      if (t < contact) return 0.2 + 0.8 * ease.in(t / contact);
      if (t < letGo) return 1 + 0.4 * dent(t);
      const s = clamp01((t - letGo) / flight);
      return (1 + 0.4 * dent(letGo)) * (1 - 0.75 * ease.out(s)) * (s > 0.8 ? 1 - ease.in((s - 0.8) / 0.2) : 1);
    };
    const ballQuad = 0.44 * fx.p.ballSize;

    // The net, drawn behind the ball: strain brightens the cords as they stretch.
    fx.shape(netCone, {
      name: 'net', dur: DURATION, size: size, color: 'primary', color2: 'accent', color3: 'secondary', alpha: netAlpha, glow: 0.7,
      p: {
        dent: (u) => dent(u * DURATION), wave: (u) => waveAmp(u * DURATION), phase: (u) => wavePhase(u * DURATION),
        radius: reach, cells: fx.look.theme.pixel > 0 ? Math.min(fx.p.cells, 4.5) : fx.p.cells, cord: (fx.look.theme.pixel > 0 ? 0.12 : fx.look.solid > 0 ? 0.09 : 0.07) * fx.p.cordWidth, sharp: 1.0, half: 0.9, frame: 0.07,
      },
    });

    // Speed lines rush outward from the ball as it comes at the viewer.
    fx.sprites({
      name: 'rush', sprite: 'spark', count: 14 * n, emit: contact, life: [0.12, 0.2], from: { shape: 'ring', r: 0.4 * fx.p.ballSize },
      speed: [3, 7], size: [0.05, 0.08], aspect: [3.5, 6], sizeOver: fall(0.2), color: ['core', 'accent'], glow: 0.9,
    });

    // The shock of the hit: a ring that runs out across the net.
    fx.shape(ring, {
      name: 'shock', at: contact, dur: 0.34, size: size * 1.05, color: 'accent', color2: 'core', alpha: fall(0.2, ease.out), glow: 0.8,
      p: { radius: ramp(0.12, 0.92, ease.outCubic), width: ramp(0.13, 0.02, ease.out) },
    });

    // The ball.
    fx.shape(patchBall, {
      name: 'ball', dur: ballEnd, size: (u) => ballQuad * ballScale(u * ballEnd), pos: (u) => [0, ballY(u * ballEnd)],
      color: 'core', color2: 'accent', glow: 0.15,
      p: { radius: 0.8, roll: (u) => (u * ballEnd - contact) * (fx.p.spin * 0.25) + 0.4, tilt: 0.5 },
    });

    // A streak behind the ball as it is flicked up.
    fx.ribbon({
      name: 'streak', at: letGo, dur: flight, path: (s) => [0, rebound * s], head: (u) => ease.out(u), tail: (u) => ease.out(Math.max(0, u - 0.3)),
      width: ramp(0.28 * fx.p.ballSize, 0, ease.out), color: ['secondary', 'primary', 'core'], alpha: fall(0.2), glow: 0.8,
    });

    // Dust shaken out of the cords as the cone snaps back.
    if (fx.p.dust >= 1) {
      fx.sprites({
        name: 'dust', sprite: 'mote', count: fx.p.dust * n, at: letGo, life: [0.4, 0.8], from: { shape: 'disc', r: 0.5 * size },
        speed: [0.4, 2.2], drag: 2, gravity: 3, size: [0.05, 0.1], sizeOver: fall(0.1), color: ['core', 'primary', 'accent'], glow: 0.8,
      });
    }

    fx.light({ name: 'ball', at: contact, dur: 0.25, color: 'accent', intensity: keys([0, 0.6], [0.2, 1.2], [1, 0]), radius: 3 });
    fx.feel({ at: contact, shake: 0.14, hitstop: 30 });
    fx.sound('hit', { at: contact });
    fx.sound('whoosh', { at: letGo, volume: 0.6 });
  },
});
