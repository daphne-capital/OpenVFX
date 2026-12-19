import { defineShape } from '../core/define.ts';

export const creaseMirror = defineShape({
  name: 'crease-mirror',
  about: 'A silvered oval with a bevel, reflected strips of sky and a moving caustic.',
  params: { rim: 0.1, shift: 0, ripple: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.93;
  float edge = d + p_rim;
  float a = uv.x * 0.72 + uv.y * 0.62;
  float wave = sin(23.0*r - 9.0*U) * p_ripple * (1.0-r);
  float x = uv.x - uv.y*0.58 + p_shift + wave;
  float streak = fillw(abs(x+0.44)-0.115,0.14) + fillw(abs(x+0.19)-0.035,0.04);
  vec3 pane = mix(c0,c1,0.12+0.32*smoothstep(-0.8,0.9,a)+0.17*wave) * (0.28+0.42*r*r);
  pane = mix(pane,c2,0.48*streak + 0.12*smoothstep(0.05,0.75,-a));
  vec3 bevel = mix(c1,c2,smoothstep(-0.6,0.65,sin(a*7.0+0.6)));
  bevel = mix(bevel,c0,0.72*fillw(abs(edge-p_rim*0.32)-0.012,0.02));
  vec3 glass = mix(bevel,pane,fillw(edge,0.05));
  return vec4(inked(glass,2.3*d),fillw(d,0.22));
}`,
});

// Distance from the nose increases towards the two wing tips. The cut advances
// through these coordinates, leaving the part beyond the glass invisible.
export const pleatedWing = defineShape({
  name: 'pleated-wing',
  about: 'Two swept paper wings, a tucked keel and a moving cut at the mirror plane.',
  params: { cut: 0, tuck: 0.3, flash: 0, line: 0.04, shine: 0, facing: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float q = 0.5*(1.0+p_cut) - uv.x*p_facing*(1.0-0.88*p_cut)/1.8;
  float y = uv.y + 0.16*q;
  float h = abs(y);
  float slope = 0.74;
  float wing = max(h-slope*q, q-0.74-0.26*h/slope);
  float keel = max(max(y,-y-p_tuck*q),q-0.60+0.89*y);
  float d = max(min(wing,keel),p_cut-q);
  float ridge = min(abs(y),abs(y+p_tuck*q));
  float outer = min(abs(y-0.36*q),abs(y+0.53*q));
  float seam = min(ridge,outer);
  float band = exp(-16.0*(q-p_flash)*(q-p_flash));
  if (p_shine > 0.5) {
    float w = max(PIXEL*0.52,p_line*(0.38+0.96*band));
    float cut = max(d-0.012,seam-w);
    float bloom = halo(max(0.0,seam-w),w*3.1)*fillw(d,0.08)*EDGE;
    vec3 light = mix(c0,c1,band);
    light = mix(light,c2,0.86*band*fillw(seam-0.36*w,0.015));
    return vec4(light,max(fillw(cut,0.035),0.74*bloom));
  }
  vec3 paper = mix(c0,c1,0.16+0.66*smoothstep(-0.05,0.7,y+0.16*q));
  paper = mix(paper,c2,0.6*fillw(0.36*q-y,0.05));
  paper = mix(paper,c1,0.65*fillw(y+0.53*q,0.04));
  paper = mix(paper,c0*0.54,fillw(keel,0.055));
  paper *= 0.76+0.24*smoothstep(0.0,0.18,seam);
  return vec4(inked(paper,1.8*d),fillw(d,0.10));
}`,
});

export const creaseStar = defineShape({
  name: 'crease-star',
  about: 'A fine four-point reflection with a bright heart.', params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float d = (sqrt(v.x)+sqrt(v.y))-0.91;
  return vec4(mix(c0,c1,fillw(length(v)-0.155,0.2)),max(fillw(d,0.2),EDGE*halo(length(v),0.54)));
}`,
});
