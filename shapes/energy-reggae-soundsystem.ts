// Shapes for a loudspeaker seen face on: the cone with its grooves and dust cap, and the rings of air a kick drum
// pushes out of it. The beats repeat every `period` seconds, `beats` of them, the even ones heavier than the odd, so
// a looping layer closes exactly.
import { defineShape } from '../core/define.ts';

/**
 * A speaker cone seen from the front: concentric grooves in c0 and c1 whose spacing slides outward as the cone is
 * pushed, and a dust cap in c2 that swells with the push. radius, cap and push are fractions of the quad's half-size.
 */
export const speakerCone = defineShape({
  name: 'speaker-cone',
  about: 'A loudspeaker cone face on: grooved paper in c0 and c1, a dust cap in c2 that swells with push (0 at rest, 1 fully pushed out).',
  params: { radius: 0.8, cap: 0.34, grooves: 4, push: 0, bulge: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  float soft = step(0.2, EDGE);
  float r = length(uv);
  float d = r - p_radius;
  float nr = clamp(r / max(p_radius, 1e-4), 0.0, 1.0);
  float g = fract(nr * p_grooves - p_push * 0.75);
  float band = mix(step(0.48, g), smoothstep(0.22, 0.78, g), soft);
  // Darken slightly near the throat and outer roll so the cone reads with depth in every style.
  vec3 paper = mix(c1, c0, band * (0.65 + 0.35 * nr));
  float capR = p_radius * p_cap * (1.0 + p_bulge * p_push);
  float cd = r - capR;
  float capMask = 1.0 - mix(step(0.0, cd), smoothstep(-0.025, 0.025, cd), soft);
  // Subtle dome highlight on the dust cap.
  float dome = clamp(1.0 - length(uv - vec2(-capR * 0.25, capR * 0.25)) / max(capR * 1.15, 1e-4), 0.0, 1.0);
  vec3 capCol = mix(mix(c0, c2, 0.68), c2, mix(step(0.45, dome), dome, soft));
  vec3 col = mix(paper, capCol, capMask);
  // A crisp seam where the dust cap meets the cone paper.
  float seamW = max(p_radius * 0.032, PIXEL * 0.75);
  float seam = 1.0 - step(seamW, abs(cd));
  col = mix(col, mix(c1, INK, 0.45), seam * (1.0 - soft * 0.45));
  return vec4(inked(col, d), fill(d));
}`,
});

/**
 * Rings of air pushed out of the speaker by each beat. A ring leaves the rim at radius r0, spreads by `reach` and
 * wobbles in five lobes as it goes; the heavier beat wobbles more. Units are effect units.
 */
export const airRings = defineShape({
  name: 'air-rings',
  about: 'Wobbling rings of pressure leaving a speaker rim on every beat: c0 the ring, c1 the leading edge, c2 the trailing rings.',
  params: { period: 3, beats: 4, life: 1, r0: 1, reach: 1.8, wobble: 0.5, count: 2, spacing: 0.3, width: 0.16, live: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float soft = step(0.2, EDGE);
  float isPix = step(0.0005, PIXEL);
  float beatT = p_period / p_beats;
  float t = mod(T, p_period);
  float s0 = floor(t / beatT + 0.0001);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float cov = 0.0;
  vec3 col = c0;
  float pxW = SIZE.x * PIXEL * 1.15;
  for (int j = 0; j < 8; j++) {
    float sj = s0 - float(j);
    float age = t - sj * beatT;
    float a = clamp(age / p_life, 0.0, 1.0);
    float on = step(age, p_life) * step(0.0, age);
    float idx = mod(sj, p_beats);
    float str = mix(1.0, 0.65, mod(idx, 2.0)) * p_live;
    float head = p_r0 + p_reach * (1.0 - pow(1.0 - a, 2.0));
    float wob = p_wobble * 0.22 * str * 4.0 * a * (1.0 - a) * (sin(ang * 5.0 + age * 9.0 + idx * 1.9) + 0.5 * sin(ang * 3.0 - age * 6.0));
    for (int k = 0; k < 4; k++) {
      float rk = head - float(k) * p_spacing;
      float kOn = on * step(float(k), p_count - 0.5) * step(p_r0, rk);
      float left = clamp(1.0 - a * (1.0 + 0.25 * float(k)), 0.0, 1.0);
      float hold = clamp(left * 2.0, 0.0, 1.0);
      float liveScale = clamp(p_live * 1.35, 0.0, 1.0);
      float baseW = p_width * (0.7 + 0.3 * str) * mix(hold * 1.45 * liveScale, 1.0, soft);
      // In pixel styles keep active rings at least one art pixel wide so they stay unbroken, then vanish cleanly.
      float w = mix(baseW, max(baseW, pxW), isPix * step(0.18, hold * liveScale));
      float minW = mix(0.045, 0.015, soft);
      float al = mix(step(0.22, hold * liveScale), pow(left, 0.72) * min(1.0, str + 0.25), soft);
      float d = (abs(r - rk - wob) - 0.5 * w) / SIZE.x;
      float wuv = w / SIZE.x;
      float coreCov = fillw(d, clamp(wuv * 1.8, 0.025, 1.0));
      float glowCov = soft * halo(max(d, 0.0), max(wuv * 1.9, 0.04)) * 0.52;
      float cv = kOn * step(minW, w) * step(0.02, p_live) * max(coreCov, glowCov) * al;
      if (cv > cov) {
        cov = cv;
        vec3 base = mix(c1, c0, clamp(a * 1.35 + 0.2 * float(k), 0.0, 1.0));
        base = mix(base, c2, step(0.5, float(k)) * 0.85);
        // Scale distance so the ink outline stays a crisp sliver of the band in flat styles instead of filling it.
        float inkD = d * max(1.0, 0.18 / max(wuv, 1e-4));
        col = inked(base, inkD);
      }
    }
  }
  return vec4(col, cov);
}`,
});
