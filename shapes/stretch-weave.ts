import { defineShape } from '../core/define.ts';

export const stretchWeave = defineShape({
  name: 'stretch-weave',
  about: 'A bowed length of fabric with folding ridges, contrasting selvages and running stitches in cloth coordinates.',
  params: {
    phase: 0, bias: 0, sag: 0.44, depth: 0.34, border: 0.22, folds: 4, stitches: 18,
    endSlack: 1, midSlack: 1, roll: 0, layer: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.945;
  float bow = max(0.0, 1.0 - x*x);
  bow *= 1.0 + 0.36*(1.0-bow);
  float loose = mix(p_endSlack, p_midSlack, bow);
  float arc = p_sag * (0.38 - bow*p_midSlack);
  float halfH = p_depth * (0.69 + 0.31*loose + (0.105 - 0.27*loose)*x*x);
  float t = (uv.y - arc) / halfH;
  // Uneven gathers lean away from the centre and fan out towards the lower edge.
  float a = (x + 1.0)*3.141593*p_folds + p_phase + p_roll*1.8;
  a += 0.65*sin(x*4.0 + p_phase) + p_bias*t + 1.3*x*t*loose;
  float wave = sin(a) + 0.12*sin(2.0*a + 0.75);
  float ripple = loose*bow*halfH * min(1.0, 3.8/p_folds);
  float y = uv.y - arc - ripple*(0.14 - 0.038*clamp(t,-1.0,1.0))*wave;
  float edge = halfH - abs(y);
  float side = 0.945 - abs(uv.x) - loose*0.036*(1.0 - min(1.0,t*t));
  float d = -min(edge, side);
  float fan = abs(t - p_bias*x) - (0.14 + 0.53*bow);
  float strain = (1.0-loose)*smoothstep(0.07,0.92,abs(x));
  float crease = cos(a + 0.46*wave);
  float shade = 0.12 + 0.12*y/halfH + loose*0.42*crease;
  shade -= strain * 0.45 * (1.0-smoothstep(0.0,0.22,abs(fan)));
  float shine = smoothstep(0.52, 1.0, crease)*loose + strain*(1.0-smoothstep(0.0,0.18,abs(fan+0.16)));
  if (p_layer < 0.5) {
    vec3 dye = mix(c1, c0, clamp(0.62 + shade, 0.0, 1.0));
    dye = mix(dye, c2, 0.19*shine);
    return vec4(inked(dye, d*1.8), fillw(d, 0.16));
  }
  if (p_layer < 1.5) {
    float valley = abs(crease + 0.89) - 0.26*loose;
    float ridge = abs(crease - 0.91) - 0.13*loose;
    float fold = min(valley, ridge)*0.13;
    vec3 sheen = mix(c0, mix(c1,c2,0.55), step(0.0,crease));
    return vec4(sheen, fillw(max(d + 0.016, fold),0.055)*smoothstep(0.03,0.48,loose));
  }
  float seam = halfH*p_border;
  if (p_layer < 2.5) {
    float band = abs(edge - 0.88*seam) - 0.49*seam;
    vec3 trim = mix(c0, c1, clamp(-shade,0.0,0.54));
    return vec4(trim, fillw(max(band,0.014-side),0.07));
  }
  float along = fract((x+1.0)*0.5*p_stitches + p_bias) - 0.5;
  float line = abs(edge - 1.78*seam) - max(0.012,0.15*seam);
  float dash = (abs(along) - 0.29) * 1.89/p_stitches;
  return vec4(mix(c0,c1,0.34*loose*(1.0-crease)), fillw(max(max(line,dash),0.04-side),0.04));
}`,
});
