import { defineShape } from '../core/index.ts';

// Curl the sampling plane rather than rotating a finished cloud. Inner folds
// travel farther around the drain than smoke still out at the rim.
export const inwardDraft = defineShape({
  name: 'inward-draft',
  about: 'A torn bank of smoke with a rolled lip and a hollow that closes as it drains.',
  params: { radius: 0.54, width: 0.2, curl: 1, rolls: 5, fray: 0.1, dye: 0, fold: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 drift = vec2(6.0 * SEED, 4.0 * PLAY + p_fold);
    vec2 eddy = vec2(vnoise(uv * 5.0 + drift), vnoise(uv * 5.0 - drift)) - 0.5;
    vec2 q = rot2(p_curl * (r - 0.85) - p_fold) * (uv + 0.19 * eddy);
    float billow = vnoise(q * 4.0 + drift);
    float grain = fbm(q * 7.0 + drift - vec2(0.0, p_fold));
    float rolls = cos(atan(q.y, q.x + 0.00001) * p_rolls + 3.0 * billow) * smoothstep(0.04, 0.33, r);
    float fold = 0.5 + 0.5 * rolls;
    float rip = p_fray * (grain - 0.5);
    float bank = r - p_radius - 0.31 * (billow - 0.5) - 0.05 * rolls;
    float thick = p_width * (0.21 + 0.49 * fold + 0.68 * billow);
    float d = abs(bank + rip) - thick + 0.85 * rip;
    d = max(d, r - 0.84 - 0.09 * (grain - 0.5));
    float lip = smoothstep(-0.08, 0.11, bank + rip + 0.09 * (billow - 0.5));
    float shade = clamp(0.14 + 0.54 * billow + 0.36 * grain + 0.20 * lip, 0.0, 1.0);
    vec3 dye = mix(mix(c1, c0, smoothstep(0.28, 0.74, shade)), c2, smoothstep(0.76, 0.98, shade));
    float ash = (dye.r + dye.g + dye.b) / 3.0;
    vec3 soot = mix(vec3(ash), dye, 0.095) * (0.19 + 0.67 * shade * shade);
    vec3 paint = mix(soot, dye, p_dye);
    float coverage = fillw(d, 0.46);
    if (EDGE > 0.2) coverage = mix(coverage, halo(max(d, 0.0), 0.105), 0.42) * (0.67 + 0.33 * grain);
    return vec4(inked(paint, d), coverage);
  }`,
});
