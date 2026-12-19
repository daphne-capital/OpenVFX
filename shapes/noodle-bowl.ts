import { defineShape } from '../core/define.ts';

/** A cutaway in the rim lets the noodle coils sit above a shallow bed. */
export const noodleBowl = defineShape({
  name: 'noodle-bowl',
  about: 'Glazed serving bowl with a rolled lip, painted foot and recessed noodle bed.',
  params: { depth: 0.44 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / 0.94;
    float y = uv.y - 0.08;
    float lip = length(vec2(x, y / p_depth));
    float wall = length(vec2(x, y / 0.95)) - 1.0;
    float foot = max(abs(x) - 0.405, abs(y + 0.889) - 0.077);
    float d = min(max(wall, y), (lip - 1.0) * p_depth);
    d = min(d, foot);
    float lightSide = clamp(0.66 - 0.48*x - 0.36*x*x + 0.24*y, 0.0, 1.0);
    vec3 glaze = mix(c0, c1, lightSide);
    float band = y + p_depth * sqrt(max(0.0, 1.0 - x*x));
    glaze = mix(glaze, c2, 0.96 * stroke(band + 0.125, 0.098));
    glaze = mix(glaze, c1, 0.63 * stroke(band + 0.172, 0.018));
    if (y < -0.862) glaze = mix(c0, c1, 0.28 + 0.15*x);
    vec3 lipColor = mix(c0, c1, clamp(0.76 - 0.28*x + 0.35*y, 0.0, 1.0));
    glaze = mix(glaze, lipColor, fillw((lip-1.0)*p_depth, 0.065));
    vec3 bed = mix(c0, c2, 0.34) * (0.57 - 0.26 * smoothstep(0.46, 0.97, lip));
    glaze = mix(glaze, bed, fillw((lip-0.91)*p_depth, 0.035));
    return vec4(inked(glaze, d), fillw(d, 0.18));
  }`,
});
