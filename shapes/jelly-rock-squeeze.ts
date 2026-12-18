import { defineShape } from '../core/define.ts';

// The mantle is behind the boulder. The two gripping lobes pass in front of it.
export const jellyMantle = defineShape({
  name: 'jelly-mantle',
  about: 'A glossy bell with trapped air, round eyes and a strained squint.',
  params: { grip: 0, breadth: 1, eyes: 1, tilt: 0, clarity: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
  float g = p_grip;
  vec2 q = uv - vec2(p_tilt * (uv.y + 0.25), 0.29 - 0.105*g);
  q.x /= p_breadth * (1.0 + 0.14*g - 0.26*q.y);
  q.y /= 1.0 - 0.12*g;
  float d = (length(q / vec2(0.565, 0.59)) - 1.0)*0.56;
  float edge = smoothstep(-0.15, -0.01, d);
  float shine = fillw(abs(d+0.067)-0.019,0.15)*smoothstep(0.33,0.4,q.y-0.46*q.x);
  shine = max(shine,fillw(length(q-vec2(-0.463,0.17))-0.032,0.1));
  vec2 air = q - vec2(0.344,0.288);
  float bubbles = max(stroke(length(air)-0.046,0.013),stroke(length(air+vec2(0.112,-0.069))-0.024,0.012));
  vec3 col = mix(c1,c0,0.32+0.62*smoothstep(-0.36,0.5,q.y));
  col = mix(col,c2,max(max(shine,bubbles),edge*0.64));
  float opacity = EDGE > 0.2 ? mix(p_clarity,1.0,max(max(shine,bubbles),edge)) : 1.0;
  float lift = 0.048 + 0.094*g;
  vec2 f = vec2(abs(q.x)-0.175, q.y-0.101-lift) / p_eyes;
  float openEye = (length(f / vec2(0.077,0.108))-1.0)*0.077;
  float shutEye = abs(abs(f.y) - 0.49*f.x - 0.026)-0.024;
  float eye = fillw(mix(openEye,max(shutEye,abs(f.x)-0.084),smoothstep(0.36,0.78,g)),0.15);
  float pupil = fillw(length(f-vec2(-0.009,-0.016))-0.053,0.12);
  float fleck = fillw(length(f-vec2(-0.021,0.009))-0.018,0.05);
  vec3 gaze = mix(c2,c1*0.18,max(pupil,smoothstep(0.36,0.7,g)));
  gaze = mix(gaze,c2,fleck*(1.0-smoothstep(0.22,0.51,g)));
  float mouth = fillw(max(abs(q.y-lift+(3.8*g-2.0)*q.x*q.x)-0.019,abs(q.x)-0.066),0.1);
  col = mix(mix(col,gaze,eye),c1*0.18,mouth);
  return vec4(inked(col,d*1.7),fillw(d,0.46)*max(opacity,max(eye,mouth)));
}`,
});

export const heldBoulder = defineShape({
  name: 'held-boulder',
  about: 'Angular stone with a light-catching upper plane and a seam under pressure.',
  params: { grip: 0, rock: 1, cut: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 r = (uv + vec2(0.0,0.269 - 0.043*p_grip)) / p_rock;
  r.x += (p_cut+0.046*p_grip)*r.y;
  float d = max(max(abs(r.x+0.04*r.y)-0.539,abs(r.y-0.057*r.x)-0.445),
                max(abs(0.83*r.x+0.64*r.y)-0.538, abs(0.67*r.x-0.83*r.y)-0.485));
  float ridge = r.y - 0.23 + abs(r.x+0.15)*0.26;
  float side = smoothstep(0.0,0.012,r.x-0.201-0.34*r.y);
  float foot = smoothstep(0.0,0.01,-r.y-0.261+abs(r.x-0.074)*0.29);
  vec3 col = mix(c0,c1,0.17+0.16*step(r.x*0.84,r.y));
  col = mix(col,c0*0.66,side);
  col = mix(col,c0*0.39,foot);
  col = mix(col,mix(c1,c2,0.29),smoothstep(-0.01,0.0,ridge));
  col *= 0.87+0.13*vnoise(r*23.0+PLAY);
  float x = r.x + 0.033 + 0.64*abs(r.y-0.105) - 1.18*abs(r.y+0.026) + 0.52*abs(r.y+0.14);
  float split = fillw(abs(x)-0.009-0.011*p_grip,0.09)*smoothstep(0.43-0.67*p_grip,0.48-0.67*p_grip,r.y);
  col = mix(col,c2,split);
  return vec4(inked(col,d*1.6),fillw(d,0.28));
}`,
});

export const jellyGrip = defineShape({
  name: 'jelly-grip',
  about: 'Two curved translucent arms curl over the near face of the stone.',
  params: { grip: 0, rock: 1, thickness: 1, clarity: 0.45 },
  glsl: `float lobe(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 ab = b-a;
  float h = clamp(dot(p-a,ab)/dot(ab,ab),0.0,1.0);
  return length(p-a-h*ab) - mix(ra,rb,h);
}
float weld(float a, float b) {
  float h = max(0.052-abs(a-b),0.0);
  return min(a,b)-h*h/0.208;
}
vec4 shape(vec2 uv) {
  float g = p_grip;
  vec2 p = vec2(abs(uv.x),uv.y+0.269-0.043*g);
  vec2 shoulder = vec2(0.392,0.533);
  vec2 elbow = vec2(0.541*p_rock+0.127-0.156*g,0.074-0.052*g);
  vec2 tip = vec2((0.49-0.329*g)*p_rock,-0.178+0.116*g);
  float w = p_thickness*(0.119+0.023*g);
  float d = lobe(p,shoulder,elbow,0.116,w);
  d = weld(d,lobe(p,elbow,tip,w,0.78*w));
  d = weld(d,lobe(p,elbow-vec2(0.024,0.0),tip+vec2(0.068,-0.142),w*0.63,w*0.57));
  float edge = smoothstep(-0.071,0.0,d);
  float streak = fillw(abs(d+0.047)-0.012,0.11)*smoothstep(0.014,0.069,p.x-elbow.x+0.085*p.y);
  float glint = fillw(length(p-tip-vec2(0.0,0.035))-0.023,0.08);
  vec3 col = mix(c1,c0,0.44+0.5*smoothstep(-0.2,0.18,p.y));
  float rim = fillw(abs(d+0.021)-0.013,0.09);
  col = mix(col,c2,max(max(streak,glint),max(rim,0.61*edge)));
  float a = EDGE > 0.2 ? mix(p_clarity,1.0,max(max(edge,rim),max(streak,glint))) : 1.0;
  return vec4(inked(col,2.1*d),fillw(d,0.15)*a);
}`,
});
