import { defineShape } from '../core/index.ts';

// All three passes sample the same four neighbouring sites. The cut of each
// facet, not a free-moving particle, decides where the reflection can appear.
export const grainSun = defineShape({
  name: 'grain-sun',
  about: 'A bed of irregular grains with bevels, travelling reflections and four-point sun stars.',
  params: {
    pass: 0, across: 8, depth: 0.58, blade: 0, reach: 1, gleam: 0.22, rays: 1, calm: 0, power: 1, dyed: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = uv * p_across;
  // Offset successive rows without distorting the outlines of the individual grains.
  vec2 skew = vec2(pos.x - pos.y * 0.39, pos.y);
  vec2 tile = floor(skew);
  vec2 salt = vec2(11.4, 17.2) * PLAY;
  float best = 5.0;
  vec3 paint = c0;
  float coverage = 0.0;
  float shine = 0.0;
  float star = 0.0;
  for (int i = 0; i < 4; ++i) {
    vec2 site = tile + vec2(float(i % 2), float(i / 2));
    vec2 key = site + salt;
    float a = hash21(key);
    float b = hash21(key + 4.36);
    float h = hash21(key - 8.51);
    vec2 at = site + vec2(site.y * 0.39, 0.0) + (vec2(a, b) - 0.5) * 0.62;
    vec2 norm = at / (p_across * vec2(1.0, p_depth));
    float rim = length(norm) + (h - 0.5) * 0.19;
    float outside = step(0.79, rim);
    float r = min(0.74, (0.46 + 0.26 * h) * p_reach) * (1.0 - 0.36 * smoothstep(0.59,0.79,rim));
    float ang = (b - 0.5) * 2.8;
    vec2 rel = pos - at;
    vec2 q = rot2(ang) * rel / r;
    q.y *= 1.06 + a * 0.34 + p_blade * 0.46;
    float cut = max(abs(q.x) * 0.87 + abs(q.y) * 0.51, abs(q.y) * 0.94 - q.x * 0.29);
    float rock = max(cut, length(q) * 0.91) - 0.9;
    float leaf = abs(q.y + 0.13 * q.x * q.x) + q.x * q.x - 0.94;
    float d = mix(rock, leaf, p_blade) * r + outside * 6.0;
    vec2 spot = rel - vec2(-0.13, 0.13) * r;
    float phase = fract(U + 0.5 - 0.48 * norm.x + 0.18 * norm.y + (a - 0.5) * 0.49);
    float pulse = 1.0 - smoothstep(0.0, p_gleam, abs(phase - 0.5));
    pulse = mix(pulse, 0.21 + 0.39 * a, p_calm);
    if (p_pass > 1.5) {
      float peak = pulse * pulse * smoothstep(0.38, 0.86, h) * p_power * (1.0 - outside);
      vec2 arm = abs(rot2(-0.16) * spot) / (0.01 + peak * p_rays);
      float crossD = sqrt(arm.x) + sqrt(arm.y * 0.78);
      float tip = 1.0 - smoothstep(0.74, 0.87, crossD);
      float hot = 1.0 - smoothstep(0.065, 0.17, length(arm));
      float ray = max(tip, hot);
      float border = EDGE > 0.2 ? 0.0 : 1.0 - smoothstep(0.88, 0.96, crossD);
      float haze = EDGE > 0.2 ? 0.46 * halo(length(arm), 0.49) : 0.0;
      float weight = max(border, max(ray, haze)) * smoothstep(0.01, 0.18, peak);
      if (weight > star) {
        star = weight;
        paint = mix(mix(c1 * (1.0 - 0.78 * border), c0, ray), c2, hot);
      }
    } else if (d < best) {
      best = d;
      float bevel = smoothstep(-0.23, -0.035, d / r);
      float lit = clamp((rel.y - rel.x) / r * 0.59 + 0.43, 0.0, 1.0);
      float facet = step(q.y * 0.54, q.x + 0.12) * 0.22 + step(0.23, q.y) * 0.21;
      float rib = abs(q.y + 0.13 * q.x * q.x);
      float vein = min(rib, abs(fract((q.x - rib * 0.55) * 2.5) - 0.5) * 0.55 + 0.045);
      float veins = (1.0 - smoothstep(0.025, 0.072, vein)) * p_blade;
      if (p_pass < 0.5) {
        vec3 mineral = mix(mix(c0, c1, step(0.34, b)), c2, step(0.68, b));
        vec3 body = mix(mix(c1, c0, 0.12 + 0.65 * b), mineral, p_dyed);
        float tone = 0.1 + 0.27 * lit + facet * 0.29 + 0.16 * h;
        tone = mix(tone * (1.0 + 0.62 * p_blade), 0.77 + 0.2 * lit + 0.12 * facet, p_dyed);
        paint = mix(body * tone, c2, 0.33 * veins + 0.27 * bevel * lit);
        paint *= 1.0 - 0.76 * bevel * (1.0 - lit);
        coverage = fillw(d / p_across, r / p_across);
      } else {
        float plane = smoothstep(0.18, 0.58, lit + facet - 0.14);
        float drop = length(spot) / (r * (0.57 + 0.64 * b));
        float rimLight = smoothstep(0.085, 0.15, drop);
        float bead = 1.0 - smoothstep(0.025, 0.067, length(spot / r + vec2(0.05, -0.045)));
        float dew = (1.0 - smoothstep(0.14, 0.18, drop)) * p_blade;
        float gleam = max(plane * (0.15 + bevel * 0.67 + facet) * pulse * p_power, dew * (0.33 + 0.59 * max(rimLight, bead)));
        shine = fillw(d / p_across, r / p_across) * gleam;
        paint = mix(c1, c0, lit);
        paint = mix(paint, c2, max(dew * max(bead, rimLight), pulse * bevel));
      }
    }
  }
  if (p_pass > 1.5) return vec4(paint, star);
  if (p_pass > 0.5) return vec4(paint, EDGE > 0.2 ? min(1.0, shine) : step(0.35, shine));
  return vec4(inked(paint, best * 0.54), coverage);
}`,
});
