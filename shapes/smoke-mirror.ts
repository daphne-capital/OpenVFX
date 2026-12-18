import { defineShape } from '../core/index.ts';

// Both banks use the same height coordinate, so even the reflected filaments
// match their source. Only the sampling across the water gets displaced.
export const smokeMirror = defineShape({
  name: 'smoke-mirror',
  about: 'A folding plume and its broken reflection, sampled from the same drifting spine.',
  params: { root: 0, height: 0.88, width: 0.13, curl: 0.1, lean: 0.19, phase: 0, time: 0, depth: 1, ripple: 0.03, mirror: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = uv.y * (1.0 - 2.0 * p_mirror) / (p_height * p_depth);
    float t = clamp(h, 0.0, 1.0);
    float a = p_phase + PLAY * 6.2831853;
    float wave = 7.4 * t - p_time + a;
    float curl = sin(wave) + 0.17 * sin(2.0 * wave + 1.7 * t);
    float fold = cos(10.0 * t - p_time + a + 0.75 * sin(wave));
    float drift = 0.1 + 0.9 * t - 0.32 * smoothstep(0.5, 1.0, t);
    float spine = p_root + p_lean * t + p_curl * drift * curl;
    float x = uv.x - spine;
    float water = 71.0 * uv.y + 1.5 * sin(6.0 * uv.x + p_time) + p_time;
    float wake = sin(water) + 0.47 * sin(2.3 * water - 1.3 * p_time);
    x += p_mirror * p_ripple * (0.24 + 0.65 * t) * wake;
    float veil = smoothstep(0.0, 0.09, t) * (1.0 - smoothstep(0.61, 1.0, t));
    float billow = vnoise(vec2(uv.x * 14.0 + 2.0 * cos(a), t * 8.0 + 1.4 * sin(wave)));
    float w = p_width * (0.24 + 0.78 * t + 0.12 * sin(wave * 2.0) + 0.26 * (billow - 0.5)) * veil;
    w *= 1.0 - 0.08 * p_mirror;
    float f = x + 0.44 * w * fold;
    float d = min(abs(f) - 0.68 * w, abs(x - w * (1.2 * fold + 0.55)) - 0.29 * w);
    d = max(d, max(-h, h - 1.0) * p_height);
    float breaks = sin(water + 0.34 * sin(2.0 * water));
    float stripes = smoothstep(0.64, 0.94, breaks) * p_mirror;
    float edge = abs(f) / max(w, 0.001);
    vec3 col = mix(c0, c1, smoothstep(0.2, 1.12, edge));
    col = mix(col, c2, 0.76 * smoothstep(0.28, 0.86, t + 0.22 * fold));
    if (EDGE <= 0.2) {
      d = max(d, (stripes - 0.62) * 0.04);
      return vec4(inked(col, 2.8 * d), fillw(d, 0.08) * step(0.002, w));
    }
    float fog = halo(abs(f), 1.9 * w + 0.001);
    float mask = (0.65 * fillw(d, 0.073) + 0.35 * fog) * veil;
    return vec4(col, mask * (1.0 - 0.76 * stripes) * (1.0 - p_mirror * (0.18 + 0.43 * t)));
  }`,
});
