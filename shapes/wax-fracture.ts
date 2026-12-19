import { defineShape } from '../core/define.ts';

// The four passes share the meniscus and the fracture map. The crack lip and
// its shadow therefore stay registered even as the soft wax contracts.
export const waxFracture = defineShape({
  name: 'wax-fracture',
  about: 'A pressed pool of wax, its hot skin and the jagged fissures that open as it sets.',
  params: { layer: 1, seed: 1, heat: 1, spread: 0, gap: 0.02, forks: 4, ripple: 0.05, cork: 0, peel: 0, dyed: 0 },
  glsl: `float waxZig(float x, float seed) {
  float t = x * 8.0;
  float a = hash21(vec2(floor(t), seed));
  float b = hash21(vec2(floor(t) + 1.0, seed));
  return mix(a, b, fract(t)) - 0.5;
}
float waxLine(float x) {
  return 0.19 * waxZig(x, p_seed) + 0.065 * waxZig(2.3 * x, p_seed + 9.0) - 0.09 * x;
}
vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(0.0, 0.224 * p_cork)) / vec2(1.0 - 0.27 * p_cork, 0.85 - 0.43 * p_cork);
  float a = atan(q.y, q.x + 0.00001);
  float fringe = sin(5.0*a + p_seed) + 0.54*sin(8.0*a - p_seed) + 0.35*cos(13.0*a + p_seed);
  float radius = 0.777 + p_ripple * fringe * (1.0 - 0.56 * p_cork);
  float r = length(q);
  float d = r - radius;
  if (p_layer < 0.5) {
    // Tapered stopper with lenticels in the bark and an elliptical cut end.
    float h = clamp((0.22 - uv.y) / 0.79, 0.0, 1.0);
    vec2 side = vec2(uv.x / (0.52 - 0.10*h), (uv.y - 0.22 + h*0.79) / 0.245);
    float body = (length(side) - 1.0) * 0.38;
    float top = length((uv - vec2(0.0, 0.22)) / vec2(0.52, 0.245));
    float grain = vnoise(uv * vec2(15.0, 58.0) + p_seed);
    float pores = smoothstep(0.68, 0.8, grain);
    float lightSide = 0.35 + 0.48 * (1.0 - pow(abs(uv.x + 0.115), 2.0)*3.0);
    vec3 bark = mix(c1, c0, clamp(lightSide, 0.0, 1.0));
    bark = mix(bark, c2, 0.46 * fillw(top - 0.97, 0.1));
    bark *= 0.89 + grain * 0.23 - pores * 0.47 - 0.42 * stroke(top - 0.99, 0.04);
    return vec4(inked(bark, body), fillw(body, 0.35));
  }
  vec2 z = rot2(0.65 * sin(p_seed) - 0.2) * q;
  // Uneven fragments come loose from the leading edge on a bottle seal.
  float release = z.x + 0.25 * waxZig(z.y, p_seed) + 0.13 * sin(13.0*z.y);
  d = max(d, p_peel * 2.55 - 1.28 - release);
  float rim = smoothstep(0.52, 0.63, r);
  float pressed = abs(r - 0.535) - 0.026;
  float key = clamp(0.54 + 0.63 * (q.y - q.x), 0.0, 1.0);
  float roll = exp(-180.0 * (d + 0.105) * (d + 0.105));
  if (p_layer < 1.5) {
    float gloss = (0.34 + 0.66*key) * roll;
    float edge = smoothstep(-0.095, 0.0, d);
    float tone = 0.44 + 0.39*key + 0.15*p_heat - 0.27*rim + 0.36*gloss;
    tone -= 0.31*fillw(pressed, 0.14) + 0.32*edge;
    vec3 wax = mix(c1*0.37, c0, clamp(tone, 0.0, 1.0));
    wax = mix(wax, c2, 0.27*gloss + 0.11*key*p_heat);
    float gutter = smoothstep(0.40, 0.51, r) * (1.0 - smoothstep(0.56, 0.64, r));
    float shade = clamp(0.15 + 0.46*(1.0-key) + 0.52*gutter + 0.2*edge, 0.0, 1.0);
    vec3 dyedWax = mix(c0, c1, shade);
    dyedWax = mix(dyedWax, c2, 0.64*roll + 0.24*p_heat*(1.0-rim));
    wax = mix(wax, dyedWax * (0.66 + 0.42*tone), p_dyed);
    wax *= 0.77 + 0.23*p_heat + 0.08*vnoise(q*13.0 + p_seed);
    return vec4(inked(wax, d), fillw(d, 0.28));
  }
  if (p_layer < 2.5) {
    float glint = abs(d + 0.106) - (0.009 + 0.025*p_heat) * key;
    float crescent = max(glint, 0.43 - key + 0.13*sin(9.0*a));
    float pool = length((q-vec2(-0.14,0.11))*vec2(0.91,1.2));
    float gleam = min(crescent, max(abs(r - 0.485) - 0.012, 0.75 - key));
    float hot = (1.0 - smoothstep(0.05, 0.62, pool)) * p_heat;
    vec3 color = mix(c0, c1, smoothstep(0.36, 1.0, hot));
    float shine = fillw(gleam, 0.08);
    float warmth = EDGE > 0.2 ? hot * 0.78 : fillw(pool - 0.42*p_heat, 0.09) * step(0.04, p_heat);
    return vec4(mix(color, c2, shine), fillw(d, 0.25) * max(shine, warmth));
  }
  float front = p_spread * 2.25 - 1.0;
  float line = z.y - waxLine(z.x);
  float w = max(PIXEL*0.61, p_gap * (0.54 + 0.55*p_spread + 0.28*sin(z.x*14.0)));
  float crack = max(abs(line) - w, z.x - front);
  float lip = max(abs(line + w*1.25) - w*1.02, z.x - front);
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    if (n < p_forks) {
      float root = -0.51 + (n+0.35) * 1.02/p_forks;
      float signY = mod(n, 2.0)*2.0 - 1.0;
      float y = (z.y - waxLine(root)) * signY;
      float bend = (hash21(vec2(n, p_seed)) - 0.38)*1.25;
      float dx = z.x - root - y*bend - (waxZig(y, p_seed+n)*0.145)*smoothstep(0.0, 0.12, y);
      float endY = min((front-root)*1.35, 0.34+0.55*hash21(vec2(p_seed,n)));
      float cap = max(-y, y-endY);
      float bw = w * (0.84 - 0.55*y);
      crack = min(crack, max(abs(dx)-bw, cap));
      lip = min(lip, max(abs(dx-bw*1.2)-bw, cap));
    }
  }
  float fresh = 1.0 - smoothstep(0.0, 0.48, front - z.x);
  vec3 bevel = mix(c0, c2, 0.35 + 0.65*fresh) * (0.83 + 0.17*p_heat);
  vec3 cut = mix(bevel, c0*0.11, fillw(crack - w*0.23, 0.045));
  return vec4(cut, fillw(max(d+0.01, min(crack, lip)), 0.06));
}`,
});
