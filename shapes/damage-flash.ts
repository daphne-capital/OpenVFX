import { defineShape } from '../core/define.ts';

export const hurtExposure = defineShape({
  name: 'hurt-exposure',
  about: 'A pale exposure that clears from the centre first.',
  params: { clear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float edge = smoothstep(0.18, 1.34, r);
    float veil = 1.0 - smoothstep(0.3 + 0.48 * edge, 1.15 + 0.5 * edge, p_clear);
    return vec4(mix(c0, c1, 0.36 * edge), veil);
  }`,
});

export const hurtTeeth = defineShape({
  name: 'hurt-teeth',
  about: 'Uneven tapered cuts aimed inward from the frame, with a hot bevel along one side.',
  params: { count: 32, reach: 0.4, width: 0.5, bevel: 0.2, shift: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float border = 1.0 - max(abs(uv.x), abs(uv.y));
    float angle = atan(uv.y, uv.x + 0.00001) / 6.2831853 + 0.5;
    float sector = angle * p_count + p_shift;
    float n = hash21(vec2(mod(floor(sector), p_count), PLAY * 23.0));
    float reach = p_reach * (0.33 + 0.67 * n * n);
    float along = border / max(0.001, reach);
    float side = fract(sector) - 0.5 + (n - 0.5) * 0.18;
    float blade = p_width * (1.0 - along) * (0.32 + 0.16 * n);
    float d = (abs(side) - blade) * 5.0 / p_count;
    float bevel = smoothstep(-0.035, 0.035, side - blade * (1.0 - p_bevel - 0.22 * (1.0 - EDGE)));
    vec3 body = mix(c0, c1, smoothstep(0.0, 0.84, along));
    return vec4(mix(body, c2, bevel * (0.48 + 0.38 * EDGE)), fillw(d, 0.09) * (1.0 - smoothstep(0.91, 1.0, along)));
  }`,
});
