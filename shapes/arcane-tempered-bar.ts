// A heated metal bar whose surface shows tempering colours: bands of three colours that run along its length from
// the hot end, fading to bare steel past the heat front. Also the soft glow the heated bar throws round itself.
//
// The bar lies along x, centred on the quad, in units (the shape reads SIZE, the quad's half-size in units, so
// lengths are real). The hot end is on the left. The colours are the layer's three colours; none is written here.
//
// Every animated term reads U (layer time 0..1) and moves a whole number of colour cycles per layer period, so a
// looping or sustained layer shows no jump at the seam. Nothing reads T or SEED.
import { defineShape } from '../core/define.ts';

// Shared by both shapes: the capsule distance and the colour of the bar at a place along it.
const COMMON = `
// Signed distance, in units, to a bar of half-length H and half-thickness R with rounded ends.
float alcBar(vec2 q, float H, float R) {
  float rr = min(R * 0.55, H * 0.5);
  vec2 dd = abs(q) - vec2(H - rr, R - rr);
  return length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - rr;
}
// Three colours in a cycle, each running into the next. A soft style blends the whole way; a flat one makes bands.
vec3 alcBand(float ph) {
  float k = fract(ph) * 3.0;
  float i = floor(k);
  float sw = mix(0.04, 0.5, clamp(EDGE, 0.0, 1.0));
  float t = smoothstep(0.5 - sw, 0.5 + sw, k - i);
  vec3 a = i < 0.5 ? c0 : (i < 1.5 ? c1 : c2);
  vec3 b = i < 0.5 ? c1 : (i < 1.5 ? c2 : c0);
  return mix(a, b, t);
}
// The bar's colour at s01 along it (0 at the hot end, 1 at the cold end): the bands where heat has reached, bare
// steel (the three colours greyed down) beyond, and the hot end itself brighter.
vec3 alcField(float s01) {
  float cycles = p_bands / 3.0;
  float ph = s01 * cycles - (floor(p_flow + 0.5) * U + p_shift);
  float heat = 1.0 - smoothstep(0.55 * p_reach, max(p_reach, 0.02), s01);
  vec3 avg = (c0 + c1 + c2) / 3.0;
  vec3 steel = mix(vec3(avg.r * 0.3 + avg.g * 0.59 + avg.b * 0.11), avg, 0.35) * 0.8;
  vec3 col = mix(steel, alcBand(ph), heat);
  return col * (1.0 + 0.5 * (1.0 - smoothstep(0.0, 0.2, s01)) * heat);
}
`;

const PARAMS = {
  /** Half the bar's length, in units. */
  half: 2,
  /** Half its thickness, in units. */
  thick: 0.3,
  /** Colour bands along the bar. */
  bands: 5,
  /** Colour cycles (three bands) the pattern advances per period; rounded. Negative runs it back toward the hot end. */
  flow: 1,
  /** Extra phase, in cycles, for an opening that has not yet settled into its flow. */
  shift: 0,
  /** How far along the bar the heat has reached, 0..1.3: past it the metal is bare steel. */
  reach: 0.9,
};

export const alchemyBar = defineShape({
  name: 'alchemy-bar',
  about:
    'A rounded metal bar along x showing tempering colours: c0, c1 and c2 in turn as bands running from the hot end ' +
    '(left) to the heat front, bare steel beyond. half and thick are in units; the quad should be a little bigger.',
  params: PARAMS,
  thin: 'thick',
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float H = p_half;
  float R = max(p_thick, 1e-3);
  float d = alcBar(q, H, R) / SIZE.y;
  float s01 = clamp((q.x + H) / (2.0 * H), 0.0, 1.0);
  vec3 col = alcField(s01);
  // A round bar lit from above: bright on top, dark underneath. A flat style steps it into three tones.
  float n = clamp(q.y / R, -1.0, 1.0);
  float sh = 0.7 + 0.3 * sqrt(1.0 - n * n) + 0.15 * n;
  sh = mix(sh, floor(sh * 3.0) / 3.0 + 0.12, clamp(1.0 - EDGE * 1.2, 0.0, 1.0));
  return vec4(inked(clamp(col * sh, 0.0, 1.0), d), fill(d));
}`,
});

export const alchemyBloom = defineShape({
  name: 'alchemy-bloom',
  about:
    'The light a heated bar throws round itself, in the bar\'s own band colours (c0, c1, c2). Same inputs as the bar, ' +
    'plus spread, the reach of the glow in units, and power, its strength. The quad must hold the bar plus spread.',
  params: { ...PARAMS, spread: 0.9, power: 0.5 },
  glsl: `${COMMON}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float H = p_half;
  float dq = alcBar(q, H, max(p_thick, 1e-3));
  float s01 = clamp((q.x + H) / (2.0 * H), 0.0, 1.0);
  float a = halo(max(dq, 0.0), max(p_spread, 0.02)) * p_power;
  return vec4(alcField(s01), a);
}`,
});
