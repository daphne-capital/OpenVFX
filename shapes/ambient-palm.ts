// Shapes for ambient.god-games: a chunk of land with a ridged top, the giant open hand that carries it and the shadow of
// that hand's fingers on the plain. Each works in units, not shares of its quad: `pw` is half the land's width in
// units, and every other length below is a share of it. `SIZE` is the quad's half-width and half-height in units, so
// a distance in units over `SIZE.y` is the distance the theme's edge softness expects.
import { defineShape } from '../core/define.ts';

const COMMON = `
#define pw max(p_w, 0.001)
vec2 units(vec2 uv) { return uv * SIZE; }
float tri(float x) { return 1.0 - abs(2.0 * fract(x) - 1.0); }
// The distance from point p to the segment a-b, minus a radius that runs from ra at a to rb at b.
float taperedSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
`;

/** A chunk of land: grass on a ridged top, strata of soil, a ragged underside that narrows to the bottom. */
export const landSlab = defineShape({
  name: 'land-slab',
  about: 'A lifted chunk of land seen from the side: c0 the grass on top, c1 the soil, c2 the strata and ridge lines. Quad half-size [1.15, 0.85] x w.',
  params: { w: 1.2, ridges: 4, amp: 0.4, thick: 0.28 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = units(uv) / pw;
  float k = max(p_ridges, 1.0);
  float gx = (q.x + 1.0) * 0.5 * k;
  float cell = floor(gx);
  float peak = 0.55 + 0.45 * hash21(vec2(cell, floor(PLAY * 97.0)));
  float hill = tri(gx) * peak * (1.0 - smoothstep(0.55, 1.0, abs(q.x)));
  float top = p_thick * 0.5 + p_amp * hill;
  float bottom = -p_thick * (1.0 + 0.5 * tri(q.x * 2.7 + 0.3));
  float side = 1.0 - 0.3 * pow(clamp((top - q.y) / max(top - bottom, 0.01), 0.0, 1.0), 2.0);
  float dSide = abs(q.x) - 1.0 * side;
  float d = max(max(q.y - top, bottom - q.y), dSide) * pw / SIZE.y;
  // Layers, from the grass down: a grass band, soil, then strata lines that follow the ridges.
  float depth = (top - q.y);
  float grass = 1.0 - smoothstep(0.05, 0.07, depth);
  float strata = step(0.86, tri(depth * 3.0 + 0.12 * hill)) * (1.0 - grass);
  vec3 col = mix(mix(c1, INK, 0.25), c0, grass);
  col = mix(col, c2, strata * 0.75);
  // A rim of light along the sunward ridge edges.
  col = mix(col, c0, 0.25 * smoothstep(0.1, 0.5, hill) * grass);
  col = inked(col, d);
  return vec4(col, fillw(d, 0.4));
}`,
});

/** An open hand seen from the front, palm up: a broad palm, four fingers and a thumb fanned out, glowing. */
export const openPalm = defineShape({
  name: 'open-palm',
  about: 'A giant open hand: c0 the hot centre of each finger, c1 its edge, c2 the creases. Quad half-size [1.9, 1.0] x w, the palm 0.45 x w below the middle.',
  params: { w: 1.2, spread: 1, reach: 1, bloom: 1, creases: 1 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = units(uv) / pw;
  vec2 pc = vec2(0.0, -0.45);
  vec2 pr = abs(q - pc) - vec2(1.25 - 0.22, 0.25 - 0.22);
  float dPalm = length(max(pr, 0.0)) + min(max(pr.x, pr.y), 0.0) - 0.22;
  float best = dPalm;
  float nearest = 0.0;
  float along = 0.0;
  float rf = 0.15;
  // Four fingers fanned from the top of the palm, then the thumb out to the side.
  for (int i = 0; i < 4; i++) {
    float f = float(i) - 1.5;
    float ang = f * 0.5 * p_spread;
    float len = p_reach * (1.05 - 0.1 * abs(f) - 0.08 * step(2.5, float(i)));
    vec2 a = vec2(f * 0.55, -0.27);
    vec2 b = a + vec2(sin(ang), cos(ang)) * len;
    float d = taperedSeg(q, a, b, rf, rf * 0.8);
    if (d < best) { best = d; nearest = 1.0; along = clamp(dot(q - a, b - a) / dot(b - a, b - a), 0.0, 1.0); }
  }
  vec2 ta = vec2(-1.1, -0.45);
  vec2 tb = ta + vec2(-sin(1.2 * p_spread), cos(1.2 * p_spread)) * 0.7 * p_reach;
  float dT = taperedSeg(q, ta, tb, rf * 1.05, rf * 0.85);
  if (dT < best) { best = dT; nearest = 1.0; along = clamp(dot(q - ta, tb - ta) / dot(tb - ta, tb - ta), 0.0, 1.0); }
  float d = best * pw / SIZE.y;
  // Hot toward the fingertips and the palm's heart, c1 at the rim.
  float rim = clamp(-best / 0.12, 0.0, 1.0);
  float heat = nearest > 0.5 ? 0.35 + 0.65 * along : 0.55 * (1.0 - clamp(length((q - pc) * vec2(0.8, 1.6)), 0.0, 1.0));
  vec3 col = mix(c1, c0, clamp(rim * heat * 1.4, 0.0, 1.0));
  // Creases across the palm and knuckle lines across the fingers.
  float crease = nearest > 0.5 ? step(0.82, tri(along * 3.0 + 0.5)) * step(0.15, along) : step(0.9, tri(q.x * 2.2 + q.y * 3.0)) ;
  col = mix(col, c2, 0.65 * crease * step(0.02, -best) * clamp(p_creases, 0.0, 1.0));
  col = inked(col, d);
  float body = fillw(d, 0.25);
  float glowA = EDGE * 0.3 * p_bloom * halo(max(d, 0.0), 0.22) * (1.0 - smoothstep(0.8, 1.0, max(abs(uv.x), abs(uv.y))));
  float a = max(body, glowA);
  return vec4(mix(c1, col, clamp(body / max(a, 0.0001), 0.0, 1.0)), a);
}`,
});

/** The hand's shadow on the plain: a soft palm shadow and five finger shadows stretching away from it. */
export const fingerShadows = defineShape({
  name: 'finger-shadows',
  about: 'On the ground, a palm shadow and five tapering finger shadows running right from it, in c0 darkened toward ink by dim. cx is the world x of the quad centre.',
  params: { w: 1.2, len: 1.5, gap: 0.45, dim: 0.65, cx: 0 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = units(uv) + vec2(p_cx, 0.0);
  float soft = smoothstep(0.1, 0.5, EDGE);
  float cover = 0.0;
  float x0 = pw * 0.9;
  // The palm's shadow, an ellipse the width of the hand, a little off to the right of where it stands.
  vec2 e = (q - vec2(pw * 0.35, 0.0)) / vec2(pw * 1.3, pw * 0.55);
  cover = max(cover, fill((length(e) - 1.0) * pw * 0.55 / SIZE.y));
  for (int i = 0; i < 5; i++) {
    float f = float(i) - 2.0;
    vec2 a = vec2(x0, f * p_gap * pw * 0.5);
    vec2 b = vec2(x0 + p_len * pw, f * p_gap * pw * 0.5 * 1.5);
    float r0 = 0.12 * pw;
    float d = taperedSeg(q, a, b, r0, r0 * mix(0.3, 1.2, soft));
    float t = clamp(dot(q - a, b - a) / max(dot(b - a, b - a), 1e-5), 0.0, 1.0);
    cover = max(cover, fill(d / SIZE.y) * mix(1.0, 1.0 - 0.85 * t * t, soft));
  }
  return vec4(mix(c0, INK, p_dim), cover * mix(1.0, 0.8, soft));
}`,
});
