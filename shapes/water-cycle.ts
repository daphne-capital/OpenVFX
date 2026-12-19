import { defineShape } from '../core/define.ts';

/** A bank with a low, shaded shelf and sunlit scallops that travel across its crown. */
export const cycleCloud = defineShape({
  name: 'cycle-cloud',
  about: 'Condensing cloud with a growing crown and a scalloped rain shelf.',
  params: { charge: 0.5, drift: 0 },
  glsl: `float bank(vec2 q) {
    float shelf = length(q - vec2(clamp(q.x, -0.56, 0.58), -0.17)) - 0.27;
    float a = length(q - vec2(-0.54, -0.03 + p_drift)) - 0.32;
    float b = length(q - vec2(-0.22 + p_drift, 0.14)) - (0.41 + 0.1 * p_charge);
    float c = length(q - vec2(0.17, 0.22 + 0.09 * p_charge)) - (0.45 + 0.08 * p_charge);
    float e = length(q - vec2(0.54, 0.01 - p_drift)) - 0.35;
    return min(shelf, min(min(a,b), min(c,e)));
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 0.85);
    float d = bank(q);
    float shelf = bank(q + vec2(0.07, 0.18 + p_charge * 0.08));
    float rim = bank(q + vec2(-0.036, 0.086));
    vec3 body = mix(c1, c0, smoothstep(-0.18, 0.34, q.y + p_drift));
    body = mix(body, c1, 0.72 * fillw(shelf, 0.18) * (1.0 - smoothstep(-0.08, 0.2, q.y)));
    body = mix(body, c2, (1.0 - fillw(rim, 0.1)) * smoothstep(-0.3, 0.18, q.y));
    return vec4(inked(body, d), fillw(d, 0.42));
  }`,
});

/** The rim stays still while the shower sends broken rings back toward the warm side. */
export const cyclePool = defineShape({
  name: 'cycle-pool',
  about: 'A foreshortened pool with a deep rim, ripples and moving surface reflections.',
  params: { phase: 0, waves: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y += 0.046 * sin(10.0 * q.x + p_phase) + 0.02 * sin(19.0 * q.x - p_phase);
    float d = length(q) - 0.91;
    float surface = length(q - vec2(0.0, 0.25)) - 0.81;
    vec3 col = mix(c1, c0, fillw(surface, 0.35));
    float r = length((q - vec2(0.37, 0.08)) * vec2(1.0, 0.39));
    float ripples = abs(fract(3.6 * r - p_phase * 0.31830989) - 0.5);
    float rings = fillw(ripples - 0.095, 0.16) * (1.0 - smoothstep(0.2, 0.62, r));
    float gleam = abs(q.y - 0.16 - 0.09 * sin(p_phase + 6.0 * q.x)) + 0.6 * abs(q.x + 0.44);
    float crest = max(rings * p_waves, fillw(gleam - 0.17, 0.12));
    col = mix(col, c2, max(crest, smoothstep(0.71, 0.8, length(q)) * step(0.08, q.y)));
    return vec4(inked(col, d), fillw(d, 0.38));
  }`,
});
