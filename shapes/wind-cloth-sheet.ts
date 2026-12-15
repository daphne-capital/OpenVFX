import { defineShape } from '../core/define.ts';

/**
 * A sheet pegged along its top edge, seen from the front. Its hem hangs in a sagging curve; a gust (`belly`) lifts the
 * hem and pulls the sides in, and `ripple` runs a wave along the hem. Soft folds run down it in `folds` bands that
 * `slide` carries along, and a band of light (`sheen`, a place from -1 to 1) rides over the fold crests. The hem is a band of the third colour.
 * The top edge is at y = 0.9 of the quad, so the effect puts a line there.
 */
export const clothSheet = defineShape({
  name: 'cloth-sheet',
  about: 'A hanging sheet: sagging hem, folds that slide and a band of light over them. belly lifts the hem; negative swings it low.',
  params: { belly: 0, sag: 0.2, folds: 4, slide: 0, ripple: 0.03, phase: 0, sheen: 3, sheenW: 0.4, pull: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x, y = uv.y;
  float top = 0.9;
  float mid = max(1.0 - x * x, 0.0);
  float b = clamp(p_belly, -0.3, 1.0);
  float hem = -0.42 - p_sag * mid + b * 0.72 * pow(mid, 0.7) + p_ripple * sin(x * 6.0 + p_phase) * (0.35 + 0.65 * mid);
  float yt = clamp((y - hem) / max(top - hem, 0.05), 0.0, 1.0);
  float edge = 0.94 - p_pull * max(b, 0.0) * sin(3.14159 * yt);
  float d = max(max(y - top, hem - y), abs(x) - edge);
  // Folds: soft bands that lean a little with the height. A flat style draws three steps of shade, not a gradient.
  float f = x * p_folds * 3.14159 + p_slide + 0.9 * y;
  float s = 0.5 + 0.5 * sin(f);
  if (EDGE < 0.2) s = min(floor(s * 3.0), 2.0) / 2.0;
  float depth = 0.4 + 0.35 * abs(b);
  vec3 rgb = mix(c1, c0, mix(1.0, s, depth));
  // The light riding across: the sheet's own colour brightened, strongest on the fold crests.
  float band = smoothstep(p_sheenW, 0.0, abs(x - p_sheen));
  float lit = band * (0.35 + 0.65 * s * s);
  if (EDGE < 0.2) lit = step(0.4, lit);
  rgb = mix(rgb, min(c0 * 1.5 + 0.2, vec3(1.0)), lit * 0.9);
  // The hem: a band of the third colour just above the cut edge, with a line of stitching over it.
  float inHem = 1.0 - smoothstep(-0.004, 0.004, y - hem - 0.16);
  rgb = mix(rgb, c2, inHem * 0.95);
  float st = stroke(y - hem - 0.16, 0.012);
  rgb = mix(rgb, c1, st * 0.7);
  return vec4(inked(rgb, d), fill(d));
}`,
});
