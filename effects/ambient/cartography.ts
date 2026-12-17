import { defineEffect, ease, keys } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { dotRoute } from '../../shapes/ambient-dotroute.ts';
import { solidRing } from '../../shapes/solid.ts';

/** One crossing. 3 s is a whole number of drawings in the stepped themes, so the loop joins exactly. */
const PERIOD = 3;
const RELEASE = 0.5;

/** The effect closes up over the release, solid all the way. */
const closeIn = (e: number): number => 1 - ease.in(Math.min(1, e / 0.85));

export default defineEffect({
  id: 'ambient.cartography',
  title: 'Ferry wake on a chart',
  category: 'ambient',
  kind: 'trace',
  objects: [],
  use: 'A ferry or boat crosses a map and leaves a dotted wake: a navigation screen, a route preview or a world map where a ship sails between two ports. Play it at the middle of the route and stop it when the trip is over.',
  find: {
    en: ['ferry route', 'dotted wake', 'map route', 'ship wake', 'sea chart', 'navigation', 'boat trail', 'dotted line', 'cartography', 'sail'],
    zh: ['渡轮航线', '虚线航迹', '地图路线', '海图', '航海', '船尾迹', '导航'],
  },
  events: ['objective', 'teleport.gate'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.8,
  // The longest route with the widest swell, its ports at both ends and the ferry's ping rings.
  extentMax: 4.6,
  params: {
    route: { default: 2.2, min: 1.2, max: 3.2, about: 'Half the length of the crossing, in units: the ports sit this far either side of the middle.' },
    swell: { default: 0.5, min: 0, max: 0.9, about: 'How far the course bends from a straight line, in units; 0 is a straight crossing.' },
    waves: { default: 1, min: 0.5, max: 2.5, about: 'How many full bends the course makes between the ports.' },
    spacing: { default: 0.45, min: 0.3, max: 0.7, about: 'Distance between the dots of the wake and the course, in units.' },
    wakeLength: { default: 1.8, min: 0.6, max: 3.5, about: 'How long a wake the ferry leaves, in units: the dots shrink away over this distance behind it.' },
    bold: { default: 1, min: 0.5, max: 1.2, about: 'Size of the dots in the wake and on the course: 0.5 fine, 1.2 big.' },
    ferrySize: { default: 1, min: 0.6, max: 1.8, about: 'Size of the ferry and the ports.' },
    pings: { default: 2, min: 0, max: 4, about: 'Rings the ferry sends out in each crossing; 0 for none. Rounded to a whole number.' },
  },
  variants: {
    calmSea: {
      about: 'A straight crossing in still water: no bend, a long thin wake and big slow pings.',
      params: { swell: 0, wakeLength: 2.8, bold: 0.7, spacing: 0.36, pings: 1 },
    },
    rough: {
      about: 'A rough passage: a wild, winding course with a short fat wake.',
      params: { swell: 0.9, waves: 2.2, wakeLength: 1, bold: 1.2, spacing: 0.6 },
    },
    nightWatch: {
      about: 'A night chart in green: fine dots, a long wake and no pings.',
      colors: ['#5dffb0', '#9dffd4', '#1e8f64'], params: { bold: 0.6, spacing: 0.32, wakeLength: 3, pings: 0 },
    },
    shortHop: {
      about: 'A short ferry hop: a small chart with a chunky ferry and a quick wake.',
      params: { route: 1.3, ferrySize: 1.5, wakeLength: 0.9, waves: 0.6, spacing: 0.4 },
    },
    scooterRoute: {
      about: 'A semi-transparent cyan scooter route preview: a fast, sleek ghost glider zipping along a translucent dotted lane with a soft pulse and no ports.',
      colors: ['#26d8ff', '#0077b8', '#15b2e0'],
      opacity: 0.62,
      speed: 1.5,
      glow: 0.75,
      stretch: [1.15, 0.75],
      params: { route: 2.5, swell: 0.28, waves: 0.75, spacing: 0.32, wakeLength: 3, bold: 1.05, ferrySize: 1.4, pings: 1 },
      parts: {
        ports: { off: true },
      },
    },
  },
  build(fx) {
    const L = fx.p.route;
    const A = fx.p.swell;
    const waves = fx.p.waves;
    const W = fx.p.wakeLength;
    const spacing = fx.p.spacing;
    const F = fx.p.ferrySize;
    const flat = fx.look.solid > 0;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const pix = fx.look.theme.pixel > 0;
    // A flat ring thinner than about two art pixels is not drawn, so in pixel themes the rings are broader.
    const ringW = pix ? 0.28 : 0.1 * chunk;
    const nPings = Math.round(fx.p.pings);
    // A square quad with room past the ports, so no dot or ring is cut off.
    const Q = L + 0.6;
    const dots = {
      len: L / Q, amp: A / Q, waves, spacing: spacing / Q, dot: Math.min(0.38 * fx.p.bold * (1 + 0.15 * fx.look.edge), 0.45) * spacing / Q, wake: W / Q,
    };
    // The ferry's x over a crossing: from the first port to the second, then on past it while the wake shrinks away. At
    // the join between periods the ferry is hidden and the wake empty, so the loop closes.
    const headAt = (u: number): number => -L + (2 * L + W) * u;
    const route = (x: number): [number, number] => [x, A * Math.sin((Math.PI * waves * x) / L)];
    // How much of the ferry shows: it grows out of the first port, and shrinks into the second.
    const shown = (u: number): number => Math.min(1, u / 0.06) * Math.max(0, Math.min(1, (L - headAt(u)) / 0.35));

    // ---- the course still to sail, small dots between the ports, and the wake behind the ferry

    fx.shape(dotRoute, {
      name: 'route', size: Q, color: 'accent', color2: 'core', color3: 'secondary', glow: 0.3, close: { size: closeIn },
      p: { ...dots, mode: 1, head: (u) => headAt(u) / Q },
    });
    fx.shape(dotRoute, {
      name: 'wake', size: Q, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.7, close: { size: closeIn },
      p: { ...dots, mode: 0, head: (u) => headAt(u) / Q },
    });

    // ---- the ports at both ends

    for (const side of [-1, 1]) {
      const at = route(side * L);
      if (flat) {
        fx.shape(solidRing, {
          name: 'ports', pos: at, size: 0.7 * F, color: 'secondary', color2: 'accent', glow: 0, close: { size: closeIn },
          p: { radius: 0.7, width: ringW / (0.7 * F) },
        });
      } else {
        fx.shape(ring, {
          name: 'ports', pos: at, size: 0.7 * F, color: 'secondary', color2: 'accent', glow: 0.5, close: { size: closeIn },
          p: { radius: 0.7, width: 0.12, bloom: 0.6 },
        });
      }
    }

    // ---- the ferry, riding the course as a shape so nothing pushes it off it, with rings that ping out from it

    fx.shape(disc, {
      name: 'ferry', pos: (u) => route(Math.min(headAt(u), L)), size: (u) => 0.42 * F * shown(u), color: 'core', color2: 'primary', glow: 0.9,
      close: { size: closeIn }, p: { radius: 0.55, hole: 0 },
    });
    if (nPings > 0) {
      const phase = (u: number): number => (u * nPings) % 1;
      const ping = (u: number): number => ease.outCubic(phase(u));
      if (flat) {
        fx.shape(solidRing, {
          name: 'ping', pos: (u) => route(Math.min(headAt(u), L)), size: (u) => 0.8 * F * shown(u), color: 'accent', color2: 'core', glow: 0,
          close: { size: closeIn }, p: { radius: (u) => 0.2 + 0.7 * ping(u), width: (u) => (1.6 * ringW / (0.8 * F)) * (1 - phase(u)) },
        });
      } else {
        fx.shape(ring, {
          name: 'ping', pos: (u) => route(Math.min(headAt(u), L)), size: (u) => 0.8 * F * shown(u), color: 'accent', color2: 'core', glow: soft ? 0.8 : 0.3,
          alpha: (u) => 1 - phase(u), close: { size: closeIn }, p: { radius: (u) => 0.2 + 0.7 * ping(u), width: keys([0, 0.1], [1, 0.03]), bloom: 0.6 },
        });
      }
    }

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('pop', { when: 'stop', volume: 0.4 });
  },
});
