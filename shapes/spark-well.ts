import { defineShape } from '../core/define.ts';

// A chipped lip seen obliquely. The inner ellipse sits lower than the mouth,
// leaving a lit strip of the far wall visible behind the sparks.
export const sparkWell = defineShape({
  name: 'spark-well',
  about: 'An uneven opening with a dark recessed floor and a hot bevel.',
  params: { rim: 0.14, heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x + 0.0001);
    float chip = 0.035 * sin(7.0*a + PLAY*6.0) + 0.023 * sin(13.0*a + 1.5);
    float d = length(uv) - 0.86 + chip;
    float bore = d + p_rim;
    float floorEdge = length(uv + vec2(0.0, 0.23)) - 0.86 + p_rim + chip;
    float facet = floor(3.0 + 2.5*sin(4.0*a + 0.7) + 0.5*sin(9.0*a));
    vec3 lip = mix(c1, c0, 0.06 + 0.12*facet);
    lip = mix(lip, c2, fillw(abs(bore - 0.038) - 0.04, 0.08) * (0.65 + 0.35*p_heat));
    vec3 wall = mix(c1, c0, p_heat * (0.18 + 0.05*facet));
    vec3 pit = mix(wall, c1 * 0.075, fillw(floorEdge, 0.18));
    vec3 paint = mix(lip, pit, fillw(bore, 0.12));
    return vec4(inked(paint, d), fillw(d, 0.32));
  }`,
});
