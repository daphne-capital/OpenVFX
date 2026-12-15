// Cartoon scuffle cloud shape: a plump, rolling cartoon dust ball with scalloped billow lobes and cel swirl folds.
import { defineShape } from '../core/define.ts';

/**
 * A tumbling, multi-lobed cartoon dust ball: a full billow core smoothly merged with 4..8 orbiting puffs,
 * lit with cel-friendly dusty underbelly shading, internal puff swirl folds, and sunlit crown highlights.
 * c0 paints the main sunlit cloud body, c1 the dusty underbelly and billow folds, and c2 the bright crown highlights.
 */
export const scuffleCloud = defineShape({
  name: 'scuffle-cloud',
  about: 'A plump rolling cartoon dust cloud with orbiting billow lobes, squash-and-stretch, and swirling puff folds.',
  params: {
    /** Overall silhouette scale inside the quad (leave room for squash and glow). */
    scale: 0.8,
    /** Number of outer billow lobes (4..8). */
    lobes: 7,
    /** Rotation angle in radians, animated by the effect for tumbling spin. */
    spin: 0,
    /** Horizontal stretch (>1 wide squash on stomp, <1 tall stretch on hop). */
    squash: 1,
    /** How strongly the dusty shadow folds and underbelly shift toward c1 (0.15..1). */
    shade: 0.55,
    /** Internal churn phase in radians for billowing lobe wobble. */
    churn: 0,
  },
  thin: '',
  glsl: `float scuffleSmin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float sq = clamp(p_squash, 0.74, 1.30);
  float invScale = 1.0 / max(p_scale, 0.05);
  vec2 q = vec2(uv.x / sq, uv.y * sq) * invScale;

  // Plump central cloud core so the silhouette reads as one unified cartoon dust ball, not separate bubbles.
  float seedA = fract(PLAY * 13.7) * 6.2831853;
  vec2 coreOff = 0.05 * vec2(cos(p_churn + seedA), sin(p_churn * 1.3 + seedA));
  float d = length(q - coreOff) - 0.58;

  float nLobes = clamp(floor(p_lobes + 0.5), 4.0, 8.0);
  float stepA = 6.2831853 / nLobes;
  float lobeBaseR = mix(0.42, 0.31, (nLobes - 4.0) / 4.0);

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < nLobes) {
      float jitter = hash21(vec2(fi + 1.3, floor(fract(PLAY) * 89.0)));
      float ang = fi * stepA + p_spin + (jitter - 0.5) * stepA * 0.28;
      float pulse = sin(p_churn * 1.6 + fi * 2.17 + jitter * 6.2831853);
      float orbitR = 0.44 + 0.06 * pulse;
      float lobeR = lobeBaseR + 0.045 * cos(p_churn * 1.2 - fi * 1.9 + jitter * 6.2831853);
      vec2 c = vec2(cos(ang), sin(ang)) * orbitR;
      float di = length(q - c) - lobeR;
      d = scuffleSmin(d, di, 0.16);
    }
  }

  // Convert back to quad uv units so fill() and inked() keep uniform thickness under squash/scale.
  float distScale = p_scale * min(sq, 1.0 / sq);
  float dUv = d * distScale;

  // Tumbling interior dust grain and swirl bands that rotate with the cloud.
  vec2 rotQ = rot2(-p_spin * 0.65) * q;
  float rQ = length(q);
  float grain = fbm(rotQ * 2.6 + vec2(3.1, 1.7));
  float softBand = 0.04 + 0.18 * EDGE;

  // Classic cartoon crescent underbelly shading: bottom-right shaded in c1, upper-left sunlit in c0.
  float lightDot = dot(q, vec2(-0.52, 0.85));
  float shadowCut = mix(-0.48, 0.46, clamp(p_shade, 0.0, 1.0));
  float underbelly = 1.0 - smoothstep(shadowCut - softBand - 0.16, shadowCut + softBand + 0.16, lightDot + (grain - 0.5) * 0.28);

  // Two soft curved cartoon puff swirl folds inside the cloud body (not grape spots!).
  float angRot = atan(rotQ.y, rotQ.x);
  float swirlWave = 0.5 + 0.5 * cos(2.0 * angRot + 3.4 * rQ - p_churn * 0.35);
  float innerRing = smoothstep(0.16, 0.32, rQ) * (1.0 - smoothstep(0.58, 0.78, rQ));
  float fold = smoothstep(0.62 - softBand * 0.5, 0.78 + softBand * 0.5, swirlWave) * innerRing;

  // Sunlit puffy highlight crest on the upper-left rim of the dust ball.
  float rimBand = smoothstep(-0.26, -0.02, d) * (1.0 - smoothstep(-0.02, 0.04, d));
  float crownHigh = smoothstep(0.15, 0.65, lightDot + 0.22 * (grain - 0.5)) * max(rimBand, smoothstep(0.42, 0.78, lightDot) * 0.6);
  crownHigh *= (1.0 - 0.55 * clamp(p_shade, 0.0, 1.0));

  // Subtle dusty texture variation across the body so flat and glowing themes both feel fluffy.
  float shadeAmt = clamp(underbelly * (0.38 + 0.62 * p_shade) + fold * (0.24 + 0.48 * p_shade), 0.0, 1.0);
  vec3 col = mix(c0, c1, shadeAmt);
  col = mix(col, c2, clamp(crownHigh * 0.62, 0.0, 0.68));
  // Slight organic dust-grain lift inside the cloud so it never looks like flat plastic.
  col *= 0.90 + 0.18 * grain;

  float body = fill(dUv);
  float outerGlow = EDGE * 0.34 * halo(max(dUv, 0.0), 0.14) * (1.0 - smoothstep(0.84, 0.99, length(uv)));
  float a = max(body, outerGlow);
  return vec4(inked(col, dUv), a);
}`,
});
