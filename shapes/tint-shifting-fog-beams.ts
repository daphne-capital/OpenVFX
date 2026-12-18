import { defineShape } from '../core/index.ts';

// All three passes share the same ray positions, even while the fan moves.
export const tintFog = defineShape({
  name: 'tint-shifting-fog-beams',
  about: 'Splayed shafts of coloured light with a moving fog bank and narrow source flares.',
  params: {
    pass: 0, count: 3, span: 0.57, reach: 0.76, aperture: 0.15, sway: 0.07,
    mist: 1, lag: 0.14, phase: 0, motion: 1, power: 1, shutter: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_shutter < 0.001) return vec4(0.0);
  float t = p_phase * 6.2831853;
  float depth = (p_reach - uv.y) / (2.0 * p_reach);
  float z = clamp(depth, 0.0, 1.0);
  vec2 drift = vec2(cos(t), sin(t)) * p_motion;
  vec2 air = uv * vec2(3.3, 7.2) + vec2(PLAY * 13.0, 2.5) + drift * 0.7;
  float folds = vnoise(air + 0.45 * vnoise(air * 1.9 - drift));
  float gauze = vnoise(air * 2.6 + drift);
  float cloud = folds * 0.75 + gauze * 0.25;
  float endFog = 0.87 + 0.17 * (cloud - 0.45);
  float margin = 1.0 - smoothstep(0.83, 0.99, max(abs(uv.x), abs(uv.y)));
  float gate = smoothstep(-0.02, 0.02, depth) * (1.0 - smoothstep(endFog - 0.22, 1.04, depth));
  float flatArt = 1.0 - step(0.21, EDGE);
  vec3 lightSum = vec3(0.0);
  float weight = 0.0;
  for (int i = 0; i < 5; i++) {
    float index = float(i);
    float enabled = 1.0 - step(p_count, index);
    float side = 2.0 * index / (p_count - 1.0) - 1.0;
    float origin = side * 0.31;
    float base = side * p_span + p_sway * sin(t + 1.2 * side + PLAY * 6.28);
    float x = uv.x - mix(origin, base, z);
    float width = (0.022 + p_aperture * z) * p_shutter;
    float r = abs(x) / max(0.002, width);
    // Keep hue progression continuous through the last-to-first colour boundary.
    float h = 3.0 * fract(p_phase + PLAY * 0.18 + side * p_lag - z * 0.08);
    float f = smoothstep(0.0, 1.0, fract(h));
    vec3 tint = h < 1.0 ? mix(c0, c1, f) : (h < 2.0 ? mix(c1, c2, f) : mix(c2, c0, f));
    float a = 0.0;
    if (p_pass < 0.5) {
      float profile = 0.58 * halo(abs(x), width * 1.22) + 0.42 * halo(abs(x), width * 2.55);
      float streaks = 0.82 + 0.18 * cos(x / max(width, 0.005) * 13.0 + side * 7.0);
      float scattering = 0.7 + p_mist * (cloud - 0.34);
      a = profile * gate * streaks * scattering * (1.38 - 0.5 * z);
      if (flatArt > 0.5) {
        float d = max(abs(x) - width * (0.8 + 0.25 * cloud), max(-depth, depth - endFog));
        a = fillw(d, 0.1);
        tint *= (0.64 + 0.36 * step(r, 0.53)) * (1.0 - 0.23 * step(0.55, cloud));
      }
    } else if (p_pass < 1.5) {
      float bank = (uv.y + p_reach * 0.64) / p_reach + 0.21 * (folds - 0.5);
      float reachX = (0.19 + p_aperture * 0.95) * p_shutter;
      float haze = halo(abs(bank), 0.42) * halo(abs(x), reachX * 1.8);
      a = haze * p_mist * (0.24 + 0.75 * cloud);
      if (flatArt > 0.5) {
        float edge = length(vec2(x / reachX, bank * 4.6)) - 0.74 * p_mist - 0.45 * (cloud - 0.45) + 0.9 * (1.0 - margin);
        a = fillw(edge, 0.15);
        tint *= 0.63 + 0.21 * step(0.46, gauze) + 0.16 * step(0.6, folds);
      }
    } else {
      vec2 q = uv - vec2(origin, p_reach);
      float flare = length(q * vec2(0.42 + 0.11 * (p_count - 2.0), 3.3));
      a = halo(length(q), 0.12 * p_shutter) + halo(flare, 0.067 * p_shutter);
      if (flatArt > 0.5) a = fillw(min(length(q), flare) - 0.036 * p_shutter, 0.05);
      tint = mix(tint, c2, 0.82);
    }
    a *= enabled;
    lightSum += tint * a;
    weight += a;
  }
  float opacity = mix(min(weight * p_power, 1.0) * margin, step(0.5, weight), flatArt);
  return vec4(lightSum / max(0.001, weight), opacity);
}`,
});
