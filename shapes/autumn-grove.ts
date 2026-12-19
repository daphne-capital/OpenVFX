import { defineShape } from '../core/define.ts';

export const autumnBoughs = defineShape({
  name: 'autumn-boughs',
  about: 'A tapered trunk with alternating forks, a flared foot and a sunlit side.',
  params: { lean: 0.1, girth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.94) * 0.54;
  float x = uv.x - p_lean * h * h + 0.032 * sin(7.0*h);
  float w = p_girth * (0.097 - 0.078*h + 0.19*exp(-29.0*max(h,0.0)));
  float d = max(abs(x)-w, max(-h, h-0.97)*1.85);
  for (int j=0; j<4; j++) {
    float n = float(j);
    float side = mod(n,2.0)*2.0-1.0;
    float t = x*side/(0.68-0.077*n);
    float y = h - (0.31+0.116*n) - t*(0.14+0.115*t);
    float b = max(abs(y)*1.72 - p_girth*(0.045-0.037*t), max(-t,t-1.0)*0.57);
    d = min(d,b);
  }
  vec3 bark = mix(c0, c1, 0.16 + 0.44*smoothstep(-0.04,0.05,x));
  return vec4(inked(bark*0.62,d*2.6),fillw(d,0.18));
}`,
});

export const autumnCrown = defineShape({
  name: 'autumn-crown',
  about: 'Overlapping sprays of foliage changing colour along an uneven diagonal front.',
  params: { phase: 0, turn: 0, shine: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 seed = vec2(p_phase, 2.7*p_phase);
  float grain = vnoise(uv*19.0 + seed);
  float spray = vnoise(uv*7.5 + seed);
  vec2 q = uv + (spray-0.5)*0.112 + (grain-0.5)*0.085;
  float d = 2.0;
  float tone = 0.0;
  for (int j=0; j<7; j++) {
    float n = float(j);
    float side = mod(n,2.0)*2.0-1.0;
    float row = floor(n*0.5);
    float r = hash21(vec2(n, p_phase));
    vec2 ctr = vec2(side*(0.39-0.067*row+0.14*(r-0.5)), -0.39+row*0.356+0.15*(r-0.5));
    if (j == 6) ctr = vec2(0.14*sin(p_phase),0.57);
    vec2 local = (q-ctr)*vec2(0.81,1.0);
    float edge = length(local) - (0.322+0.049*r);
    float lit = 0.46+0.79*local.y-0.46*local.x+0.25*(r-0.5);
    tone = mix(tone,lit,1.0-smoothstep(-0.022,0.008,edge));
    d = min(d,edge);
  }
  float place = q.x*0.55-0.36*q.y + 0.38*(spray-0.5) + 0.31*(grain-0.5);
  float front = place - mix(-1.25,1.25,p_turn);
  float gold = 1.0-smoothstep(-0.10,0.10,front);
  float glint = (1.0-smoothstep(0.0,0.22,abs(front)))*p_shine;
  float fleck = smoothstep(0.62,0.76,grain)*smoothstep(0.3,0.68,spray);
  float light = clamp(tone+0.25*(spray-0.5)+0.23*fleck,0.0,1.0);
  vec3 leaves = mix(c0,c1,gold)*(0.38+0.80*light);
  leaves = mix(leaves,c2,clamp(0.28*fleck+0.21*smoothstep(0.72,0.9,light)+glint,0.0,1.0));
  return vec4(inked(leaves,d*1.85),fillw(d,0.32));
}`,
});
