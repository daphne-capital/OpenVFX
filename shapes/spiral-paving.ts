import { defineShape } from '../core/index.ts';

// The joints and the light use the same coordinates, so the glints can follow
// the bevels without rotating the floor underneath the moving reflection.
export const spiralPaving = defineShape({
  name: 'spiral-paving',
  about: 'Curved courses of glazed tiles with a moving reflection broken at the joints.',
  params: {
    pass: 0, rows: 6, spokes: 16, twist: 1.6, gap: 0.009, slant: 0.32,
    beam: 0.33, travel: 0, reach: 0, flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float turn = atan(uv.y, uv.x + 0.00001) / 6.2831853 + 0.5;
    float phase = PLAY * 0.23;
    float a = (turn + r * p_twist / 6.2831853 + phase) * p_spokes;
    float sector = mod(floor(a), p_spokes);
    float row = (r - 0.105) * p_rows / 0.82;
    float unit = 0.82 / p_rows;
    float arc = r * 6.2831853 / p_spokes;
    float side = (0.5 - abs(fract(a) - 0.5)) * arc / sqrt(1.0 + r*r*p_twist*p_twist);
    float end = (0.5 - abs(fract(row) - 0.5)) * unit;
    float joint = min(side, end);
    float key = hash21(vec2(sector, floor(row)) + phase);
    float seam = min(p_gap, arc * 0.075);
    float d = max(r - 0.925, seam - joint);
    if (r < 0.105) d = r - 0.105 + seam;
    float tile = fillw(d, 0.04);
    float bevel = 1.0 - smoothstep(0.0, 0.019, -d);
    float lip = side < end ? 1.0 - step(0.5, fract(a)) : step(0.5, fract(row));
    float curl = mod(sector, 4.0);
    if (p_pass < 0.5) {
      vec3 enamel = mix(c1, c0, 0.04 + 0.09 * key + 0.8 * step(1.5, curl));
      if (curl < 0.5 || r < 0.105) enamel = mix(c2, c0, 0.08 + 0.12 * key);
      enamel *= 0.41 + 0.22 * key + bevel * (0.4 * lip - 0.16);
      return vec4(inked(enamel, r - 0.925), tile);
    }
    float axis = dot(uv, vec2(cos(p_slant), sin(p_slant)));
    float crossAxis = dot(uv, vec2(-sin(p_slant), cos(p_slant)));
    float offset = 0.024 * (key - 0.5) + 0.032 * sin(crossAxis * 6.0 + p_travel * 2.0);
    float ripple = sin(14.0 * crossAxis - 5.0 * p_travel + sin(crossAxis * 7.0));
    float x = axis - p_travel + offset + p_reach * 0.08 * ripple;
    float span = p_beam * (1.0 + 0.13 * sin(crossAxis * 4.0 - p_travel));
    float edge = max(x - span, -x - span - p_reach * (1.1 + p_travel));
    float shine = 1.0 - smoothstep(-span, 0.0, edge);
    if (p_pass < 1.5) {
      float mask = mix(shine, step(0.26, shine), p_flat);
      vec3 lit = mix(c0, c1, 0.22 + 0.33 * key);
      lit = mix(lit, c2, shine * (0.55 + 0.4 * key));
      lit *= 1.0 + (1.0 - p_flat) * (1.0 - p_reach) * shine * 0.68;
      return vec4(lit, tile * mask);
    }
    float ridge = abs(x - span * 0.37) - 0.017;
    float spark = max(bevel * lip * shine, fillw(ridge, 0.05) * step(0.38, key));
    return vec4(mix(c1, c0, shine), tile * mix(spark, step(0.32, spark), p_flat));
  }`,
});
