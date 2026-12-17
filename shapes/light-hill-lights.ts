import { defineShape } from '../core/define.ts';

// The crest uses the same horizontal coordinate as the light positions in hill-lights.ts.
export const eveningHill = defineShape({
  name: 'evening-hill',
  about: 'A sloping ridge with a lit lip and a second rolling fold in shadow.',
  params: { rise: 0.6, depth: 0.3, open: 1, shade: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.96;
  float arch = 1.0 - x*x;
  float crest = p_rise * (arch * (1.0 + 0.19*sin(4.8*x + 0.5)) - 0.55);
  float below = crest - uv.y;
  float thick = p_open * max(0.0,arch) * (p_depth + p_rise*(0.85 + 0.19*sin(4.8*x + 0.5)));
  float reach = smoothstep(0.0,0.32,p_open);
  float d = max(abs(x)-reach, max(-below, below-thick));
  float fold = below - thick*(0.51 + 0.24*sin(4.4*x - 0.6));
  vec3 shade = mix(c0, c1, 0.22 + 0.26*smoothstep(-0.05,0.6,below));
  shade = mix(shade,c1,fillw(-fold,0.09)*0.72);
  shade *= p_shade * mix(1.0,0.64,fillw(-fold,0.10));
  float rim = fillw(below - 0.068*p_open,0.055);
  shade = mix(shade, c2, rim*0.58);
  return vec4(inked(shade,d*2.5),fillw(d,0.15));
}`,
});

// Local positions and radii are fractions of the batch's half-height. Each pass
// chooses the closest lamp in those coordinates, including across a steep slope.
export const hillLightGroup = defineShape({
  name: 'hill-light-group',
  about: 'Four neighbouring pools, bright threads or glints along the same crest.',
  params: {
    x0: 0, y0: 0, r0: 0, x1: 0, y1: 0, r1: 0,
    x2: 0, y2: 0, r2: 0, x3: 0, y3: 0, r3: 0,
    thread: 0, pass: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 at = uv * vec2(ASPECT,1.0);
  vec4 xs = vec4(p_x0,p_x1,p_x2,p_x3);
  vec4 ys = vec4(p_y0,p_y1,p_y2,p_y3);
  vec4 rs = vec4(p_r0,p_r1,p_r2,p_r3);
  float radius = 0.0;
  float best = 4.0;
  vec2 local = vec2(2.0);
  for(int i=0; i<4; i++) {
    vec2 v = (at - vec2(xs[i],ys[i])) / max(0.0001,rs[i]);
    float d2 = dot(v,v);
    if(rs[i]>0.0 && d2<best) {
      radius = rs[i];
      best = d2;
      local = v;
    }
  }
  if(radius<=0.0) return vec4(c0,0.0);
  float a = 0.44*p_thread;
  vec2 mark = vec2(dot(local,vec2(cos(a),sin(a))),dot(local,vec2(-sin(a),cos(a))));
  if(p_pass<0.5) {
    vec2 q = abs(mark);
    q.x = max(0.0,q.x - 0.24*p_thread);
    float r = length(q) * (1.0 + 0.44*p_thread);
    float opacity = EDGE > 0.2 ? halo(r,0.94)*(1.0-smoothstep(0.62,0.98,r)) : fillw((r-0.55)*radius,0.32*radius);
    return vec4(mix(c0,c1,smoothstep(0.28,0.83,r)),opacity);
  }
  if(p_pass<1.5) {
    vec2 q = vec2(max(0.0,abs(mark.x)-0.58*p_thread),mark.y);
    float w = max(min(0.85,PIXEL*0.60/radius),0.73-0.49*p_thread);
    float d = length(q)-w;
    vec3 body = mix(c0,c1,fillw((d+0.26*w)*radius,0.16*radius));
    body = mix(body,c2,fillw((length(q-vec2(0.0,w*0.14))-0.42*w)*radius,0.10*radius));
    return vec4(inked(body,d*1.4),fillw(d*radius,0.18*radius));
  }
  vec2 q = abs(local)*vec2(1.3,local.y>0.0 ? 1.0 : 1.4);
  float d = (q.x+0.105)*(q.y+0.105)-0.096;
  return vec4(mix(c0,c1,smoothstep(0.0,0.6,length(q))),fillw(d*radius,0.05*radius));
}`,
});
