import { defineShape } from '../core/define.ts';

export const fallingVelvet = defineShape({
  name: 'falling-velvet',
  about: 'Fluted cloth with a scalloped double border that gathers into folds.',
  params: { gather: 0, flutter: 1, pleats: 5 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float g = p_gather;
    float billow = sin(y * 3.0 + PLAY * 4.0 + g * 6.0);
    float x = uv.x - 0.049 * p_flutter * billow * (0.45 + g);
    float halfW = 0.69 - 0.14 * y + 0.04 * g;
    float s = x / halfW;
    float wave = (s + 0.05 * p_flutter * sin(3.0 * s + y * 2.0 + g * 4.0)) * 3.14159 * p_pleats;
    float fold = sin(wave) + 0.24 * sin(wave * 2.0 - y);
    float top = 0.69 + 0.12 * s*s - 0.17 * s * g + 0.044 * fold;
    float bottom = -0.78 + 0.16 * s*s + 0.085 * fold + 0.08 * g * billow;
    float edge = halfW - abs(x);
    float hem = y - bottom;
    float seam = min(edge * 2.0, min(hem, top - y));
    float d = -min(edge, min(hem, top - y));
    float sheen = smoothstep(-1.0, 1.0, fold);
    vec3 dye = mix(c1, c0, 0.12 + 0.84 * sheen);
    dye = mix(dye, c2, 0.36 * smoothstep(0.63, 1.1, fold));
    float trim = max(fillw(abs(seam - 0.097) - 0.046, 0.034), fillw(abs(seam - 0.193) - 0.014, 0.015));
    float gem = abs(fract(5.0 * s + 0.5) - 0.5) * 0.42 + abs(hem - 0.274);
    trim = max(trim, fillw(gem - 0.064, 0.06));
    vec3 cloth = mix(dye, mix(c0, c2, 0.83 + 0.17 * sheen), trim);
    return vec4(inked(cloth, d), fillw(d, 0.25));
  }`,
});

export const crystalShaft = defineShape({
  name: 'crystal-shaft',
  about: 'A narrow shaft of light spreading down through airborne dust.',
  params: { focus: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float v = uv.y;
    float rim = 1.0 - smoothstep(0.34, 0.96, abs(v));
    float radius = (0.52 - v * 0.25) * p_focus;
    float d = abs(uv.x) - radius * rim;
    float beam = EDGE > 0.2 ? halo(abs(uv.x), radius + 0.18) * rim : fillw(d, 0.1) * step(abs(v), 0.93);
    return vec4(mix(c0, c1, 0.5 + 0.5 * v), beam);
  }`,
});
