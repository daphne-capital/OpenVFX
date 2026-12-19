import { defineShape } from '../core/define.ts';

/** Poured wax around a circular die. The raised lip follows the pour, not the die. */
export const clayWax = defineShape({
  name: 'clay-wax',
  about: 'A hand-poured wax puddle with a rolled lip, pressed groove and moving pressure ridge.',
  params: { phase: 0, flow: 1, rim: 0.64, pressure: 0, polish: 0, collar: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1., 1.13);
  float a = atan(q.y, q.x + 0.00001);
  float r = length(q);
  float offset = 0.034*sin(5.*a+p_phase) + 0.029*sin(8.*a-1.6*p_phase) + 0.014*cos(13.*a+p_phase);
  float d = r - 0.823 - p_flow*offset - p_pressure*0.025;
  float lightSide = dot(q, vec2(-0.55,0.83));
  float bevel = smoothstep(-0.18,-0.078,d) * (1.-smoothstep(-0.078,-0.023,d));
  float level = 0.49 + 0.34*lightSide + 0.22*bevel - 0.46*smoothstep(-0.064,-0.018,d);
  float die = r - p_rim;
  level -= 0.58*fillw(abs(die)-0.024,0.12);
  level += 0.25*fillw(abs(die+0.043)-0.011,0.08);
  level += 0.055*(vnoise(q*18.+p_phase)-0.5);
  float channel = fillw(abs(die)-0.027,0.1);
  float depth = 0.27*channel + 0.25*smoothstep(-0.081,-0.02,d) + 0.09*(1.-lightSide);
  vec3 wax = mix(c1,c0,clamp(level,0.,1.)) * (1.-depth);
  float ridge = fillw(abs(d+0.093)-0.034,0.12) * smoothstep(0.07,0.66,lightSide+0.18*sin(12.*a));
  float glint = fillw(abs(die-0.04)-0.012,0.08)*smoothstep(0.18,0.56,-lightSide);
  float shine = 1.-smoothstep(0.0,0.21,abs(q.x-0.36*q.y-p_polish));
  if (p_collar > 0.5) {
    float lip = max(d, 0.024-die);
    vec3 rolled = mix(c1,c0,clamp(0.81+0.22*lightSide-depth,0.,1.));
    rolled = mix(rolled,c2,clamp(0.73*ridge+0.47*glint+0.18*shine,0.,1.));
    return vec4(inked(rolled,lip*2.),fillw(lip,0.11));
  }
  float ripple = fillw(abs(r-0.37-0.32*(1.-p_pressure))-0.018,0.1)*p_pressure;
  vec2 etch = vec2(abs(q.x),abs(q.y)-p_rim*0.73);
  float gem = fillw(abs(etch.x)+abs(etch.y)*1.42-0.071,0.12);
  float dash = fillw(abs(etch.y)+0.14*abs(etch.x-0.18)-0.015,0.08);
  float trim = max(gem,dash);
  wax = mix(wax,c2,clamp(0.83*ridge+0.54*glint+0.56*ripple+0.19*shine+trim*0.82,0.,1.));
  return vec4(inked(wax,d),fillw(d,0.24));
}`,
});
