// Custom shapes for weather.cloud-cracking-mallets: a puffy cumulus cloud bank that cleaves into two drifting
// halves along a diagonal cut, and a chunky wooden mallet head with handle that sweeps through it.
import { defineShape } from '../core/define.ts';

/**
 * A puffy cumulus cloud bank that cleaves into two separating halves as `split` rises from 0 to 1.
 * c0 is the main cloud body, c1 its deeper underside shade, and c2 the sunlit top and cleave-seam flash.
 */
export const cloudBank = defineShape({
  name: 'weather-cloud-bank',
  about: 'A puffy cumulus cloud bank that cleaves into two separating halves with a glowing split seam.',
  thin: '',
  params: {
    puff: 1,
    split: 0,
    angle: -1.05,
    seamGlow: 0,
    bloom: 0.7,
  },
  glsl: `float ccSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float ccSmax(float a, float b, float k) {
  return -ccSmin(-a, -b, k);
}
float ccCloud(vec2 q, float pf) {
  float d = length(q - vec2(0.0, 0.14 * pf)) - 0.27 * pf;
  d = ccSmin(d, length(q - vec2(-0.22 * pf, 0.04 * pf)) - 0.22 * pf, 0.045);
  d = ccSmin(d, length(q - vec2(0.23 * pf, 0.03 * pf)) - 0.21 * pf, 0.045);
  d = ccSmin(d, length(q - vec2(-0.34 * pf, -0.09 * pf)) - 0.17 * pf, 0.045);
  d = ccSmin(d, length(q - vec2(0.34 * pf, -0.10 * pf)) - 0.16 * pf, 0.045);
  vec2 bq = abs(q - vec2(0.0, -0.12 * pf)) - vec2(0.28 * pf, 0.11 * pf);
  float base = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.04;
  return ccSmin(d, base, 0.045);
}
vec4 shape(vec2 uv) {
  float pf = clamp(p_puff, 0.65, 1.15);
  float sp = clamp(p_split, 0.0, 1.0);
  vec2 tg = vec2(cos(p_angle), sin(p_angle));
  vec2 n = vec2(-tg.y, tg.x);

  // Two plump halves separate boldly along the cleave normal and shear along the mallet stroke.
  float sep = 0.27 * sp;
  float slide = 0.06 * sp;
  vec2 qA = rot2(0.22 * sp) * (uv - n * sep - tg * slide);
  vec2 qB = rot2(-0.20 * sp) * (uv + n * sep + tg * slide);

  // At split 0 the cut plane sits well past the cloud so there is no interior ink line on the intact cloud.
  float cutShift = mix(0.75, 0.0, smoothstep(0.0, 0.12, sp));
  float dA = ccSmax(ccCloud(qA, pf), -dot(qA, n) - cutShift, 0.035);
  float dB = ccSmax(ccCloud(qB, pf), dot(qB, n) - cutShift, 0.035);
  float d = min(dA, dB);

  // Shade each half in its own local coordinates so underside and sunlit crest travel with the split halves.
  vec2 loc = dA < dB ? qA : qB;
  vec3 col = mix(c1, c0, smoothstep(-0.22 * pf, 0.12 * pf, loc.y));
  col = mix(col, c2, 0.45 * smoothstep(0.08 * pf, 0.35 * pf, loc.y));

  // Bright core flash along the newly exposed cleave edges right at impact.
  float seamA = exp(-abs(dot(qA, n)) * 11.0) * smoothstep(0.04, -0.05, dA);
  float seamB = exp(-abs(dot(qB, n)) * 11.0) * smoothstep(0.04, -0.05, dB);
  float seam = clamp(max(seamA, seamB) * p_seamGlow, 0.0, 1.0);
  col = mix(col, c2, seam * 0.94);

  float bodyA = fillw(d, 0.45);
  float rimGlow = EDGE * p_bloom * 0.48 * halo(max(d, 0.0), 0.15) * (1.0 - smoothstep(0.84, 0.98, length(uv)));
  float a = max(bodyA, rimGlow);
  vec3 rgb = mix(c0, inked(col, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * A chunky wooden mallet head and sturdy tapered handle, oriented with the strike face pointing along +x
 * so rotating it to the arc's tangent leads the swing cleanly.
 * c0 is the mallet barrel body, c1 its bands and handle, and c2 the bright strike-face glint.
 */
export const malletHead = defineShape({
  name: 'weather-mallet-head',
  about: 'A chunky rounded mallet barrel head and sturdy handle pointing its striking face along +x.',
  thin: '',
  params: {
    headW: 0.54,
    headH: 0.32,
    handle: 0.72,
    flash: 0,
    bloom: 0.55,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Chunky barrel head centred above the handle junction, slightly bulged at its waist.
  vec2 hq = uv - vec2(0.0, 0.30);
  float bulge = 0.038 * cos(clamp(hq.x / max(p_headW, 0.1), -1.0, 1.0) * 1.570796);
  vec2 hb = abs(hq) - vec2(p_headW - 0.10, p_headH + bulge - 0.10);
  float dHead = length(max(hb, 0.0)) + min(max(hb.x, hb.y), 0.0) - 0.10;

  // Sturdy tapered wooden handle descending cleanly below the barrel head.
  vec2 sq = uv - vec2(0.0, 0.18 - p_handle * 0.5);
  float hw = mix(0.088, 0.13, smoothstep(p_handle * 0.45, -p_handle * 0.45, sq.y));
  vec2 sb = abs(sq) - vec2(hw, p_handle * 0.5);
  float dHandle = length(max(sb, 0.0)) + min(max(sb.x, sb.y), 0.0) - 0.035;

  float d = min(dHead, dHandle);
  float onHead = smoothstep(0.02, -0.02, dHead - dHandle);

  // Decorative bands near both barrel ends and wood-tone shading along the handle.
  float band = smoothstep(0.075, 0.04, abs(abs(hq.x) - p_headW * 0.60));
  vec3 headCol = mix(c0, c1, band * 0.85);
  headCol = mix(headCol, c2, 0.28 * smoothstep(0.04, p_headH, hq.y));
  // Leading strike face flash on +x end of the mallet barrel.
  float face = smoothstep(p_headW * 0.42, p_headW * 0.94, hq.x);
  headCol = mix(headCol, c2, face * (0.30 + 0.68 * clamp(p_flash, 0.0, 1.0)));

  vec3 handleCol = mix(c1, c0, 0.42 * smoothstep(-p_handle * 0.5, p_handle * 0.3, sq.y));
  vec3 col = mix(handleCol, headCol, onHead);

  float bodyA = fillw(d, 0.48);
  float rimGlow = EDGE * p_bloom * 0.46 * halo(max(d, 0.0), 0.14) * (1.0 - smoothstep(0.84, 0.98, length(uv)));
  float a = max(bodyA, rimGlow);
  vec3 rgb = mix(c0, inked(col, d), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
