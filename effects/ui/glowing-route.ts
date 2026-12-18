import { defineEffect, ease, keys } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { routeMarker } from '../../shapes/route-marker.ts';

export default defineEffect({
  id: 'ui.glowing-route',
  title: 'Glowing route lines between pins',
  category: 'ui',
  use: 'Place midway between the first and last stops to trace a highlighted itinerary across a map.',
  find: {
    en: ['glowing route lines between pins', 'map pin connection', 'waypoint trail', 'light up travel path', 'navigation route'],
    zh: ['地图图钉发光连线', '导航路线', '点亮旅行路径', '连接地标'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 2.6,
  extent: 3.35,
  extentMax: 4.35,
  center: [0, 0.43],
  kind: 'glow',
  objects: ['markers'],
  params: {
    stops: { default: 3, min: 2, max: 4, about: 'Number of marked stops on the route.' },
    span: { default: 5.3, min: 4.2, max: 6.9, about: 'Distance between the two end stops.' },
    bend: { default: 0.82, min: 0, max: 1.18, about: 'Vertical detour through the intermediate stops, with 0 for a straight link.' },
    markerSize: { default: 0.64, min: 0.43, max: 0.85, about: 'Size of the markers above each stop.' },
    width: { default: 0.15, min: 0.09, max: 0.24, about: 'Thickness of the luminous track.' },
    travel: { default: 0.42, min: 0.23, max: 0.63, about: 'Fraction of the play spent drawing the route.' },
    vessel: { default: 0, min: 0, max: 1, about: 'Use 0 for map pins or 1 for glass jars at the stops.' },
  },
  variants: {
    jars: {
      about: 'A bright filament carries a charge between two glass jars of violet liquid.',
      colors: ['#be74ff', '#5225a6', '#3aefd8', '#eeffff'],
      params: { stops: 2, vessel: 1, bend: 0, markerSize: 0.83, width: 0.19, span: 4.5 },
    },
    express: {
      about: 'A quick, direct gold connection between two large destination pins.',
      colors: ['#ffb93f', '#ca5022', '#ffed8b'], speed: 1.4,
      params: { stops: 2, travel: 0.25, bend: 0.28, markerSize: 0.78, width: 0.21 },
    },
    switchback: {
      about: 'Four compact markers trace a winding mountain route in cool mint light.',
      colors: ['#15ecbe', '#155596', '#c7ff76'],
      params: { stops: 4, bend: 1.12, markerSize: 0.51, width: 0.12, travel: 0.59 },
    },
  },
  build(fx) { drawRoute(fx, false); },
  reduced(fx) { drawRoute(fx, true); },
});

function drawRoute(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
    const { span, bend, travel, width, markerSize, vessel } = fx.p as Record<'span' | 'bend' | 'travel' | 'width' | 'markerSize' | 'vessel', number>;
    const legs = Math.round(fx.p.stops!) - 1;
    const jar = Math.round(vessel);
    const phase = fx.rand.range(0, Math.PI * 2);
    const k = Math.sqrt(fx.intensity);
    const track = width * k;
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const path = (s: number): [number, number] => {
      const section = Math.min(legs - 1, Math.floor(s * legs));
      const t = s * legs - section;
      const h = (i: number) => i === 0 ? -0.68 : i === legs ? (legs === 2 ? -0.25 : 0.5) : i % 2 ? 0.75 : -0.72;
      const y = h(section) + (h(section + 1) - h(section)) * t * t * (3 - 2 * t);
      const meander = (section % 2 ? 1 : -1) * (0.15 + 0.08 * Math.cos(phase));
      return [(s - 0.5) * span, bend * (y + meander * Math.sin(t * Math.PI * 2))];
    };
    const head = (u: number) => calm ? 1 : clamp((u - 0.065) / travel);
    const tail = (u: number) => calm ? 0 : ease.outCubic(clamp((u - 0.76) / 0.19));
    const open = keys([0, 0], [0.08, 1], [0.78, 1], [0.96, 0]);
    const soft = fx.look.edge > 0.2;
    fx.ribbon({
      name: 'aura', path, head, tail, segments: 64, color: ['secondary', 'primary', 'secondary'],
      width: u => track * (soft ? 3.6 : 1.8) * open(u), alpha: soft ? 0.5 : 1, glow: 0.65,
    });
    fx.ribbon({
      name: 'route', path, head, tail, segments: 64, color: ['primary', 'accent', 'primary'],
      width: u => track * 1.14 * open(u), glow: 0.3,
    });
    fx.ribbon({
      name: 'route', path, head, tail, segments: 64, color: 'core',
      width: u => track * 0.42 * open(u), glow: 0.6,
    });
    for (let pass = 0; !calm && pass < 2; pass++) {
      const progress = (u: number) => pass ? (u - 0.14 - 0.52 * travel) / (0.51 - 0.45 * travel) : (u - 0.065) / travel;
      fx.ribbon({
        name: 'pulse', path, segments: 20, color: ['core', 'accent', 'core'],
        head: u => clamp(progress(u)), tail: u => clamp(progress(u) - 0.19),
        taper: s => Math.sin(Math.PI * s), width: u => track * 2.1 * open(u), glow: 0.85,
      });
    }
    for (let i = 0; i <= legs; i++) {
      const s = i / legs;
      const [x, y] = path(s);
      const arrival = 0.065 + s * travel;
      const start = 0.07 * s;
      const end = 0.77 + 0.13 * s;
      const size = keys([0, 0], [start + 0.055, 1.08], [start + 0.1, 1], [end, 1], [end + 0.09, 0], [1, 0]);
      const charge = (u: number) => clamp((u - arrival) / 0.09);
      fx.shape(ring, {
        name: 'beacons', pos: u => [x, y - jar * 0.51 * markerSize * size(u)],
        size: u => markerSize * (0.68 + 0.29 * charge(u)) * size(u),
        color: 'accent', color2: 'primary', glow: 0.44, p: { radius: 0.55, width: 0.13 },
      });
      fx.shape(routeMarker, {
        name: 'markers', pos: u => [x, y + (0.76 - jar * 0.57) * markerSize * size(u)],
        size: u => markerSize * size(u), color: i === legs ? 'accent' : 'primary',
        color2: 'secondary', color3: 'core', p: { vessel: jar, charge },
      });
    }
    fx.sound('click' as Parameters<typeof fx.sound>[0]);
}
