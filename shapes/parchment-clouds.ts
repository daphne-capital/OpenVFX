import { defineShape } from '../core/define.ts';

// A short hanging scroll. The rods follow the advancing edges of the sheet.
export const cloudParchment = defineShape({
  name: 'cloud-parchment',
  about: 'Fibrous paper with rolled ends, turned finials and a double ruled margin.',
  params: { open: 1, grain: 0.15, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float h = 0.64*p_open;
  float fiber = vnoise(uv*vec2(32.0, 93.0)+p_phase);
  float stain = vnoise(uv*5.0+p_phase);
  float paper = max(q.x-0.8 + 0.012*(fiber-0.5), q.y-h);
  float fold = smoothstep(0.38,0.65,q.y+0.15*stain);
  float edge = smoothstep(0.63,0.81,q.x);
  vec3 tint = mix(c0, c1, 0.66 - 0.3*edge - 0.25*fold + p_grain*(0.47*fiber+0.93*stain-0.7));
  float margin = max(q.x-0.733, q.y-h+0.103);
  float rule = max(stroke(margin,0.012),stroke(margin+0.027,0.006));
  float knot = abs(q.x-0.691)+abs(q.y-h+0.145)-0.039;
  tint = mix(tint, c2, 0.73*max(rule,fillw(knot,0.04)));
  float r = abs(q.y-h);
  float tube = max(q.x-0.838,r-0.068);
  float tip = max(abs(q.x-0.868)-0.069,r-0.04);
  float cap = max(abs(q.x-0.864)-0.027,r-0.081);
  float roller = min(tube,min(tip,cap));
  float ridge = 1.0-smoothstep(0.0,0.078,abs(q.y-h-0.022));
  vec3 enamel = mix(c2,c0,0.28+0.66*ridge);
  enamel = mix(enamel,c2,0.9*smoothstep(0.77,0.795,q.x));
  enamel = mix(enamel,c1,0.83*fillw(cap+0.009,0.04));
  float d = min(paper,roller);
  return vec4(inked(mix(tint,enamel,fillw(roller,0.1)),d*2.5),fillw(d,0.15));
}`,
});

// The central lobe contains a coiled reserve of bare paper. Two tapered
// wind strokes share the same wet leading edge as the scalloped silhouette.
export const cloudBrocade = defineShape({
  name: 'cloud-brocade',
  about: 'A painted cloud with a curling centre, scalloped shoulders and trailing brush strokes.',
  params: { facing: 1, reveal: 1, curl: 1, line: 0.05, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x*p_facing,uv.y);
  vec2 c = p - vec2(0.12,0.04);
  float crown = length(c)-0.326;
  float left = length(p-vec2(-0.208,-0.04))-0.207;
  float right = length(p-vec2(0.452,-0.042))-0.225;
  float toe = length(p-vec2(0.672,-0.142))-0.125;
  float base = max(abs(p.x-0.22)-0.45,abs(p.y+0.185)-0.082);
  float cloud = min(min(crown,left),min(min(right,toe),base));
  float x = clamp((p.x+0.93)/0.86,0.0,1.0);
  float sweep = -0.076-0.082*sin(3.14159*x)+0.035*sin(6.28318*x);
  float tail = max(abs(p.y-sweep)-0.085*x,abs(p.x+0.5)-0.43);
  float wisp = max(abs(p.y+0.33+0.022*sin(6.0*p.x))-0.032*(1.0-abs(p.x+0.18)),abs(p.x+0.145)-0.585);
  float silhouette = min(cloud,tail);
  float d = min(silhouette,wisp);
  float a = atan(c.y,c.x+0.00001);
  float radius = length(c);
  float spiral = abs(fract(radius*4.65*p_curl-a/6.283185+0.12)-0.5)/(4.65*p_curl);
  float coil = max(spiral-0.53*p_line,max(radius-0.254,0.025-radius));
  float shoulder = max(abs(left+0.081)-0.42*p_line,p.x+0.16);
  float bend = max(abs(right+0.086)-0.45*p_line,0.41-p.x);
  float veins = min(coil,min(shoulder,bend));
  vec3 paint = mix(c0,c1,0.34*smoothstep(-0.22,0.26,p.y));
  paint = mix(paint,c2,fillw(veins-0.013,0.06));
  paint = mix(paint,c1,fillw(veins+0.004,0.05));
  paint = mix(paint,c2,fillw(-silhouette-p_line,0.06));
  paint = mix(paint,c2,fillw(wisp,0.03));
  float wet = length(p-vec2(-0.96,-0.11))-1.91*p_reveal+0.12*(vnoise(p*9.0+p_phase)-0.5);
  paint = mix(paint,c1,0.8*smoothstep(-0.1,0.0,wet));
  return vec4(inked(paint,d*3.7),fillw(max(d,wet),0.09));
}`,
});
