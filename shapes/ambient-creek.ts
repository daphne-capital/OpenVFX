// A mangrove creek seen from the side, drawn as four shapes that share one set of parameters and one bit of GLSL: the
// muddy bed, the water over it, the silver reflections of the roots in the water, and the pale prop roots. Give all
// four layers the same parameters (and the same `level` curve) so they sit together.
//
// Everything is a function of U and the shape's parameters. U repeats every period, so a tide that is a function of
// U closes the loop. Nothing reads T, which keeps counting across periods.
import { defineShape } from '../core/define.ts';

/** What every shape of the creek reads. Lengths are shares of the quad's half-size; y is up. */
const CREEK = {
  /** Height of the water's surface. The bed is lowest at about -0.4 and the banks top out near 0.22. */
  level: -0.05,
  /** Half-width of the channel's floor, where the banks begin to climb. */
  width: 0.55,
  /** Roots standing in the creek, 1 to 8. Rounded to a whole number. */
  roots: 6,
  /** Height of the roots: a multiple of their usual 0.3 to 0.6. */
  rootHeight: 1,
  /** How far the roots arch outward as they rise. */
  lean: 0.8,
  /** Strength of the wet shine on bare mud. */
  sheen: 1,
  /** How far a reflection reaches into the water, as a multiple of its usual length. */
  reflect: 1,
  /** Per-play number 0..1 that moves the roots and ripples about. */
  play: 0,
};

const COMMON = `
float bedY(float x) {
  float ax = abs(x);
  float b = -0.4 + 0.62 * smoothstep(p_width * 0.8, p_width * 1.35, ax);
  return b + 0.022 * sin(x * 11.0 + 1.7 + p_play * 6.0) + 0.012 * sin(x * 29.0 + 0.5);
}
// Where root i stands, how tall it is and which way it leans.
float rootBase(float i) {
  float t = (i + 0.5) / max(p_roots, 1.0);
  return (t * 2.0 - 1.0) * p_width * 1.3 + (hash21(vec2(i, 3.0 + p_play * 17.0)) - 0.5) * 0.09;
}
float rootTall(float i) { return p_rootHeight * (0.38 + 0.32 * hash21(vec2(i, 7.1 + p_play * 5.0))); }
float rootLean(float i, float xi) {
  float side = xi < 0.0 ? -1.0 : 1.0;
  return side * p_lean * (0.5 + 0.8 * hash21(vec2(i, 11.0 + p_play * 3.0)));
}
// Distance from (x, y) to root i, and how far up it (0..1) the nearest point is, in the second component.
vec2 rootAt(float i, float x, float y) {
  float xi = rootBase(i);
  float base = bedY(xi) - 0.03;
  float tall = rootTall(i);
  float k = rootLean(i, xi);
  float h = y - base;
  float hc = clamp(h, 0.0, tall);
  float cx = xi + k * hc * hc;
  float dx = x - cx;
  float dy = y - (base + hc);
  float inside = step(0.0, h) * step(h, tall);
  float side = abs(dx) / sqrt(1.0 + 4.0 * k * k * hc * hc);
  float wd = 0.034 + 0.022 * (1.0 - hc / max(tall, 1e-3));
  return vec2(mix(length(vec2(dx, dy)), side, inside) - wd, hc / max(tall, 1e-3));
}
`;

/** The mud: the bed and the banks, with the wet shine that shows once the water has left it. */
export const creekMud = defineShape({
  name: 'creek-mud',
  about: 'The muddy bed and banks of a creek in side view. c0 mud, c1 the wet shine, c2 the litter on top of the bed. level is the water, so shine shows where it has left.',
  params: CREEK,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float b = bedY(uv.x);
  float d = max(max((uv.y - b) * 0.8, -0.78 - uv.y), abs(uv.x) - 0.93);
  float deep = smoothstep(-0.4, 0.0, uv.y - b);
  vec3 col = c0 * (0.4 + 0.5 * deep);
  col *= 0.93 + 0.07 * sin(uv.y * 55.0 + uv.x * 6.0);
  // Leaf litter and reed stubble on the top of the bank, in c2.
  col = mix(col, c2 * 0.85, 0.85 * smoothstep(-0.13, -0.03, uv.y - b) * step(0.0, uv.y - b + 0.13));
  float bare = clamp((b - p_level) / 0.05, 0.0, 1.0);
  float strip = smoothstep(-0.08, -0.01, uv.y - b);
  float streak = 0.55 + 0.45 * sin(uv.x * 37.0 + uv.y * 90.0);
  col = mix(col, c1, clamp(bare * strip * streak * p_sheen, 0.0, 1.0));
  return vec4(inked(col, d), fill(d));
}`,
});

/** The water over the mud, shading from its surface colour down to a deeper one. */
export const creekWater = defineShape({
  name: 'creek-water',
  about: 'The water of a creek in side view, from the surface (level) down to the bed. c0 near the surface, c2 deep, c1 the glint on the surface.',
  params: CREEK,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float b = bedY(uv.x);
  float d = max(b - uv.y, uv.y - p_level) * 0.8;
  float depth = clamp((p_level - uv.y) / 0.7, 0.0, 1.0);
  vec3 col = mix(c0, c0 * 0.72, clamp(depth * 1.6, 0.0, 1.0));
  col *= 0.93 + 0.07 * sin(uv.x * 21.0 + U * 18.849556 + uv.y * 9.0);
  float top = 1.0 - smoothstep(0.012, 0.03, p_level - uv.y);
  float glint = 0.5 + 0.5 * sin(uv.x * 34.0 - U * 12.566371);
  col = mix(col, c1, top * (0.35 + 0.4 * glint));
  return vec4(inked(col, d), fill(d));
}`,
});

/** The silver reflections of the roots, hanging in the water from the surface. */
export const creekReflections = defineShape({
  name: 'creek-reflections',
  about: 'Thin silver lines in the water, mirroring each root standing above the surface; they shorten and thin as the water gets shallow. c0 the silver.',
  params: CREEK,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float ym = 2.0 * p_level - uv.y;
  float b = bedY(uv.x);
  float inWater = step(b, uv.y) * step(uv.y, p_level);
  float best = 1.0;
  for (int n = 0; n < 8; n++) {
    float i = float(n);
    float on = step(i + 0.5, p_roots);
    float xi = rootBase(i);
    float shallow = clamp((p_level - bedY(xi)) / 0.2, 0.0, 1.0);
    // The line sways with the water and narrows to a thread where the water is shallow.
    float sway = 0.008 * sin(uv.y * 45.0 + U * 12.566371 + i * 1.7);
    vec2 r = rootAt(i, uv.x + sway, ym);
    float reach = step(ym - p_level, p_reflect * (0.22 + 0.5 * shallow));
    float thin = 0.35 + 0.65 * shallow;
    float dash = 0.65 + 0.35 * sin(uv.y * 70.0 + i * 2.3);
    float d = (r.x + 0.02) * (1.0 / (thin * dash)) - 0.004;
    best = min(best, mix(1.0, d, on * reach * step(0.0001, p_level - bedY(xi))));
  }
  return vec4(c0, fillw(best, 0.03) * inWater);
}`,
});

/** The pale prop roots standing in the creek, paler where they are out of the water. */
export const creekRoots = defineShape({
  name: 'creek-roots',
  about: 'Arching prop roots standing on the bed of a creek. c0 the root, c1 its pale tip, c2 the water tint of the part below the surface.',
  params: CREEK,
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  float b = bedY(uv.x);
  float best = 1.0;
  float up = 0.5;
  for (int n = 0; n < 8; n++) {
    float i = float(n);
    float on = step(i + 0.5, p_roots);
    vec2 r = rootAt(i, uv.x, uv.y);
    float better = on * step(r.x, best);
    up = mix(up, r.y, better);
    best = mix(best, r.x, better);
  }
  float above = smoothstep(p_level - 0.015, p_level + 0.015, uv.y);
  vec3 col = mix(c0, c1, 0.25 + 0.6 * up);
  col = mix(mix(col, c2, 0.5), col, above);
  float cover = step(b - 0.012, uv.y);
  return vec4(inked(col, best), fillw(best, 0.04) * cover);
}`,
});
