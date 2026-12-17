import { defineShape } from '../core/define.ts';

export const strandWeb = defineShape({
  name: 'fog-strand-web',
  about: 'A round spider web of radial spokes and a sagging spiral thread, grown outward from its hub.',
  params: { reveal: 1, spokes: 9, rings: 5, sag: 1, thick: 1, wobble: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float n = max(floor(p_spokes + 0.5), 3.0);
    float sector = 6.28318 / n;
    float a = atan(uv.y, uv.x) + 0.05 * p_wobble * sin(r * 7.0 + SEED);
    float da = abs(mod(a + 0.5 * sector, sector) - 0.5 * sector);
    float spokeD = r * sin(da);
    float w = 0.022 * p_thick;
    float reach = 0.92 * clamp(p_reveal * 1.12, 0.0, 1.0);
    float sagAmt = 0.075 * p_sag * sin(da / sector * 3.14159) * r;
    float turns = max(p_rings, 1.0) * 0.9;
    float t = fract((r + sagAmt) * turns - a / 6.28318);
    float ringD = min(t, 1.0 - t) / turns;
    float spiralOn = step(0.13, r) * step(r, reach - 0.02);
    float d = spokeD;
    d = min(d, mix(1.0, ringD, spiralOn));
    float hub = r - 0.035;
    d = min(d, hub);
    float live = step(r, reach);
    float tipFade = 1.0 - smoothstep(reach - 0.08, reach, r);
    float line = stroke(d, w) * live * mix(0.55, 1.0, tipFade);
    float glint = 0.5 + 0.5 * sin(a * 3.0 + r * 9.0 - p_reveal * 8.0);
    vec3 col = mix(c1, c0, glint * 0.4 * (1.0 - r));
    col = mix(col, c2, smoothstep(0.3, 0.5, r) * 0.95);
    col = mix(col, c2, step(r, 0.1) * 0.6);
    return vec4(col, line);
  }`,
});
