import { defineShape } from '../core/index.ts';

// A short section of polished stock seen slightly from above. The broad reflection
// bends over the chamfer and breaks at the two countersunk fasteners.
export const chilledPlate = defineShape({
  name: 'chilled-plate',
  about: 'Brushed metal with a rolled lip and a pair of slotted fasteners.',
  params: { depth: 0.18, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y / p_depth;
    float x = abs(uv.x);
    float edge = max(x + 0.055 * max(y, 0.0) - 0.93, abs(y) * p_depth - 0.80 * p_depth);
    edge = max(edge, x + abs(uv.y) - 0.89 - 0.80 * p_depth);
    float band = uv.x - uv.y * 0.78 - p_sweep;
    float gleam = 0.5 + 0.5 * cos(band * 9.0 + 0.4);
    float brush = vnoise(vec2(uv.x * 4.0, uv.y * 230.0 + 35.0));
    vec3 metal = mix(c1, c0, 0.20 + 0.38 * gleam + 0.19 * brush);
    metal = mix(metal, c2, 0.63 * smoothstep(0.77, 1.0, gleam));
    vec3 side = mix(c1, c0, 0.07 + 0.28 * gleam) * 0.63;
    metal = mix(side, metal, smoothstep(-0.21, -0.17, y));
    metal = mix(metal, c2, stroke(uv.y + 0.19 * p_depth, 0.017));
    metal = mix(metal, c0, 0.65 * stroke(uv.y - 0.71 * p_depth, 0.009));
    vec2 rivet = vec2(x - 0.783, (uv.y - 0.24 * p_depth) * 1.4);
    float d = length(rivet);
    vec3 screw = mix(c1, c2, smoothstep(-0.04, 0.04, rivet.y - rivet.x));
    screw = mix(screw, c1 * 0.45, stroke(rivet.y + 0.44 * rivet.x, 0.012));
    metal = mix(metal, c1 * 0.38, fillw(d - 0.054, 0.06));
    metal = mix(metal, screw, fillw(d - 0.039, 0.05));
    return vec4(inked(metal, edge), fillw(edge, 0.12));
  }`,
});
