import { defineShape } from '../core/define.ts';

/** Fold the four sides onto one loom. The ends meet at a crossing under each clasp. */
export const braidedTrim = defineShape({
  name: 'braided-trim',
  about: 'Three cords loop over each other around an open square, catching a running gleam.',
  params: { turns: 3, span: 0.083, thread: 0.044, shine: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 side = abs(uv.y) >= abs(uv.x) ? uv * sign(uv.y) : vec2(-uv.y, uv.x) * sign(uv.x);
    float x = side.x / 0.76;
    float t = (x + 1.0) * 0.5;
    float phase = 6.2831853 * t * p_turns;
    float pulse = exp(-80.0 * (t - p_shine) * (t - p_shine));
    float front = -2.0;
    float d = 2.0;
    vec3 rgb = c0;
    for (int i = 0; i < 3; i++) {
      float angle = phase + float(i) * 2.0943951;
      // At alternate crossings each strand ducks below its neighbour.
      float z = sin(2.0 * angle);
      float slope = 4.13367 * p_turns * p_span * cos(angle);
      float v = (side.y - 0.76 - p_span * sin(angle)) * inversesqrt(1.0 + slope*slope);
      float w = p_thread * (0.88 + 0.12*z);
      float sd = abs(v) - w;
      float priority = z - max(sd, 0.0) * 500.0;
      if (priority > front) {
        front = priority;
        vec3 dye = i == 0 ? c0 : (i == 1 ? c1 : c2);
        float ridge = max(0.0, 1.0 - abs(v / w - 0.29) * 2.8);
        rgb = dye * (0.75 + 0.23*z + ridge*0.35 + pulse*0.6);
        rgb = inked(rgb, sd * 5.0);
      }
      d = min(d, sd);
    }
    d = max(d, (abs(x) - min(1.04, p_open)) * 0.76 + abs(side.y - 0.76) * 0.72);
    return vec4(rgb, fillw(d, p_thread));
  }`,
});

export const braidClasp = defineShape({
  name: 'braid-clasp',
  about: 'A lozenge with a cut stone inside a raised rim.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float d = abs(uv.x) + abs(uv.y);
    vec3 face = uv.y > abs(uv.x) ? c2 : (uv.x < 0.0 ? c0 : c1);
    vec3 metal = d < 0.55 ? face : (d < 0.69 ? c1 * 0.56 : c0);
    return vec4(inked(metal, d-0.92), fillw(d-0.92, 0.6));
  }`,
});

export const braidGlint = defineShape({
  name: 'braid-glint',
  about: 'A sharp four-point reflection with a little pool of light.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float d = a.x + a.y + 7.0*a.x*a.y - 0.94;
    float light = EDGE * 0.62 * halo(length(uv), 0.77);
    return vec4(inked(mix(c0,c1,smoothstep(0.05,0.88,length(uv))),d), max(fill(d),light));
  }`,
});
