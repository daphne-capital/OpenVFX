import { defineShape } from '../core/define.ts';

/** A rippled blade in the vertical plane, with a folded face and a reflective cut edge. */
export const kelpBlade = defineShape({
  name: 'silver-kelp-blade',
  about: 'A rooted kelp blade whose fluted edges turn in the current and catch a travelling glint.',
  params: {
    span: 2, height: 3, length: 1, root: 0, lean: 0, width: 0.16, rim: 0.025,
    bend: 0.3, curl: 0.12, phase: 0, tide: 0, open: 1, natural: 1, fold: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float growth = max(0.0001, p_open);
  float y = (0.5 + 0.56 * uv.y) / (growth * p_length);
  float s = clamp(y, 0.0, 1.0);
  float wave = p_phase + 9.3*s - p_tide;
  float current = sin(p_tide - 3.4*s + 0.28*p_phase);
  float axis = p_root + p_lean * s * (1.58 - 0.58*s)
             + p_bend * s*s * current + p_curl * sin(wave) * s * (1.8 - 0.8*s);
  float x = uv.x * p_span / growth - axis;
  float turn = sin(1.37*(p_phase + 9.3*s) - p_tide + p_fold);
  float blade = pow(max(0.0, sin(3.141593*s)), 0.64) * (0.54 + 0.82*s);
  float fringe = sin(29.0*s + p_phase - p_tide) + 0.45*sin(47.0*s + p_fold);
  float w = p_width * (0.17*(1.0-s) + blade * (0.84 + 0.19*turn + 0.095*fringe));
  float d = max(abs(x) - w, max(-y, y-1.0) * p_height * p_length);
  float edge = max(1.48 * p_rim * (1.0 + 0.23*turn), 0.96*PIXEL*p_height*0.56);
  float across = x / max(w, 0.001);
  float vein = abs(x - 0.38 * turn * w);
  float fold = smoothstep(-0.12, 0.08, across - 0.38*turn);
  float rib = fillw(vein - 0.012*blade, 0.014);
  float shine = pow(max(0.0, cos(13.0*s - p_tide*2.0 + p_phase + across*0.65)), 7.0);
  vec3 face = mix(c1, c0, 0.16 + 0.62*fold + 0.21*rib);
  face *= mix(1.0, 0.09 + 0.12*fold + 0.24*rib + 0.055*shine, p_natural);
  float value = max(max(c2.r, c2.g), c2.b);
  vec3 silver = mix(c2, vec3(value), 0.91*p_natural) * (0.71 + 0.13*turn + 0.32*shine);
  // Centre part of the rim outside the silhouette so a curled tip keeps a continuous edge.
  float border = smoothstep(-0.94*edge, -0.52*edge, d);
  vec3 paint = mix(face, silver, border);
  float coverage = fillw((d - 0.49*edge) * growth, 0.024);
  return vec4(paint, coverage * step(0.004, p_open));
}`,
});
