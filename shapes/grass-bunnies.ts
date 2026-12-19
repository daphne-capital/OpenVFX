import { defineShape } from '../core/define.ts';

export const grassKit = defineShape({
  name: 'grass-kit',
  about: 'A round rabbit with scalloped down, independently cocked ears and a twitching muzzle.',
  params: { x: 0, y: 0, radius: 0.25, ears: 1, cock: 0, tilt: 0, blink: 1, sniff: 0, fluff: 1 },
  glsl: `float kitOval(vec2 v, vec2 r) {
    return (length(v/r)-1.0)*min(r.x,r.y);
  }
  vec4 shape(vec2 uv) {
    vec2 q = (uv-vec2(p_x,p_y))/p_radius;
    vec2 v = q + vec2(q.y,-q.x)*p_tilt;
    vec2 m = vec2(abs(v.x),v.y);
    float slope = 0.22 + sign(v.x)*p_cock;
    vec2 e = m - vec2(0.39,0.53);
    float h = 0.74*p_ears;
    vec2 ear = vec2(e.x-slope*e.y,e.y+slope*e.x-h*0.8);
    float outer = kitOval(ear,vec2(0.26,h));
    float inner = kitOval(ear,vec2(0.143,h*0.78));
    vec3 coat = mix(c0,c2,0.55);
    vec3 col = mix(coat,c1,fillw(inner*p_radius,0.05));
    float a = atan(v.y+0.001,abs(v.x)+0.001);
    float lobes = abs(fract(a*2.58+0.51)-0.5);
    float edge = (0.03-0.30*lobes*lobes)*p_fluff;
    float head = kitOval(v,vec2(0.98,0.87))-edge;
    float chest = kitOval(q+vec2(0.0,0.69),vec2(0.81,0.72))-0.027*p_fluff*cos(19.0*q.y);
    float body = min(head,chest);
    float d = min(outer,body);
    float chin = smoothstep(-0.78,0.46,v.y-0.26*m.x);
    vec3 fur = mix(c0,c2,0.26+0.63*chin);
    float bib = kitOval(q+vec2(0.0,0.70),vec2(0.49,0.51))-0.036*cos(17.0*q.x);
    vec3 down = mix(c0*0.72,mix(c0,c2,0.48),fillw(bib*p_radius,0.05));
    fur = mix(fur,down,fillw(chest*p_radius,0.12)*(1.0-fillw(head*p_radius,0.09)));
    col = mix(col,fur,fillw(body*p_radius,0.09));
    vec2 eye = m-vec2(0.405,0.015);
    float iris = kitOval(eye,vec2(0.102,0.022+0.125*p_blink));
    float cheek = kitOval(m-vec2(0.62,-0.186),vec2(0.143,0.072));
    col = mix(col,c1,0.82*fillw(cheek*p_radius,0.045));
    vec2 snout = m-vec2(0.0,-0.164+p_sniff);
    float pad = kitOval(snout-vec2(0.108,-0.069),vec2(0.206,0.166));
    vec3 muzzle = mix(c2,c0,0.27);
    col = mix(col,muzzle*1.24,fillw(pad*p_radius,0.06));
    float nose = max(snout.y-0.046, snout.x*0.88-snout.y*0.7-0.059);
    float smile = max(abs(length(snout-vec2(0.098,-0.032))-0.104)-0.018,snout.y+0.056);
    float features = min(min(smile,nose),iris);
    col = mix(col,c0*0.085,fillw(features*p_radius,0.028));
    float gleam = length(eye-vec2(-0.024,0.047))-0.036*p_blink;
    col = mix(col,c2,fillw(gleam*p_radius,0.018)*p_blink);
    d = max(d*p_radius,-0.45-uv.y);
    return vec4(inked(col,d*3.5),fillw(d,0.13));
  }`,
});

export const grassFold = defineShape({
  name: 'grass-fold',
  about: 'An arched bank of folded grass blades that parts in two shallow pockets.',
  params: { front: 0, count: 9, height: 1, sway: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float front = p_front;
    float span = 0.75+0.025*front;
    float pitch = 2.0*span/p_count;
    float cell = floor((uv.x+span)/pitch);
    float ridge = sin(uv.x*32.0+p_seed*6.0);
    float base = -0.35-0.144*front+0.16*uv.x*uv.x+0.016*ridge;
    float d = (length(vec2(uv.x/span,(uv.y-base)/0.094))-1.0)*0.094;
    vec3 col = mix(c1,c0,0.17+0.26*front+0.11*ridge);
    for (int j=-2; j<=2; j++) {
      float n = clamp(cell+float(j),0.0,p_count-1.0);
      float r = hash21(vec2(n+1.0,p_seed*11.0));
      float x = (n+0.5)*pitch-span;
      float bank = smoothstep(0.29,0.76,abs(x));
      float start = -0.38-0.16*front+0.20*x*x+0.038*(r-0.5);
      for (int b=0; b<3; b++) {
        float side = float(b)-1.0;
        float root = x+side*pitch*0.22;
        float H = mix(0.45+0.31*bank,0.292+0.14*bank,front);
        H *= p_height*(0.75+0.40*r)*(1.0-0.24*abs(side));
        float t = clamp((uv.y-start)/H,0.0,1.0);
        float reach = min(0.21,1.6*pitch);
        float bend = clamp((0.27*sign(x)+0.55*side+0.42*(r-0.5)+p_sway)*H,
                           max(-reach,-0.94-root),min(reach,0.94-root));
        float dx = uv.x-root-bend*t*(0.36+0.64*t);
        float w = (0.036+0.18*pitch)*(1.0-t*t)*(0.72+0.38*sin(t*3.14));
        float blade = max(abs(dx)-w,max(start-uv.y,uv.y-start-H));
        vec3 leaf = mix(c1,c0,0.28+0.43*t+0.23*r);
        leaf = mix(leaf,c2,(0.20+0.58*t)*smoothstep(-0.006,0.006,dx-0.23*w));
        if (blade<d) col = leaf;
        d = min(d,blade);
      }
    }
    return vec4(inked(col,d*4.0),fillw(d,0.07));
  }`,
});
