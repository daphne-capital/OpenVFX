import { defineShape } from '../core/index.ts';

export const orchardGate = defineShape({
  name: 'orchard-gate',
  about: 'A pair of braced garden gate panels with capped posts, hinge straps and a centre latch.',
  params: { span: 0.8, depth: 0.65, rail: 0.06 },
  glsl: `float plank(vec2 q, vec2 halfSize) {
  vec2 d = abs(q) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float w = p_span;
  float h = p_depth;
  float r = p_rail;
  vec2 q = vec2(abs(uv.x), uv.y - 0.20);
  float x = q.x / w;
  float t = -q.y / h;
  float inset = abs(fract(x * 4.0) - 0.5);
  float pales = max((inset - 0.105) * w * 0.25, abs(q.y + h * 0.51) - h * 0.47);
  vec2 a = vec2(0.075 * w, -0.13 * h);
  vec2 b = vec2(0.91 * w, -0.87 * h) - a;
  float brace = length(q - a - b * clamp(dot(q - a, b) / dot(b,b), 0.0, 1.0)) - r * 0.47;
  float stile = plank(q - vec2(0.065 * w,-0.50 * h), vec2(0.043 * w,0.49 * h));
  float frame = max(min(min(pales, brace), stile), q.x - w);
  float rails = plank(vec2(q.x - 0.48 * w, min(abs(q.y + r * 0.86), abs(q.y + h * 0.89))), vec2(0.46 * w, r * 0.83));
  float post = plank(q - vec2(w,-0.445*h), vec2(0.074*w,0.59*h));
  float cap = max(abs(q.x - w) - w * 0.105, max(0.10*h - q.y, q.y - 0.24*h + abs(q.x - w) * 0.75));
  float latch = plank(q - vec2(0.0,-0.32*h),vec2(0.14*w,0.026*h));
  float d = min(min(min(frame,rails), min(post,cap)), latch);
  vec3 paint = c0 * (brace < 0.0 ? 0.67 : 0.46);
  if (rails < 0.0) paint = mix(c0 * 0.7,c1 * 0.71,step(-0.45*r,q.y));
  if (post < 0.0) paint = mix(c0 * 0.57,c0 * 0.94, step(q.x,w-0.024));
  if (cap < 0.0) paint = mix(c0,c1,step(0.15*h,q.y));
  float pin = length(vec2(q.x - 0.84*w,min(abs(q.y + r*0.86),abs(q.y + h*0.89)))) - 0.018;
  if (pin < 0.0 || latch < 0.0) paint = c2;
  return vec4(inked(paint,d*2.9),fillw(d,0.075));
}`,
});

export const curledGateLeaves = defineShape({
  name: 'curled-gate-leaves',
  about: 'Dry folded blades with chipped edges, a hooked tip and veins radiating from the stem.',
  params: { span: 0.8, count: 4, blade: 0.22, curl: 0.18, fan: 0.5, front: 0, gust: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float best = 2.0;
  vec3 paint = c0;
  for (int i = 0; i < 6; ++i) {
    float j = float(i);
    float inactive = step(p_count,j);
    float id = j + 6.0*p_front;
    float seed = fract(PLAY + id*0.61803);
    float f = (j + 0.5) / p_count;
    float x = (2.0*f - 1.0 + (seed - 0.5)*0.15) * p_span;
    float side = mod(j+p_front,2.0) < 1.0 ? 1.0 : -1.0;
    if (j == 0.0) side = 1.0;
    if (j == p_count-1.0) side = -1.0;
    float len = p_blade * (0.87 + seed*0.3) * (1.0 - 0.14*p_front);
    vec2 q = (uv - vec2(x,0.20 - 0.028*p_front)) / len;
    q.x *= side;
    float angle = p_fan * (0.68 + 0.59*seed) * (1.0 - 0.72*p_front) - p_front * 1.5 + p_gust * sin(id*4.2 + 6.283185*U);
    vec2 axis = vec2(cos(angle),sin(angle));
    float anchor = mix(0.33,0.13,p_front);
    float s = dot(q,axis) + anchor;
    float y = dot(q,vec2(-axis.y,axis.x));
    float spine = p_curl * (s * (1.0-s) - anchor * (1.0-anchor)) * (2.4-3.65*p_front);
    y -= spine;
    float v = clamp(s,0.0,1.0);
    float tooth = fract(v*4.0 + step(0.0,y)*0.37);
    float wide = (0.26 + 0.09*seed) * pow(max(sin(3.141593*v),0.0),0.76) * (1.24-0.52*v);
    wide *= 0.77 + 0.23 * tooth;
    float body = max(abs(y) - wide, max(-s,s-1.0));
    float stem = max(abs(y) - 0.022, abs(s+0.08) - 0.13);
    float d = min(body,stem) * len + inactive * 3.0;
    if (d < best) {
      best = d;
      vec3 face = mix(c0,c1,0.19 + step(0.0,y)*0.67);
      float rib = abs(fract((s-abs(y)*0.84)*4.0)-0.5);
      float vein = min(abs(y), max(rib*0.15,abs(y)-0.73*wide));
      face = mix(face,c2,0.72*(1.0-smoothstep(0.009,0.024,vein)));
      paint = s < 0.0 ? c1 : face;
    }
  }
  return vec4(inked(paint,best*4.5),fillw(best,0.065));
}`,
});
