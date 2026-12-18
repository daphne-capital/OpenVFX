import { defineShape } from '../core/index.ts';

// A cell is one tread wide. Keeping the light in the same coordinate system as
// the metalwork also lets a game discard the scenery without moving the wicks.
export const stairLantern = defineShape({
  name: 'stair-lantern',
  about: 'A descending flight of moulded steps, capped lanterns and travelling wick light.',
  params: { layer: 0, count: 4, drop: 0.55, lamp: 1, radius: 0.46, sweep: 0.5, attack: 0.1, shimmer: 0.1, power: 1 },
  glsl: `float stairBox(vec2 v, vec2 halfSpan) {
  vec2 q = abs(v) - halfSpan;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  float scale = 0.55 * p_count;
  vec2 cell = uv * scale;
  float last = p_count - 1.0;
  float index = clamp(floor(cell.x + 0.5 * p_count), 0.0, last);
  float rank = index / last;
  float offset = index - 0.5 * last;
  cell += vec2(-offset, offset * p_drop + 0.34);
  float arrive = smoothstep(0.0, 0.105, U + 0.035 - rank * 0.08);
  float leave = 1.0 - smoothstep(0.73, 0.895, U - rank * 0.055);
  float open = arrive * leave;
  float age = U - 0.105 - rank * p_sweep;
  float lit = smoothstep(0.0, p_attack, age);
  float flare = lit * (1.0 - smoothstep(p_attack, p_attack + 0.095, age));
  float phase = 6.28318 * (PLAY + index * 0.37);
  float flutter = p_shimmer * (0.65 * sin(U * 34.0 + phase) + 0.35 * sin(U * 51.0 - phase));
  float burn = lit * (1.0 + flutter + 0.26 * flare) * p_power;
  float unit = 1.0 / scale;
  if (p_layer < 0.5) {
    // The underside of each nosing turns down into the next riser.
    vec2 v = cell / max(0.001, open);
    float slab = stairBox(v + vec2(0.0, 0.078), vec2(0.512, 0.078));
    float post = stairBox(v - vec2(0.423, -0.5 * p_drop - 0.078), vec2(0.089, 0.5 * p_drop + 0.078));
    float d = min(slab, post) * open * unit;
    float trim = step(-0.047, v.y) + 0.45 * step(0.445, v.x);
    vec3 metal = mix(c1 * 0.45, c0, min(trim, 1.0));
    metal = mix(metal, c2, 0.65 * step(abs(v.y + 0.117), 0.012));
    float bounce = max(0.0, 1.0 - 2.2 * abs(v.x + 0.035)) * lit;
    metal = mix(metal, c2, bounce * smoothstep(-0.11, -0.025, v.y));
    return vec4(inked(metal, d * 2.2), fillw(d, 0.06) * step(0.01, open));
  }
  float body = p_lamp * open;
  vec2 q = cell / max(0.001, body) - vec2(-0.035, 0.405);
  float k = body * unit;
  if (p_layer < 1.5) {
    float r = length(q) / (p_radius * max(0.01, burn));
    float aura = pow(max(0.0, 1.0 - r), 1.35);
    if (EDGE <= 0.2) {
      vec2 side = abs(q);
      float tip = min(side.y, abs(side.y - 0.64 * side.x));
      float beam = max(max(tip - 0.041, 0.245 - side.x), (r - 0.91) * p_radius);
      aura = fillw(beam * k, 0.03);
    }
    return vec4(mix(c0, c1, clamp(r * 0.58, 0.0, 1.0)), aura * step(0.01, lit * open));
  }
  if (p_layer < 2.5) {
    float foot = stairBox(q + vec2(0.0, 0.368), vec2(0.227, 0.037));
    float collar = stairBox(q + vec2(0.0, 0.289), vec2(0.133, 0.055));
    float bowl = max(abs(q.y + 0.216) - 0.053, abs(q.x) - (0.209 + 0.88 * (q.y + 0.216)));
    float glass = max(abs(q.y) - 0.187, abs(q.x) - 0.194 - q.y * 0.15);
    float brim = stairBox(q - vec2(0.0, 0.202), vec2(0.283, 0.032));
    float cap = max(abs(q.y - 0.294) - 0.078, abs(q.x) + 1.35 * (q.y - 0.22) - 0.253);
    float knob = length(q - vec2(0.0, 0.399)) - 0.059;
    float d = min(min(min(foot, collar), min(bowl, glass)), min(min(brim, cap), knob));
    float shine = smoothstep(-0.16, -0.06, q.x) * (1.0 - smoothstep(-0.06, 0.105, q.x));
    vec3 metal = c0 * (0.45 + 0.5 * shine + 0.13 * lit);
    if (brim < 0.0 || foot < 0.0 || knob < 0.0) metal = mix(c0, c2, 0.28 + 0.42 * shine);
    if (glass < -0.032) metal = mix(c1 * 0.27, c0, 0.8 * lit);
    return vec4(inked(metal, d * k * 2.6), fillw(d * k, 0.08) * step(0.01, open));
  }
  if (p_layer < 3.5) {
    vec2 wick = q / max(0.001, lit);
    float pane = max(abs(wick.y) - 0.143, abs(wick.x) - 0.145 - wick.y * 0.15);
    vec2 flame = wick - vec2(0.022 * flutter, -0.03);
    float fire = length(flame * vec2(1.0, 0.58 / max(0.2, burn))) + 0.19 * flame.y;
    vec3 glass = mix(c0, c1, 0.67 * smoothstep(0.07, 0.16, abs(wick.x)));
    glass = mix(glass, c2, 1.0 - smoothstep(0.04, 0.081, fire));
    return vec4(glass, fillw(pane * k * lit, 0.04) * step(0.01, lit * open));
  }
  vec2 ray = abs(q - vec2(0.0, 0.09));
  float star = min(max(ray.x * 0.18, ray.y), max(ray.x, ray.y * 0.18)) + 0.085 * (ray.x + ray.y);
  float d = (star - 0.105 * flare) * k;
  return vec4(mix(c0, c1, smoothstep(0.02, 0.28, length(ray))), fillw(d, 0.035) * step(0.02, flare * open));
}`,
});
