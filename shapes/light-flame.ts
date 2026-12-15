// A candle or lamp flame: a teardrop that leans and sways, with a hotter core inside it.
import { defineShape } from '../core/define.ts';

/**
 * One small flame standing on the bottom of its quad: wide near the foot, drawn out to a tip near the top. `c0` is the
 * body at its foot, `c2` the body toward its tip and `c1` the hot core inside. `sway` leans the tip from side to side
 * (seconds-based, so it flickers at the same pace at any size), `lean` holds it to one side, and `core` sets how much
 * of the flame the hot core fills.
 */
export const flame = defineShape({
  name: 'flame',
  about: 'A teardrop flame with a hot core: standing on the bottom of its quad, swaying at its tip.',
  params: { width: 0.5, sway: 0.1, lean: 0, core: 0.55, bloom: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp((uv.y + 0.8) / 1.65, 0.0, 1.0);
  float wob = sin(T * 9.0 + PLAY * 40.0 + t * 3.0) * 0.6 + sin(T * 14.0 + PLAY * 17.0 - t * 5.0) * 0.4;
  float off = (p_sway * wob + p_lean) * t * t;
  float body = p_width * pow(1.0 - t, 1.15) * (0.3 + 0.7 * smoothstep(0.0, 0.3, t));
  float d = abs(uv.x - off) - body;
  d = max(d, -(uv.y + 0.8) * 0.6);
  d = max(d, (uv.y - 0.86) * 0.6);
  float inner = p_core * body * (1.0 - smoothstep(0.0, 0.7, t)) * 0.9;
  float dc = abs(uv.x - off * 0.85) - inner;
  dc = max(dc, -(uv.y + 0.7) * 0.6);
  vec3 outer = mix(c0, c2, smoothstep(0.1, 0.9, t));
  float hot = 1.0 - smoothstep(-0.02, 0.01, dc);
  vec3 rgb = mix(outer, c1, hot);
  float glowA = EDGE * p_bloom * 0.5 * halo(max(d, 0.0), 0.14) * (1.0 - smoothstep(0.7, 1.0, max(abs(uv.x), abs(uv.y))));
  return vec4(inked(rgb, d), max(fill(d), glowA));
}`,
});
