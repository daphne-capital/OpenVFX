// A tear in the air for spawn.rift-emerge, drawn as two shapes over one outline: `tearVoid` is the dark inside of
// the opening, `tearLips` its torn, glowing edge. Give both the same outline parameters so the edge sits on the void.
//
// The outline is a vertical crack that wanders a little from side to side. `split` runs it out from its middle to
// both tips, `open` parts its two lips into a narrow, pointed eye, and each lip is torn with its own teeth. With
// `open` at 0 the lips draw a single ragged hairline. Everything is worked out in the quad's height units, so the
// shape keeps its proportions in a tall, narrow quad (ASPECT below 1).
import { defineShape } from '../core/define.ts';

const OUTLINE = {
  /** Half-length of the crack at full `split`, as a share of the quad's half-height. Leave room for the glow. */
  len: 0.84,
  /** How far the crack has run out from its middle toward its tips, 0..1. */
  split: 1,
  /** Half-width of the eye at its widest when fully open, in the quad's height units. */
  eye: 0.26,
  /** How far the lips have parted, 0 (a hairline) to 1 (the full eye). */
  open: 1,
  /** How ragged the crack and its lips are: 0 smooth, 2 deeply torn. */
  jag: 1,
  /** Per-play number 0..1 that picks this tear's own teeth. */
  seed: 0,
};

const OUTLINE_GLSL = `
// A continuous zigzag: straight runs between random heights, so the tear has sharp corners and no jumps.
float tearZig(float y, float freq, float sd) {
  float s = y * freq + 7.0;
  float i = floor(s);
  float a = hash21(vec2(i, sd)) - 0.5;
  float b = hash21(vec2(i + 1.0, sd)) - 0.5;
  return mix(a, b, fract(s));
}
struct TearHit { float d; float yn; float side; float x; };
TearHit tearHit(vec2 uv) {
  vec2 q = vec2(uv.x * ASPECT, uv.y);
  float full = max(p_len, 0.001);
  float span = max(full * clamp(p_split, 0.0, 1.0), 0.001);
  float yn = clamp(abs(q.y) / span, 0.0, 1.0);
  float sd = floor(fract(p_seed) * 97.0) + 1.0;
  // The crack wanders from side to side, sharpening toward its tips.
  float spine = (tearZig(q.y, 2.5, sd) * 0.16 + tearZig(q.y, 8.5, sd + 41.0) * 0.04) * p_jag * (1.0 - 0.5 * yn);
  float x = q.x - spine;
  // Pointed vertical eye profile: widest at centre, sharp tips at both ends.
  float bulge = pow(max(0.0, 1.0 - yn * yn), 1.3);
  float eye = p_eye * clamp(p_open, 0.0, 1.3) * bulge;
  // Independent ragged teeth on each lip, smoothly blended across the centre line so the SDF has no jump.
  float toothL = tearZig(q.y, 7.5, sd + 3.0) + 0.55 * tearZig(q.y, 18.0, sd + 5.0);
  float toothR = tearZig(q.y, 7.5, sd + 11.0) + 0.55 * tearZig(q.y, 18.0, sd + 13.0);
  float tooth = mix(toothL, toothR, smoothstep(-0.02, 0.02, x));
  float w = max(0.0, eye * (1.0 + 0.58 * p_jag * tooth));
  float dx = abs(x) - w;
  float dy = abs(q.y) - span;
  TearHit h;
  h.d = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);
  h.yn = yn;
  h.side = w;
  h.x = x;
  return h;
}`;

export const tearVoid = defineShape({
  name: 'tear-void',
  about:
    'The dark inside of a tear in the air: c0 inner aura along the torn lips sinking to deep c1 abyss in the middle, ' +
    'with rising c2 energy veins inside the opening. Put tearLips on top with the same outline.',
  params: {
    ...OUTLINE,
    /** How strongly the c2 veins show inside, 0 none to 1 clear. */
    veins: 1,
    /** 1 for hard-edged themes (fx.look.solid > 0): sharper inner contrast and bands. */
    crisp: 0,
  },
  glsl: `${OUTLINE_GLSL}
vec4 shape(vec2 uv) {
  if (p_split < 0.02 || p_open < 0.03) return vec4(0.0);
  TearHit h = tearHit(uv);
  float a = fill(h.d);
  if (a < 0.002) return vec4(0.0);
  float S = clamp(p_crisp, 0.0, 1.0);
  // 0 at the torn lips, 1 in the deep centre of the eye.
  float depth = smoothstep(0.0, 1.0, -h.d / max(h.side * 0.78, 0.015));
  // Deep void in the middle, tinted with c0 along the inner wall so secondary recolours strongly.
  vec3 abyss = mix(c1 * 0.42, c0 * 0.2, 0.35);
  vec3 innerWall = mix(c0 * 0.92, c1 * 0.65, 0.22);
  vec3 col = mix(innerWall, abyss, smoothstep(0.08, 0.88, depth));
  // Energy veins of c2 twisting upward through the abyss.
  float sd = fract(p_seed) * 19.0;
  float n1 = vnoise(vec2(h.x * 14.0 + sd, uv.y * 3.0 - T * 1.9));
  float n2 = vnoise(vec2(h.x * 24.0 - sd * 0.7, uv.y * 5.8 - T * 2.8));
  float wave = n1 * 0.65 + n2 * 0.35;
  float vein = smoothstep(mix(0.52, 0.54, S), mix(0.7, 0.62, S), wave) * smoothstep(0.08, 0.48, depth) * p_veins;
  col = mix(col, c2, clamp(vein * 0.9, 0.0, 1.0));
  return vec4(col, a);
}`,
});

export const tearLips = defineShape({
  name: 'tear-lips',
  about:
    'The torn edge of a tear in the air: a c0 band along both lips with c2 crackling knots, a hot c1 filament on ' +
    'the very edge and, on soft themes, a flickering outer glow. With open 0 it draws one ragged glowing hairline.',
  params: {
    ...OUTLINE,
    /** Width of the glowing band along the lips, in the quad's height units. */
    rim: 0.045,
    /** Strength of the soft glow round the edge (soft themes only). */
    halo: 1,
    /** How much the edge flickers, 0 steady to 1 crackling. */
    flicker: 1,
  },
  glsl: `${OUTLINE_GLSL}
vec4 shape(vec2 uv) {
  if (p_split < 0.015 || p_rim < 0.0005) return vec4(0.0);
  TearHit h = tearHit(uv);
  // The band thins toward the tips, and stays at least one art pixel thick in pixel themes.
  float tip = 1.0 - 0.45 * smoothstep(0.55, 1.0, h.yn);
  float rw = max(p_rim * tip, 1.0 * PIXEL);
  float band = abs(h.d) - rw * 0.5;
  float a = fillw(band, 0.14);
  // Uneven crackle knots running along the ragged lips.
  float k1 = 0.5 + 0.5 * sin(uv.y * 21.0 + fract(p_seed) * 40.0 + T * 26.0);
  float k2 = 0.5 + 0.5 * sin(uv.y * 37.0 - T * 39.0);
  float knot = k1 * (0.45 + 0.55 * k2);
  float flick = 1.0 - p_flicker * 0.42 * (1.0 - knot);
  float hot = stroke(h.d, max(rw * 0.22, 0.4 * PIXEL)) * (0.48 + 0.52 * flick);
  // Outer halo on soft themes only, tapered cleanly before the quad edges so it never clips.
  float room = (1.0 - smoothstep(0.8, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.98, abs(uv.y)));
  float glowA = EDGE * p_halo * 0.62 * flick * halo(max(band, 0.0), 0.065 + rw * 2.6) * room;
  float cover = max(a, glowA);
  if (cover < 0.002) return vec4(0.0);
  // Crisp c0 (bad) rim with sharp c2 (accent) crackle hot-spots and hot c1 (core) inner spine.
  float sparkKnot = smoothstep(0.62, 0.85, knot);
  vec3 edgeCol = mix(c0, c2, sparkKnot * 0.75);
  edgeCol = mix(edgeCol, c1, clamp(hot * (0.65 + 0.35 * sparkKnot), 0.0, 1.0));
  // Scale band distance before inked() so toon's outline stays a crisp thin border instead of filling thin lips black.
  float inkD = band * max(1.0, 0.095 / max(rw * 0.5, 0.001));
  vec3 col = mix(c0, inked(edgeCol, inkD), clamp(a / max(cover, 0.0001), 0.0, 1.0));
  return vec4(col, cover);
}`,
});
