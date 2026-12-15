// A piece of plastered wall and the patch of fresh plaster laid on it. One shape with four modes, so a wall, a patch,
// the glisten on it and the joint round it are four layers a game can restyle apart.
import { defineShape } from '../core/define.ts';

/**
 * `mode` picks what is drawn: 0 the dry wall, 1 the patch of plaster, 2 the sheen that sweeps across the wet patch, 3 the
 * joint round the patch. `dry` runs 0 to 1 as the patch dries, from its edges inward. c0 is the dry plaster, c1 the wet
 * plaster, c2 the shine on it (and, in mode 3, the colour of the finished joint).
 */
export const plasterPatch = defineShape({
  name: 'plaster-patch',
  about: 'A plastered wall with a patch of fresh plaster that dries from its edges inward. mode 0 wall, 1 patch, 2 sheen, 3 joint.',
  params: { mode: 0, dry: 0, pw: 0.5, ph: 0.42, rough: 0.5, grain: 1, tone: 0.5, joint: 0.06, pos: 0, gloss: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float seed = fract(PLAY) * 7.0;
  // The patch: a rounded box whose edge wanders, the way a day's plaster is laid in uneven strokes.
  float wob = (vnoise(uv * 5.0 + seed) - 0.5) + 0.5 * (vnoise(uv * 11.0 - seed) - 0.5);
  vec2 q = abs(uv - vec2(0.0, 0.0)) - vec2(p_pw, p_ph) + vec2(0.07);
  float dP = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.07 + wob * 0.16 * p_rough;
  float grain = (vnoise(uv * 38.0 + seed) - 0.5) * 0.14 * p_grain;
  if (p_mode < 0.5) {
    // The dry wall: a slab with a faint wash of trowel strokes.
    vec2 w = abs(uv) - vec2(0.9) + vec2(0.06);
    float dW = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - 0.06;
    float stroke1 = (vnoise(vec2(uv.x * 2.0 + seed, uv.y * 14.0)) - 0.5) * 0.1 * p_grain;
    vec3 col = mix(c0, c2, 0.3) * (1.0 + grain + stroke1);
    return vec4(inked(col, dW), fillw(dW, 0.12));
  }
  // How dry each point is: the edges first, then inward, unevenly.
  float depth = clamp(-dP / 0.4, 0.0, 1.0) * 0.7;
  float mott = vnoise(uv * 7.0 + seed);
  float dryL = clamp(p_dry * 2.1 - depth - mott * 0.25, 0.0, 1.0);
  float wet = 1.0 - dryL;
  if (EDGE < 0.2) wet = floor(wet * 3.0 + 0.5) / 3.0;
  if (p_mode < 1.5) {
    vec3 dryCol = mix(mix(c0, c2, 0.3), c1, 0.16 * p_tone);
    vec3 col = mix(dryCol, c1, wet * 0.92) * (1.0 + grain * (0.6 + 0.4 * wet));
    return vec4(inked(col, dP), fillw(dP, 0.12));
  }
  if (p_mode < 2.5) {
    // The sheen: a slanted band of light that sweeps over the wet plaster and thins as it dries.
    float s = uv.x * 0.8 + uv.y * 0.6;
    float bw = 0.04 + 0.07 * p_gloss * (1.0 - p_dry);
    float band = fillw(abs(s - mix(-1.1, 1.1, p_pos)) - bw, 0.12);
    float on = step(0.3, wet);
    return vec4(c2, band * on * fillw(dP + 0.03, 0.12));
  }
  // The joint between two days: thick and dark while the plaster is wet, a fine line when it is dry.
  float line = stroke(dP, max(p_joint * 0.5, PIXEL));
  return vec4(mix(c0, c1, 1.0 - p_dry), line);
}`,
});
