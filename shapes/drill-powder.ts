import { defineShape } from '../core/index.ts';

// Sample the powder on the wall rather than in polar coordinates so the grit
// stays put while the front advances. The coarse lobes turn with the bit.
export const drillPowder = defineShape({
  name: 'drill-powder',
  about: 'A bank of loose powder with a broken chalky lip and a scoured inner edge.',
  params: { radius: 0.55, width: 0.18, turn: 0, breakup: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    vec2 ray = uv / max(r, 0.04);
    float sn = sin(p_turn), cs = cos(p_turn);
    vec2 flow = vec2(cs * ray.x - sn * ray.y, sn * ray.x + cs * ray.y);
    vec2 offset = vec2(17.0 * PLAY, 7.0 * PLAY);
    float clump = vnoise(4.2 * flow + offset);
    float grit = vnoise(uv * 35.0 + offset);
    float grain = vnoise(uv * 14.0 + offset);
    float relief = 0.56 * clump + 0.29 * grain + 0.15 * grit;
    float bank = p_width * (0.52 + p_breakup * (relief - 0.48) * 1.8);
    float mid = p_radius + p_width * (clump - 0.5) * 0.56;
    float erosion = smoothstep(0.43, 0.91, U) * (1.0 - relief) * 0.15;
    float d = abs(r - mid) - bank + erosion;
    float ridge = (r - mid) / max(0.001, p_width) + (grain - 0.5) * 0.68;
    vec3 paint = mix(c1, c0, smoothstep(-0.32, 0.04, ridge));
    paint = mix(paint, c2, smoothstep(0.10, 0.42, ridge + 0.23 * (grit - 0.5)));
    return vec4(inked(paint, d * 2.4), fillw(d, 0.18));
  }`,
});
