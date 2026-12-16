import { defineShape } from '../core/define.ts';

export const settledSnow = defineShape({
  name: 'settled-snow',
  about: 'A soft bank with a rounded crown, windward shoulder and buried strata.',
  params: { lean: 0, crust: 0.35, rounding: 0.5, height: 0.68 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.86;
  float foot = -0.8 + 0.14*x*x;
  float arch = 1.0 - pow(abs(x)*1.08, 4.0);
  float crest = exp(-5.0*(x-p_lean)*(x-p_lean));
  float ridge = 0.5 + 0.5*cos(11.0*x + 1.8 + PLAY);
  float h = arch * (0.89 + 0.56*crest + p_rounding*0.34*ridge);
  float y = uv.y / max(0.001, p_height) - foot;
  float d = p_height * max(-y, y-h);
  float face = y - h*(1.0-p_crust) + 0.09*cos(10.0*x + PLAY);
  float bed = y - 0.29*h + 0.08*sin(8.0*x);
  vec3 snow = mix(c1, c0, smoothstep(-0.05, 0.06, bed));
  snow = mix(snow, c2, smoothstep(-0.035, 0.04, face));
  return vec4(inked(snow, d), fillw(d, 0.22) * smoothstep(0.0, 0.08, p_height));
}`,
});
