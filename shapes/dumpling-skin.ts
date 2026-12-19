import { defineShape } from '../core/define.ts';

/** A hand-rolled round in three-quarter view. The bend travels from the leading edge to the heel. */
export const dumplingSkin = defineShape({
  name: 'dumpling-skin',
  about: 'A flour-dusted dough round with a soft bevel and a flexing overhang.',
  params: { phase: 0, bend: 0, hinge: 0, depth: 0.42, lip: 0.055, loose: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / 0.91;
    float shoulder = smoothstep(p_hinge - 0.42, p_hinge + 0.42, x);
    float roll = 4.0 * shoulder * (1.0 - shoulder);
    float sag = p_bend * (shoulder - 0.5 - 0.16 * roll);
    float y = uv.y + sag + 0.014 * sin(7.0*x + p_phase) + 0.008 * sin(15.0*x - p_phase);
    vec2 q = vec2(x, y / p_depth);
    float rough = 0.024 * sin(q.x*6.0 + q.y*3.0 + p_phase) * cos(5.0*q.y - p_phase)
                + 0.014 * sin(11.0*q.y - 8.0*q.x + p_phase);
    float face = (length(q) - 1.0 - rough) * p_depth;
    float edge = (length(vec2(x, (y + p_lip) / p_depth)) - 1.0 - rough) * p_depth;
    float d = min(face, edge);
    float grain = vnoise(q*7.0 + vec2(p_phase, 4.2));
    float flour = smoothstep(0.72, 0.86, vnoise(q*26.0 + p_phase));
    float lightness = 0.54 + 0.13*q.y - 0.08*x + 0.23*grain + 0.14*flour;
    lightness += p_loose * (0.08 - p_bend * (0.62 * shoulder - 0.48*roll));
    vec3 dough = mix(c1, c0, clamp(lightness, 0.0, 1.0));
    float rim = smoothstep(-0.075, -0.025, face);
    dough = mix(dough, c1, rim * (0.54 + 0.22*q.x));
    vec3 crust = mix(c2, c1, 0.18 + 0.28 * grain - 0.12 * q.x);
    vec3 col = mix(crust, dough, fillw(face, 0.22));
    return vec4(inked(col, d * 1.85), fillw(d, 0.32));
  }`,
});
