import { defineShape } from '../core/define.ts';

export const clothEdge = defineShape({
  name: 'cloth-edge',
  about: 'A mitred silk band with alternating pleats and a stitched roll at its loose edge.',
  params: { depth: 0.32, folds: 5, curl: 0.09, phase: 0, motion: 1, retreat: 0, fringe: 0.03, loose: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = 0.92 - uv.y;
  float wave = x * 3.14159 * p_folds + p_phase + 0.9 * sin(4.0*x - U*4.0*p_motion) - U*3.6*p_motion;
  float pleat = sin(wave) * 0.78 + sin(wave*2.0+1.4) * 0.22;
  float scallop = cos(x*5.0 + p_phase + p_motion*U*4.0);
  float roll = p_curl * (0.82 + 0.18 * scallop);
  float remaining = p_depth * (1.0 - p_retreat + 0.16*scallop + 0.09*pleat);
  float warp = y + 0.018 * pleat;
  float edge = remaining - warp;
  float fibre = p_fringe * (0.55 + 0.45 * sin(x*114.0+sin(31.0*x))) * smoothstep(0.0,0.1,remaining);
  float side = uv.y+0.026 + p_loose * (0.06 * scallop + 0.24 * warp);
  float d = max(max(-warp, -edge-fibre), abs(x)-side);
  float lightness = 0.54+0.43*pleat;
  vec3 silk = mix(c1, c0, lightness);
  silk *= 0.79 + 0.2*smoothstep(-0.6, 0.7, pleat);
  silk *= 1.0-0.42*halo(abs(edge-roll),0.05);
  float turn = clamp(edge / roll, 0.0, 1.0);
  vec3 hem = mix(c2, c0, 0.24*lightness) * (0.48 + 0.52*sin(3.14159*turn));
  vec3 fabric = mix(silk, hem, fillw(edge-roll,0.065));
  float stitch = max(abs(warp-0.04)-0.009,abs(fract(x*15.0)-0.5)*0.066-0.022);
  fabric = mix(fabric, c2, fillw(stitch, 0.02));
  return vec4(inked(fabric,d*2.0),fillw(d,0.13));
}`,
});
