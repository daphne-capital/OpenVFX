// Lamp halos: a row of bedside lamps seen through feverish eyes. Each lamp is a small bright point; round it a soft
// ring swells and wobbles, with a second, fainter ring beside it like double vision. Everything is measured in units,
// so a quad of any size and shape holds the row. The animation phase comes in as `t`, in whole cycles, so the
// effect decides when a loop closes. No colour is written here: c0, c1, c2 are the layer's three colours.
import { defineShape } from '../core/define.ts';

// Shared by both shapes: where lamp `fi` of `n` stands (a row centred on the origin, a little up and down).
const LAYOUT = `
vec2 lampAt(float fi, float n, float spacing, float lift, float seed) {
  return vec2((fi - (n - 1.0) * 0.5) * spacing, lift * sin(fi * 2.3 + seed));
}
// Straight-alpha "top over under".
vec4 lampOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const lampHalos = defineShape({
  name: 'sick-lamp-halos',
  about:
    'A row of soft rings, each swelling and wobbling round its own lamp. Mode 0 draws the ring (c0) with a faint pool ' +
    'inside it (c2); mode 1 draws only the second, fainter ring (c1) that sits beside it like double vision. ' +
    'Distances are in units, so the quad may be any shape; `t` is the animation in whole cycles.',
  params: {
    /** Lamps in the row, 1 to 5. Rounded. */
    lamps: 3,
    /** Units between neighbouring lamps. */
    spacing: 1.4,
    /** Units a lamp stands above or below the row's line. */
    lift: 0.3,
    /** Radius of the lamp's point, in units: the ring starts there. */
    dot: 0.16,
    /** Radius of the ring beyond the point at rest, in units. */
    halo: 0.6,
    /** Thickness of the ring, in units. */
    width: 0.2,
    /** How far the ring breathes in and out, as a share of its radius. */
    swell: 0.35,
    /** How far its edge wobbles, as a share of its radius. */
    wobble: 0.14,
    /** Wobble lobes round the ring. Rounded. */
    lobes: 4,
    /** How far the second ring stands outside the first, as a share of the radius. */
    ghost: 0.3,
    /** Strength of the soft pool inside the ring and of the soft bloom round it. */
    fill: 0.5,
    /** 0 draws the ring and its pool, 1 only the second ring. */
    mode: 0,
    /** How far the ring is drawn out from the point: 0 is on the point, 1 its full radius. */
    reach: 1,
    /** The animation, in cycles. A whole number of cycles over a loop closes it. */
    t: 0,
  },
  glsl: `${LAYOUT}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = max(SIZE.x, SIZE.y);
  vec2 pu = uv * SIZE;
  float n = clamp(floor(p_lamps + 0.5), 1.0, 5.0);
  float lobes = clamp(floor(p_lobes + 0.5), 2.0, 8.0);
  float tt = p_t * TURN;
  float seed = PLAY * TURN;
  float second = step(0.5, p_mode);
  float wu = max(p_width, 0.0) / S;
  vec4 res = vec4(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, n);
    vec2 q = pu - lampAt(fi, n, p_spacing, p_lift, seed);
    float r = length(q);
    float th = atan(q.y, q.x);
    float ph = fi * 1.7 + seed;
    // The first ring breathes, its edge wobbling round it; the second breathes a little later and turns the other way.
    float ra = p_dot + p_reach * p_halo * (1.0 + p_swell * sin(tt + ph)) * (1.0 + p_wobble * sin(lobes * th + tt + ph * 2.0));
    float rb = p_dot + p_reach * p_halo * (1.0 + p_ghost) * (1.0 + p_swell * sin(tt + ph + 1.9)) * (1.0 + p_wobble * sin((lobes + 1.0) * th - tt + ph * 3.0));
    float rr = mix(ra, rb, second);
    float d = (abs(r - rr) - p_width * 0.5) / S;
    float crisp = fillw(d, wu) * step(0.0005, p_width);
    float blm = EDGE * 0.6 * p_fill * halo(max(d, 0.0), wu * 3.0 + 0.03) * smoothstep(0.0, 0.02, p_width);
    float a = max(crisp, blm);
    // The second ring is a fainter copy where paint may be see-through; flat themes draw it solid.
    a *= mix(1.0, mix(1.0, 0.65, EDGE), second);
    // The ink outline is a share of the quad: scaled so a thin ring keeps its colour.
    // The first ring runs from c2 on its inner edge to c0 on its outer one; the second ring is c1.
    float across = clamp((r - rr) / max(p_width, 1e-3) + 0.5, 0.0, 1.0);
    vec3 col = inked(mix(mix(c2, c0, across), c1, second), d * max(1.0, 0.12 / max(wu, 1e-4)));
    vec4 ring = vec4(col, a);
    // A faint pool inside the first ring, brightest at the point (soft themes only; flat ones draw none).
    float pool = (1.0 - second) * EDGE * p_fill * 0.5 * pow(max(1.0 - r / max(ra, 1e-3), 0.0), 2.0);
    vec4 lamp = lampOver(ring, vec4(c2, pool));
    lamp.a *= on;
    res = lampOver(lamp, res);
  }
  return res;
}`,
});

export const lampPoints = defineShape({
  name: 'sick-lamp-points',
  about:
    'The same row of lamps as small steady points of light: c0 the hot centre, c1 the rim, c2 the soft bloom. ' +
    'Same layout inputs as sick-lamp-halos, so the points sit in the rings.',
  params: {
    lamps: 3,
    spacing: 1.4,
    lift: 0.3,
    /** Radius of the point, in units. */
    dot: 0.16,
    /** Strength of the bloom round the point. */
    bloom: 1,
    /** How much the light shivers, 0 to 1. 0 is steady. */
    flicker: 1,
    /** The animation, in cycles. */
    t: 0,
  },
  thin: 'dot',
  glsl: `${LAYOUT}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = max(SIZE.x, SIZE.y);
  vec2 pu = uv * SIZE;
  float n = clamp(floor(p_lamps + 0.5), 1.0, 5.0);
  float tt = p_t * TURN;
  float seed = PLAY * TURN;
  vec4 res = vec4(0.0);
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, n);
    vec2 q = pu - lampAt(fi, n, p_spacing, p_lift, seed);
    float r = length(q);
    float ph = fi * 1.7 + seed;
    // A point is never smaller than an art pixel while lit, yet shrinks smoothly to zero when closing.
    float rawDot = p_dot * (1.0 + 0.1 * p_flicker * sin(tt * 2.0 + ph));
    float dot0 = max(rawDot, min(p_dot * 2.0, PIXEL * S * 1.2)) * step(0.0005, p_dot);
    float d = (r - dot0) / S;
    float ds = dot0 / S;
    float disc = fillw(d, ds);
    float bl = EDGE * p_bloom * halo(max(d, 0.0), ds * 4.0 + 0.02) * 0.8;
    float a = max(disc, bl);
    vec3 centre = inked(mix(c0, c1, smoothstep(0.0, dot0, r)), d * max(1.0, 0.12 / max(ds, 1e-4)));
    vec3 col = mix(c2, centre, clamp(disc / max(a, 1e-4), 0.0, 1.0));
    vec4 lamp = vec4(col, a * on);
    res = lampOver(lamp, res);
  }
  return res;
}`,
});
