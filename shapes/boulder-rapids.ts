import { defineShape } from '../core/define.ts';

// A stream function for flow past a cylinder. The same line label continues
// downstream on the other side of each obstacle, even when the rocks are hidden.
export const rapidChannel = defineShape({
  name: 'rapid-channel',
  about: 'Streamlines bend around three outcrops and break into foam on their upstream faces.',
  params: { radius: 0.2, span: 0.6, rows: 9, drift: 0, ripple: 0, foam: 0.5, crest: 0, seed: 0, cover: 1, gleam: 1, remaining: 1, tone: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float r = p_radius;
    vec2 a = q - vec2(-0.22, 0.045);
    vec2 b = q - vec2(0.36, 0.31 * p_span / 0.6);
    vec2 c = q - vec2(0.20, -0.32 * p_span / 0.6);
    float la = length(a) / r;
    float lb = length(b) / (0.69*r);
    float lc = length(c) / (0.55*r);
    float channel = q.y - a.y/max(1.0,la*la) - b.y/max(1.0,lb*lb) - c.y/max(1.0,lc*lc);
    float nearRock = min(la,min(lb,lc));
    vec2 local = la < min(lb,lc) ? a/r : (lb < lc ? b/(0.69*r) : c/(0.55*r));
    float bow = max(0.0, 1.0-abs(nearRock-1.12)*1.5);
    float flow = 6.2831853 * (q.x * 1.95 - p_drift + p_seed);
    float wave = sin(flow + 12.0*channel) + 0.46*sin(2.0*flow - 29.0*channel + p_ripple);
    float lane = channel * p_rows / p_span + wave * (0.095 + 0.16*bow) + p_seed;
    float v = sin(6.2831853*lane + 0.9*sin(flow+lane));
    float cut = sin(flow + lane*3.4) + 0.5*sin(flow*2.0 - lane*1.5);
    float edge = abs(channel)/p_span + 0.043*wave + 0.045*sin(17.0*q.x + p_ripple);
    float tip = abs(q.x) + 0.061*cut + 0.23*edge*edge + 0.027*sin(23.0*channel+flow);
    float d = max((edge-0.94)*p_span, tip-0.87);
    d = max(d,(0.79*p_cover-nearRock)*r);
    float recede = fillw(length(q) + 0.12 - 1.48*p_remaining,0.14);
    float racing = smoothstep(0.28,0.9,v + 0.38*cut);
    vec3 river = mix(c1,c0,0.32 + 0.30*sin(lane*2.8+wave*0.42) + 0.23*bow);
    river = mix(river,c2,0.74*racing);
    if (p_crest > 0.5) {
      float fringe = abs(nearRock - 1.05 - 0.047*wave) - p_foam*(0.23-0.21*local.x);
      float wake = max(abs(abs(local.y)-1.12+0.25*local.x+0.12*wave)-0.31*p_foam,abs(local.x-1.25)-1.32);
      float froth = min(fringe, wake+0.085*(1.0-cut));
      float thread = 1.24 - v - cut*0.46 - 0.42*p_foam;
      float front = max(d, min(froth*r, thread*0.045));
      vec3 foamColor = mix(c1,c0,smoothstep(-0.65,0.6,cut+0.36*wave));
      return vec4(foamColor*p_gleam*p_tone,recede*fillw(front,0.024));
    }
    return vec4(inked(river*p_tone,2.4*d),recede*fillw(d,0.09));
  }`,
});

export const rapidCrag = defineShape({
  name: 'rapid-crag',
  about: 'A worn boulder with a chipped crown, sloping planes and a wet foot.',
  params: { chip: 0, remaining: 1, x: 0, y: 0, span: 0.2, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv;
    p.x += 0.09*p.y;
    float bevel = max(abs(p.x*0.85 + p.y*0.53),abs(p.y*0.76-p.x*0.65));
    float d = max(max(abs(p.x)-0.78,abs(p.y)-0.72),bevel-0.79);
    d = mix(d,length(p)-0.82,0.36) + 0.035*sin(8.0*p.x+p_chip)*sin(6.0*p.y);
    float ridge = max(abs(p.x+0.16+0.27*p.y)-0.46,abs(p.y-0.17)-0.36);
    float face = 0.15 + 0.18*step(0.0,p.y-0.52*p.x) + 0.23*step(0.0,p.y+1.4*p.x);
    vec3 stone = mix(c0,c1,face) * (0.34+0.18*step(-0.22,p.y));
    stone = mix(stone,mix(c0,c2,0.32)*0.78,fillw(max(ridge,d+0.24),0.08));
    stone = mix(stone,c2,0.58*fillw(abs(d+0.13)-0.034,0.04)*step(0.32,p.y-p.x));
    vec2 along = vec2(cos(p_tilt),sin(p_tilt));
    vec2 q = vec2(p_x,p_y) + p_span*(uv.x*along + uv.y*vec2(-along.y,along.x));
    float recede = fillw(length(q) + 0.12 - 1.48*p_remaining,0.14);
    return vec4(inked(stone,d),recede*fillw(d,0.24));
  }`,
});
