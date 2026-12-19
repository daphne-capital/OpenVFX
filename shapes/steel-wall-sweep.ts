import { defineShape } from '../core/define.ts';

// Keep the sheet joints, bolt seats and reflected edges registered across all three passes.
export const steelWallSweep = defineShape({
  name: 'steel-wall-sweep',
  about: 'A brushed bulkhead with a projected band broken by folded seams and countersunk fasteners.',
  params: { pass: 0, panels: 4, breadth: 0.15, center: 0, turn: 0, polish: 1, grain: 0, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 edge = abs(uv) - vec2(0.94, 0.84);
    float wall = max(max(edge.x, edge.y), edge.x + edge.y + 0.055);
    float mask = fillw(wall, 0.16);
    float pitch = 1.88 / p_panels;
    float column = (uv.x + 0.94) / pitch;
    float x = (fract(column) - 0.5) * pitch;
    float key = hash21(vec2(floor(column), p_grain));
    float joinY = -0.26 + 0.08 * p_grain;
    float joint = min(0.5 * pitch - abs(x), abs(uv.y - joinY));
    float groove = min(joint, -wall);
    float bevel = 1.0 - smoothstep(0.009, 0.034, groove);
    float gap = 1.0 - smoothstep(0.003, 0.011, groove);
    float side = joint < abs(uv.y - joinY) ? -x : uv.y - joinY;
    float lip = bevel * step(0.0, side);

    // A pair of fasteners at each fold. The seat stays dark even at peak reflection.
    float row = uv.y - joinY - 0.076;
    float outer = uv.y - (uv.y < 0.0 ? -0.754 : 0.754);
    vec2 pin = vec2(abs(x) - 0.5 * pitch + 0.066, abs(row) < abs(outer) ? row : outer);
    float r = length(pin);
    float seat = fillw(r - 0.038, 0.042);
    float stud = fillw(r - 0.028, 0.029);
    float cap = stud * smoothstep(-0.012, 0.015, pin.y - pin.x * 0.6);
    float grooves = hash21(vec2(floor(uv.y * 245.0), floor(column) + p_grain));
    float bend = x / pitch + 0.13 * uv.y + 0.24 * (key - 0.5);
    float shine = exp(-30.0 * (bend + 0.16) * (bend + 0.16));
    float metal = 0.24 + key * 0.14 + 0.08 * uv.y + 0.065 * (grooves - 0.5);
    metal += p_polish * (0.24 * shine + 0.08 * cos(14.0 * bend));
    metal = mix(metal, 0.10 + 0.87 * lip, bevel);
    metal = mix(metal, 0.06, max(gap, seat)) + 0.16 * stud + 0.68 * cap;
    if (p_pass < 0.5) {
      float ridge = smoothstep(0.24, 0.61, shine);
      vec3 steel = mix(c0, c2, ridge);
      steel = mix(steel, c1, max(lip, cap));
      float finish = 0.44 + 0.56 * metal;
      finish *= 1.0 - 0.86 * max(gap, seat - stud);
      finish *= 1.0 - 0.52 * smoothstep(0.19, 0.45, bend);
      return vec4(inked(steel * finish, wall), mask);
    }

    vec2 normal = vec2(sin(p_turn), cos(p_turn));
    float d = dot(uv, normal) - p_center - p_skew * uv.x;
    d += (key - 0.5) * 0.038 + bevel * 0.024 * sign(side);
    float t = d / p_breadth;
    float response = (1.0 - 0.90 * gap) * (1.0 - 0.85 * seat + 0.80 * cap);
    if (p_pass < 1.5) {
      float body = fillw(abs(d) - p_breadth, 0.52 * p_breadth);
      float feather = EDGE > 0.2 ? 0.46 * exp(-0.80 * t * t) : 0.0;
      vec3 band = mix(c1, c0, smoothstep(-0.65, 0.16, t));
      band = mix(band, c2, 0.4 * shine + 0.5 * smoothstep(0.42, 0.96, t));
      float flux = 0.58 + 0.31 * p_polish * shine + 0.13 * grooves + 0.17 * lip;
      float transmission = mix(1.0, 0.65 + 0.66 * metal, abs(sin(p_turn)));
      return vec4(band * flux * transmission, mask * max(body, feather) * response);
    }
    float line = stroke(d - 0.55 * p_breadth, 0.23 * p_breadth);
    float flare = fillw(abs(d) - p_breadth * 1.28, 0.09) * max(lip, cap);
    float ribbon = line * (EDGE > 0.2 ? 0.50 + 0.50 * shine : 1.0);
    return vec4(mix(c0, c1, clamp(shine + flare, 0.0, 1.0)), mask * response * max(ribbon, flare));
  }`,
});
