import { defineShape } from '../core/define.ts';

/** All four passes share the same roof coordinates. The moving light can also play over game art. */
export const copperSpire = defineShape({
  name: 'copper-spire',
  about: 'Standing seam roof with a swept eave, a low sun and a diagonal line of first light.',
  params: { layer: 0, span: 0.51, day: 0, radius: 0.35, slant: 0.32, courses: 7, shine: 0.08, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float day = p_day;
  float travel = 1.64 + p_span*p_slant + p_shine;
  float edge = 0.84 - day * travel - p_slant * x;
  if (p_layer < 0.5) {
    vec2 q = uv - vec2(-0.39, -0.28 + day * 0.72);
    float sun = length(q) - p_radius;
    float slit = abs(mod(q.y + 0.04, 0.095) - 0.0475) - 0.012;
    float horizon = max(-q.y - p_radius * 0.82, min(-slit, -0.02 - q.y));
    float d = max(sun, horizon);
    vec3 dawn = mix(c0, c1, smoothstep(-p_radius, p_radius, q.y));
    return vec4(inked(dawn, 2.4*d), max(fillw(d, 0.14), EDGE*0.34*halo(max(0.0,d),0.11)));
  }
  vec2 tip = uv - vec2(0.0, 0.73);
  if (p_layer > 2.5) {
    vec2 r = abs(tip);
    float d = min(r.x + 0.13*r.y, r.y + 0.09*r.x) - 0.025*p_shine;
    float star = max(d, length(r) - 0.226*p_shine);
    return vec4(mix(c0,c1,smoothstep(0.0,0.19,length(r))), max(fillw(star,0.06),EDGE*halo(length(r),0.14*p_shine)));
  }
  float ax = abs(x);
  float t = clamp((0.65-y)/1.15,0.0,1.0);
  float w = p_span * (0.048 + t*(0.67 + 0.282*t*t*t));
  float eave = -0.55 + ax*0.16;
  float roof = max(ax-w, max(y-0.65,eave-y));
  float rim = max(ax-p_span*1.045,abs(y-eave)-0.031);
  float tower = max(ax-p_span*0.77, max(y+0.46,-0.75-y));
  float pole = max(ax-0.016,abs(y-0.70)-0.158);
  float orb = length(tip)-0.061;
  float collar = max(ax-0.078,abs(y-0.608)-0.025);
  float d = min(min(roof,rim),min(tower,min(collar,min(pole,orb))));
  float face = x/max(w,0.001);
  float panel = floor(face*2.0+0.5);
  float seam = abs(fract(face*2.0+0.5)-0.5)*w;
  float joint = abs(fract(t*p_courses+0.13*panel+p_phase)-0.5);
  float rib = 1.0-smoothstep(0.009,0.024,seam);
  float spec = exp(-42.0*(face+0.33)*(face+0.33));
  float lap = 1.0-smoothstep(0.025,0.09,joint);
  float value = clamp(0.62-0.27*panel+0.19*spec-0.28*rib-0.23*lap,0.0,1.0);
  if (y < eave) {
    float bay = abs(fract(x/(p_span*0.36)+0.5)-0.5);
    value = 0.15 + 0.5*smoothstep(0.25,0.32,bay);
  }
  if (rim < 0.0 || collar < 0.0) value = 0.78 + 0.2*sign(y-eave);
  if (y > 0.65) value = 0.5 - 0.43*clamp(x/0.06,-1.0,1.0);
  if (p_layer < 1.5) {
    vec3 shade = mix(c0,c1,value*0.57)*(0.31+0.39*value);
    return vec4(inked(shade,d*2.4),fillw(d,0.12));
  }
  float band = 1.0-smoothstep(0.0,p_shine,abs(y-edge));
  float lit = max(d, edge-y);
  vec3 metal = mix(c1,c0,value)*(0.49+0.51*value);
  metal = mix(metal,c2,clamp(band*0.87+spec*0.31+rib*0.09,0.0,1.0));
  return vec4(inked(metal,d*2.4),fillw(lit,0.12));
}`,
});
