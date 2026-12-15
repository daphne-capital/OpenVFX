// A flip handset seen from the side: a base slab with a keypad on its top, and a lid hinged at the left end that
// swings open. One shape draws four things, picked by `mode`, so the effect can name them as separate parts:
// 0 the base with its hinge pin, 1 the lid with its screen, 2 the glow spilling from the screen into the wedge between
// lid and keypad, 3 the keys on the base. y is up; the hinge is at (hx, hy), on the base's top face.
import { defineShape } from '../core/define.ts';

export const earthHandset = defineShape({
  name: 'earth-handset',
  about:
    'A side view of a flip handset. mode 0 base (c0 body, c1 its lit top, c2 hinge pin), 1 lid (c0 shell, c1 lit screen), ' +
    '2 glow spill (c0 outer, c1 inner), 3 keys (c0 dark key, c1 lit key). open is the lid angle in radians.',
  params: {
    /** 0 base, 1 lid, 2 glow spill, 3 keys. */
    mode: 0,
    /** Lid angle from closed (0), in radians. */
    open: 0,
    /** How lit the screen, the keypad and the spill are, 0..1. */
    lit: 0,
    /** Hinge position in quad half-size units. */
    hx: -0.25,
    hy: -0.3,
    /** Length of base and lid. */
    len: 0.7,
    /** Thickness of the base and of the lid. */
    tb: 0.09,
    tl: 0.1,
    /** How far the glow reaches, as a multiple of the handset length. */
    reach: 1.2,
    /** Number of keys on the base. Rounded. */
    keys: 5,
  },
  thin: '',
  glsl: `
float handsetBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 handsetOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float mode = floor(p_mode + 0.5);
  vec2 H = vec2(p_hx, p_hy);
  float lit = clamp(p_lit, 0.0, 1.0);

  if (mode < 0.5) {
    // The base slab. Its top face takes on the screen's light, brightest next to the hinge where the glow lands first.
    vec2 c = vec2(H.x + p_len * 0.5, H.y - p_tb * 0.5);
    float d = handsetBox(uv - c, vec2(p_len * 0.5, p_tb * 0.5), min(p_tb * 0.4, 0.035));
    float along = clamp((uv.x - H.x) / p_len, 0.0, 1.0);
    float strip = 1.0 - smoothstep(0.0, p_tb * 0.45, H.y - uv.y);
    vec3 col = mix(c0, c1, strip * clamp(lit * 1.3 - along * 0.5, 0.0, 1.0) * 0.9);
    col = mix(col, c1, 0.85 * smoothstep(-0.024, -0.008, d));
    vec4 acc = vec4(inked(col, d), fillw(d, 0.1));
    float dk = length(uv - H) - (p_tb + p_tl) * 0.3;
    return handsetOver(vec4(inked(c2, dk), fillw(dk, 0.1)), acc);
  }

  if (mode < 1.5) {
    // The lid, turned about the hinge. Its screen is on the face that looks at the keypad.
    vec2 a = vec2(cos(p_open), sin(p_open));
    vec2 n = vec2(-a.y, a.x);
    vec2 rel = uv - H;
    vec2 loc = vec2(dot(rel, a), dot(rel, n));
    float d = handsetBox(loc - vec2(p_len * 0.5, p_tl * 0.5), vec2(p_len * 0.5, p_tl * 0.5), min(p_tl * 0.4, 0.035));
    float ds = handsetBox(loc - vec2(p_len * 0.52, p_tl * 0.27), vec2(p_len * 0.4, p_tl * 0.2), 0.012);
    vec4 acc = vec4(inked(mix(c0, c1, 0.85 * smoothstep(-0.024, -0.008, d)), d), fillw(d, 0.1));
    vec3 screen = mix(c0 * 0.45, c1, lit);
    return handsetOver(vec4(screen, fillw(ds, 0.1) * fillw(d + 0.004, 0.1)), acc);
  }

  if (mode < 2.5) {
    // The glow: the wedge of air between the screen and the keypad, brightest at the screen and thinning with
    // distance. Flat styles draw it as two hard bands, with no see-through paint.
    float hard = EDGE < 0.2 ? 1.0 : 0.0;
    vec2 rel = uv - H;
    float r = length(rel);
    float ang = atan(rel.y, rel.x);
    float da = min(ang, p_open - ang);
    float reach = p_len * p_reach * mix(1.0, clamp(lit * 1.2, 0.0, 1.0), hard);
    float rr = r / max(reach, 1e-3);
    if (hard > 0.5) {
      // Hollow fan: light hugging the screen and the keypad, closed by an arc at its reach.
      float inside = step(0.0, da) * step(rr, 1.0) * step(0.02, lit);
      float bands = max(step(da * r, 0.07), step(abs(rr - 0.96), 0.05));
      return vec4(rr < 0.55 ? c1 : c0, inside * bands);
    }
    float cover = smoothstep(0.0, 0.07, da * r) * smoothstep(0.0, 0.05, p_open);
    float fall = pow(clamp(1.0 - rr, 0.0, 1.0), 1.6);
    // A pool of light on the keypad itself, close to the surface.
    float pool = step(H.x, uv.x) * (1.0 - smoothstep(0.0, 0.06, uv.y - H.y)) * step(H.y, uv.y) * (1.0 - smoothstep(0.1, 1.0, rr));
    float k = clamp(cover * fall * 0.55 + pool * 0.45 * step(0.0, da), 0.0, 1.0);
    return vec4(mix(c0, c1, clamp(1.0 - rr * 1.2, 0.0, 1.0)), k * lit);
  }

  // The keys: small domes along the top of the base, lighting up one after another from the hinge.
  float n = clamp(floor(p_keys + 0.5), 2.0, 9.0);
  float x0 = H.x + p_len * 0.14;
  float span = p_len * 0.72;
  float i = clamp(floor((uv.x - x0) / span * n), 0.0, n - 1.0);
  float xk = x0 + (i + 0.5) * span / n;
  float kw = span / n * 0.36;
  float d = handsetBox(uv - vec2(xk, H.y + kw * 0.45), vec2(kw, kw * 0.55), kw * 0.3);
  float along = (i + 0.5) / n;
  float on = clamp(lit * 1.5 - along * 0.5, 0.0, 1.0);
  return vec4(inked(mix(c0 * 0.5, c1, on), d), fillw(d, 0.1));
}`,
});
