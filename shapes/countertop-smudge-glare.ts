import { defineShape } from '../core/define.ts';

// The cloth paths live in surface coordinates. Only the strip and its falloff move.
export const counterGlare = defineShape({
  name: 'counter-smudge-glare',
  about: 'Paired strip reflection scattered by the ridges of overlapping cloth wipes.',
  params: { layer: 0, offset: 0, breadth: 0.06, spread: 0.24, tracks: 8, grease: 0.8, seed: 0, bend: 1 },
  glsl: `float cloth(vec2 q, float radius, float seed) {
  float r = length(q) - radius;
  float along = q.x + 0.2 * r;
  float t = r + 0.009 * sin(15.0 * along + seed) + 0.006 * sin(32.0 * r + seed);
  float streak = t * (3.4 + p_tracks * (EDGE < 0.2 ? 1.12 : 1.54)) + seed;
  float ridge = 0.5 + 0.5 * cos(6.283185 * streak);
  float wear = vnoise(vec2(along * 7.0, streak * 1.4 + seed));
  float taper = max(abs(t) * 4.3, abs(along) * 1.5 + 0.22 * sin(24.0 * t));
  float edge = 1.0 - smoothstep(0.48, 1.05, taper);
  float pressure = smoothstep(0.23, 0.69, wear);
  float lint = vnoise(vec2(along * 19.0, streak * 3.5 - seed));
  float residue = mix(0.18, 1.0, pressure) * (0.55 + 0.65 * lint);
  return edge * smoothstep(0.0, 0.28, q.y) * residue * (0.2 + 0.8 * ridge);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.08 * p_offset, p_offset);
  float seed = p_seed * 9.0;
  float grain = vnoise(uv * vec2(43.0, 93.0) + seed);
  float y = q.y + 0.012 * (grain - 0.5);
  float tip = abs(q.x + 0.24 * y) - 0.78;
  float side = abs(y) - p_breadth;
  float d = max(side, tip);
  float light = halo(max(0.0, side), p_spread) * halo(max(tip, 0.0), 0.12);
  if (p_layer < 0.5) {
    float fog = light * (0.5 + 0.5 * grain) * (1.0 - smoothstep(0.6, 0.95, abs(q.x)));
    if (EDGE < 0.2) fog = step(0.63, light * (1.0 - smoothstep(0.46, 0.98, abs(q.x))));
    return vec4(mix(c1, c0, 0.34 * light), fog * (EDGE < 0.2 ? 1.0 : 0.58));
  }
  vec2 a = uv + vec2(0.28 + 0.12 * p_seed, -0.09 + 0.13 * p_seed);
  vec2 b = uv - vec2(0.34 - 0.1 * p_seed, 0.03);
  float mass = cloth(vec2(a.x + 0.4 * a.y, a.y * 1.35 + p_bend), p_bend, seed);
  mass = max(mass, cloth(vec2(b.x - 0.55 * b.y, -1.25 * b.y + 0.76 * p_bend), 0.76 * p_bend, seed + 3.7));
  float oil = clamp(mass * p_grease * (1.2 + 0.6 * grain), 0.0, 1.0);
  if (p_layer < 1.5) {
    float echo = max(abs(y + 1.65 * p_breadth) - max(0.3 * p_breadth, PIXEL * 0.55), tip + 0.05);
    float edge = min(d, echo) + 0.035 * oil;
    float hot = 1.0 - smoothstep(-0.6 * p_breadth, 0.18 * p_breadth, d);
    vec3 col = mix(c1, c0, hot * (1.0 - 0.85 * oil));
    return vec4(inked(col, edge * 5.0), fillw(edge, 0.08));
  }
  float reveal = halo(max(0.0, side), p_spread * 1.32);
  float film = oil * (0.29 + reveal) * (1.0 - smoothstep(0.72, 0.94, abs(uv.x)));
  if (EDGE < 0.2) film = step(0.22, film);
  vec3 tint = mix(c0, c1, 0.6 * reveal);
  return vec4(mix(tint, c2, fillw(d, 0.08)), min(1.0, film));
}`,
});
