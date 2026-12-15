// Shapes for nature.bollywood: a framed skyline that is cut to a new rooftop scene on every beat, the bright slice
// that does the cutting, and the dancer's skirt: a spinning flower of petals. The three skyline shapes share one
// layout so they line up: the frame is `ASPECT` wide and 2 high in half-height units, the slice sweeps across it along
// `ang`, and each point takes the skyline `now` (behind the slice) or `was` (ahead of it).
import { defineShape } from '../core/define.ts';

const COMMON = `
vec2 plan(vec2 uv) { return uv * vec2(ASPECT, 1.0); }
// Signed distance to the frame's rounded outline.
float frameD(vec2 q) {
  vec2 b = vec2(ASPECT - 0.04, 0.96) - 0.16;
  vec2 a = abs(q) - b;
  return length(max(a, 0.0)) + min(max(a.x, a.y), 0.0) - 0.16;
}
// Distance along the slice's direction, and where the slice stands (-reach when it has not begun, +reach when it is over).
float along(vec2 q) { return dot(q, vec2(cos(p_ang), sin(p_ang))); }
float reachOf() { return ASPECT * abs(cos(p_ang)) + abs(sin(p_ang)) + 0.05; }
float sliceAt() { return mix(-reachOf(), reachOf(), p_cut); }
// Which skyline a point shows: the new one behind the slice, the old one ahead of it.
float seedAt(vec2 q) { return along(q) < sliceAt() ? p_now : p_was; }
// Height of the roofs at x for a skyline: flat tops with a dome, a water tank or an aerial on some of them.
float roofTop(float x, float seed) {
  float w = 0.3;
  float g = (x + 6.0) / w;
  float cell = floor(g);
  float lx = (fract(g) - 0.5) * w;
  float h1 = hash21(vec2(cell, seed));
  float h2 = hash21(vec2(cell + 31.0, seed));
  float top = -0.55 + p_rise * (0.12 + 0.62 * h1);
  float dome = step(0.7, h2) * sqrt(max(0.0, 0.0144 - lx * lx));
  float tank = step(0.42, h2) * (1.0 - step(0.7, h2)) * step(abs(lx), 0.06) * 0.12;
  float aerial = step(0.25, h2) * (1.0 - step(0.42, h2)) * step(abs(lx), 0.012) * 0.3;
  return top + dome + tank + aerial;
}
`;

/** The layout every shape of the skyline set shares. */
const cutting = { ang: 1.15, cut: 1, was: 0, now: 0, rise: 1 };

/** The frame: a rounded sky that is paler at the horizon, with a moon, and the cut that swaps one sky for the next. */
export const rooftopSky = defineShape({
  name: 'rooftop-sky',
  about: 'The framed sky of a rooftop scene, c0 at the top to c1 at the horizon, with a c2 moon; it changes with each skyline.',
  params: cutting,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float d = frameD(q);
  float seed = seedAt(q);
  float tone = 0.5 * (q.y * 0.5 + 0.5) + 0.3 * fract(seed * 0.37);
  vec3 col = mix(c1, c0, clamp(tone * 1.2, 0.0, 1.0));
  vec2 moon = vec2((hash21(vec2(seed, 5.0)) - 0.5) * (ASPECT - 0.6), 0.45 + 0.25 * hash21(vec2(seed, 9.0)));
  float dm = length(q - moon) - 0.13;
  col = mix(col, c2, fillw(dm, 0.2));
  col = inked(col, d);
  return vec4(col, fill(d));
}`,
});

/** The rooftops: dark silhouettes with a few lit windows, for the same cut. */
export const rooftopLine = defineShape({
  name: 'rooftop-line',
  about: 'A skyline of flat roofs, domes, tanks and aerials in c0, with windows in c1, standing on the bottom of the frame.',
  params: cutting,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float seed = seedAt(q);
  float top = roofTop(q.x, seed);
  float d = q.y - top;
  float onFrame = fill(frameD(q) + 0.01);
  float body = fillw(d, 0.3) * onFrame;
  // Lit windows on a grid inside the buildings.
  vec2 gc = vec2((q.x + 6.0) / 0.1, (q.y + 1.0) / 0.12);
  vec2 cell = floor(gc);
  vec2 f = fract(gc) - 0.5;
  float lit = step(0.62, hash21(cell + vec2(seed * 3.1, 1.0)));
  float win = lit * step(abs(f.x), 0.28) * step(abs(f.y), 0.3) * step(d, -0.1) * step(-0.97, q.y);
  vec3 dark = mix(c0, INK, 0.72);
  vec3 col = mix(dark, c1, win);
  return vec4(col, max(body, win * onFrame));
}`,
});

/** The slice: a bright line sweeping across the frame while it cuts, with a short afterglow behind it. */
export const rooftopSlice = defineShape({
  name: 'rooftop-slice',
  about: 'The bright edge of the cut sweeping across the frame in c0, hot in c1; nothing before the cut begins or after it ends.',
  params: { ...cutting, width: 0.035, tail: 0.3 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = plan(uv);
  float t = along(q) - sliceAt();
  float live = step(0.001, p_cut) * step(p_cut, 0.999);
  float w = max(p_width, 3.0 * PIXEL);
  float line = fill(abs(t) - w);
  float core = fill(abs(t) - w * 0.4);
  // Behind the slice the new scene glows for a moment (soft styles only: a flat style has no see-through paint).
  float glowBehind = EDGE * 0.45 * smoothstep(-p_tail, 0.0, t) * (1.0 - step(0.0, t));
  float onFrame = fill(frameD(q) + 0.01);
  float a = max(line, glowBehind) * live * onFrame;
  return vec4(mix(c0, c1, core), a);
}`,
});

/** The dancer's skirt seen from above: petals in two colours with a hub, turned by `turn`. */
export const lehengaFlower = defineShape({
  name: 'lehenga-flower',
  about: 'A spinning skirt from above: `petals` scalloped petals alternating c0 and c1 round a c2 hub; `turn` is its angle in radians.',
  params: { radius: 0.8, petals: 8, turn: 0, flare: 0.35, hub: 0.2, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x) - p_turn;
  float k = max(p_petals, 2.0);
  float seg = 6.2831853 / k;
  float cell = floor(a / seg);
  float x = fract(a / seg) - 0.5;
  // Each petal is a scallop: longest in its middle, flare shorter at its sides.
  float edge = p_radius * (1.0 - p_flare * pow(abs(x) * 2.0, 2.0));
  float d = r - edge;
  float alt = mod(cell, 2.0);
  vec3 petal = mix(c0, c1, alt);
  // A paler hem along the rim and a darker fold between petals give it depth.
  float hem = smoothstep(edge - 0.1, edge, r);
  petal = mix(petal, mix(petal, c2, 0.5), hem * 0.6);
  petal *= 1.0 - 0.28 * pow(abs(x) * 2.0, 3.0) * (1.0 - EDGE * 0.3);
  float dh = r - p_hub;
  vec3 col = mix(petal, c2, fillw(dh, 0.3));
  col = inked(col, d);
  float a2 = max(fill(d), EDGE * 0.35 * p_bloom * halo(max(d, 0.0), 0.2) * (1.0 - smoothstep(0.85, 1.0, r)));
  return vec4(mix(c0, col, clamp(fill(d) / max(a2, 0.0001), 0.0, 1.0)), a2);
}`,
});
