// Reading-room lamp shapes. A row of green-shaded lamps stands along a table: each throws a pool of light on the
// table, the pools overlap, and where they overlap the light is pale. Every shape below lays out the SAME row, from
// the same numbers (n lamps, spacing, pool radius, lamp height), in one quad, so a lamp, its pool, its beam and the
// page it lights always line up. The quad is wider than tall: SIZE is its half-width and half-height in units, and
// the shapes work in those units. yc is the world height of the quad's middle, so the table's centre line stays at 0.
//
// Every animated term reads U (the layer's time 0..1) and repeats a whole number of times per period.
// solid = 1 draws with no see-through paint, for flat themes: hard-edged pools, a pale overlap, line beams.
import { defineShape } from '../core/define.ts';

const ROW = `
#define LIBR (p_radius * p_life)
// World position of the quad's fragment, in units. y = 0 is the table's centre line.
vec2 libWorld(vec2 uv) {
  return vec2(uv.x * SIZE.x, uv.y * SIZE.y + p_yc);
}
// x of lamp i, the row centred on 0.
float libX(float i) {
  return (i - (p_n - 1.0) * 0.5) * p_spacing;
}
// 1 for a lamp that exists, 0 for one past the count.
float libOn(float i) {
  return step(i + 0.5, p_n);
}
// One unit of distance as a share of the quad, for edge softness.
float libUv(float d) {
  return d / min(SIZE.x, SIZE.y);
}
// The pool's own radii: wide along the table, flattened by perspective.
vec2 libRad() {
  return vec2(LIBR, LIBR * p_flat);
}
// Light of one pool at world point w, 0 outside and 1 in the middle, smooth.
float libPool(vec2 w, float x) {
  float nd = length((w - vec2(x, 0.0)) / libRad());
  float t = clamp((1.0 - nd) / 0.65, 0.0, 1.0);
  return 0.85 * t * t * (3.0 - 2.0 * t);
}`;

/** The pools of light on the table. */
export const lampPools = defineShape({
  name: 'lamp-pools',
  about:
    'A row of soft pools of lamplight on a table, seen from the side: c0 the pool, c1 the pale light where two pools ' +
    'overlap, c2 the deeper rim of each pool. n lamps, spacing apart, radius wide, flat is how squashed they are.',
  params: { n: 3, spacing: 1.6, radius: 1.1, flat: 0.38, yc: 0, strength: 1, solid: 0, overlap: 1, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = libWorld(uv);
  float sum = 0.0;
  float top = 0.0;
  float edge = 9.0;
  float count = 0.0;
  float inner = 0.0;
  for (int k = 0; k < 6; k++) {
    float i = float(k);
    float on = libOn(i);
    float x = libX(i);
    float pl = libPool(w, x) * on;
    sum += pl;
    top = max(top, pl);
    float nd = length((w - vec2(x, 0.0)) / libRad());
    // Signed distance to this pool's edge, in the quad's units.
    float d = libUv((nd - 1.0) * min(LIBR, LIBR * p_flat));
    edge = min(edge, mix(9.0, d, on));
    count += step(nd, 0.98) * on;
    inner = max(inner, step(nd, 0.45) * on);
  }
  if (p_solid > 0.5) {
    vec3 col = mix(c0, mix(c0, c1, 0.4), inner);
    col = mix(col, c1, step(1.5, count) * p_overlap);
    float rimBand = step(0.0, -edge) * step(-edge, 0.07);
    col = mix(col, c2, rimBand * (1.0 - step(1.5, count)));
    return vec4(inked(col, edge), fill(edge));
  }
  float s = sum * p_strength;
  vec3 col = mix(c2, c0, smoothstep(0.0, 0.55, s));
  col = mix(col, c1, smoothstep(0.08, 0.4, sum - top) * p_overlap);
  return vec4(col, clamp(s, 0.0, 1.0));
}`,
});

/** The pale band that forms where two pools meet and drifts toward the far wall. */
export const lampBand = defineShape({
  name: 'lamp-band',
  about:
    'Where two neighbouring pools overlap, soft pale streaks that drift away from the viewer (up the quad) and come ' +
    'round again: c0 the streak, c1 its hot middle. drift is the whole number of streaks that pass each period.',
  params: { n: 3, spacing: 1.6, radius: 1.1, flat: 0.38, yc: 0, strength: 1, solid: 0, drift: 1, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = libWorld(uv);
  float lap = 0.0;
  float edge = 9.0;
  for (int k = 0; k < 5; k++) {
    float i = float(k);
    float on = libOn(i + 1.0);
    float a = libPool(w, libX(i));
    float b = libPool(w, libX(i + 1.0));
    lap = max(lap, sqrt(a * b) / 0.85 * on);
    float nda = length((w - vec2(libX(i), 0.0)) / libRad());
    float ndb = length((w - vec2(libX(i + 1.0), 0.0)) / libRad());
    float d = libUv((max(nda, ndb) - 1.0) * min(LIBR, LIBR * p_flat));
    edge = min(edge, mix(9.0, d, on));
  }
  // A single lamp has no neighbour: its own pool carries a fainter band.
  lap = max(lap, (1.0 - step(1.5, p_n)) * libPool(w, libX(0.0)) / 0.85 * 0.7);
  // Streaks run across the table and travel toward the far wall (up the quad) once per period.
  float ph = w.y / (2.0 * p_radius * p_flat) - floor(p_drift + 0.5) * U;
  float s = 0.5 + 0.5 * cos(6.2831853 * ph);
  if (p_solid > 0.5) {
    float d = max(libUv((0.62 - s) * 0.35), libUv((0.25 - lap) * 0.5));
    d = max(d, edge);
    return vec4(mix(c0, c1, step(0.85, s)), fill(d));
  }
  float a = pow(s, 3.0) * smoothstep(0.1, 0.5, lap) * p_strength * 0.8;
  return vec4(mix(c0, c1, s * s), clamp(a, 0.0, 1.0));
}`,
});

/** The green-shaded lamps themselves. */
export const lampRow = defineShape({
  name: 'lamp-row',
  about:
    'A row of banker-style lamps seen from the side: a thin stem, a domed green shade with a lit rim and a bright bulb ' +
    'under it. c0 the shade, c1 the shade rim light, c2 the bulb. height is where the shades hang above the table.',
  params: { n: 3, spacing: 1.6, radius: 1.1, flat: 0.38, yc: 0, height: 1.4, shade: 1, solid: 0, glowing: 1, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = libWorld(uv);
  float body = 9.0;
  float bulb = 9.0;
  float stem = 9.0;
  float sh = p_shade * p_life;
  float ws = 0.42 * sh;
  float hs = 0.3 * sh;
  for (int k = 0; k < 6; k++) {
    float i = float(k);
    float on = libOn(i);
    vec2 p = w - vec2(libX(i), p_height);
    float e = (length(p / vec2(ws, hs)) - 1.0) * min(ws, hs);
    float dome = max(e, -p.y - 0.02);
    // The thin stem climbs from behind the pool up into the shade.
    vec2 q = abs(w - vec2(libX(i), p_height * 0.5 - 0.05)) - vec2(0.022, p_height * 0.5 - 0.05);
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    float bd = length(p - vec2(0.0, -0.1 * sh)) - 0.1 * sh;
    body = min(body, mix(9.0, dome, on));
    stem = min(stem, mix(9.0, sd, on));
    bulb = min(bulb, mix(9.0, bd, on));
  }
  float rim = clamp(1.0 + body / (0.06 * sh), 0.0, 1.0);
  vec3 shadeCol = mix(c0, c1, rim * 0.8);
  float aBody = fillw(libUv(body), 0.12);
  float aStem = fillw(libUv(stem), 0.04);
  float aBulb = fillw(libUv(bulb), 0.08);
  vec3 col = mix(c0 * 0.6, shadeCol, aBody);
  col = mix(col, c2, aBulb * p_glowing * p_life);
  float a = max(max(aBody, aStem * 0.9), aBulb * p_glowing);
  float d = min(min(libUv(body), libUv(stem)), libUv(bulb));
  return vec4(inked(col, d), a);
}`,
});

/** The cones of light from each shade down to its pool. */
export const lampBeams = defineShape({
  name: 'lamp-beams',
  about:
    'The cone of lamplight between each shade and its pool: a soft translucent trapezoid in c0 in soft themes, two ' +
    'thin lines in flat ones.',
  params: { n: 3, spacing: 1.6, radius: 1.1, flat: 0.38, yc: 0, height: 1.4, shade: 1, solid: 0, strength: 1, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = libWorld(uv);
  float soft = 0.0;
  float line = 9.0;
  float ws = 0.36 * p_shade * p_life;
  float rx = LIBR * 0.55;
  float top = p_height - 0.12 * p_shade;
  for (int k = 0; k < 6; k++) {
    float i = float(k);
    float on = libOn(i);
    float t = clamp((top - w.y) / max(top, 0.1), 0.0, 1.0);
    float half_ = mix(ws, rx, t);
    float dx = abs(w.x - libX(i));
    float inside = step(0.0, top - w.y) * step(w.y, top) * step(-0.0, w.y + LIBR * p_flat * 0.2);
    float f = (1.0 - smoothstep(0.55, 1.0, dx / half_)) * (1.0 - 0.55 * t);
    soft = max(soft, f * inside * on);
    float edgeD = abs(dx - half_) * inside;
    line = min(line, mix(9.0, libUv(edgeD), on * inside));
  }
  if (p_solid > 0.5) {
    return vec4(c0, stroke(line, 0.012) * 0.9);
  }
  return vec4(mix(c0, c1, 0.4), soft * 0.34 * p_strength * p_life);
}`,
});

/** An open book under each lamp. */
export const lampPages = defineShape({
  name: 'lamp-pages',
  about: 'A lit open page under each lamp, lying in the middle of its pool: c0 the page, c1 the line of the spine.',
  params: { n: 3, spacing: 1.6, radius: 1.1, flat: 0.38, yc: 0, size: 1, solid: 0, life: 1 },
  thin: '',
  glsl: `${ROW}
vec4 shape(vec2 uv) {
  vec2 w = libWorld(uv);
  float d = 9.0;
  float spine = 9.0;
  float hw = 0.2 * p_size * LIBR;
  float hh = 0.2 * p_size * LIBR * p_flat;
  for (int k = 0; k < 6; k++) {
    float i = float(k);
    float on = libOn(i);
    vec2 p = w - vec2(libX(i), -0.02);
    // Two leaves meeting at a spine, each a little raised at the spine side.
    vec2 q = abs(p) - vec2(hw, hh);
    float bd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    d = min(d, mix(9.0, bd, on));
    spine = min(spine, mix(9.0, abs(p.x), on * step(bd, 0.0)));
  }
  float a = fillw(libUv(d), 0.05);
  float line = stroke(libUv(spine) , 0.004);
  return vec4(inked(mix(c0, c1, line * 0.7), libUv(d)), a);
}`,
});
