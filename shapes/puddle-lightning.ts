import { defineShape } from '../core/define.ts';

export const puddleLightning = defineShape({
  name: 'puddle-lightning',
  about: 'Forks of sky light refracted by outgoing wave crests inside a shallow pool.',
  params: { pass: 0, seed: 0, fork: 1, chop: 0.05, count: 3, travel: 0, power: 1, thickness: 0.04 },
  glsl: `float channel(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}

vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float z = p_seed;
  float t = p_travel;
  float edge = 0.045 * sin(14.0 * y + z + 3.0 * x) + 0.032 * sin(24.0 * y - 9.0 * x);
  float shore = length(vec2(x + 0.09 * sin(6.0 * y + z), y)) - 0.79 + edge;
  shore = min(shore, length((uv - vec2(-0.72, -0.56)) * vec2(1.0, 2.5)) - 0.17);
  shore = min(shore, length((uv - vec2(0.76, 0.42)) * vec2(1.0, 2.7)) - 0.16);
  float mask = fillw(shore, 0.11);
  vec2 origin = vec2(-0.09, 0.24);
  float r = length((uv - origin) * vec2(1.0, 1.75));
  float wave = 6.2831853 * (r - t * 0.74) * p_count;
  float chop = sin(y * 49.0 + 0.9 * sin(17.0 * y + z) + 8.0 * t + 3.0 * x);
  float shift = p_chop * (0.47 * chop + 0.4 * sin(wave));
  if (p_pass < 0.5) {
    float rim = fillw(abs(shore + 0.035) - 0.018, 0.055);
    float gleam = smoothstep(0.4, 1.0, sin(11.0 * x + y * 7.0 + z));
    float sky = smoothstep(0.0, 1.0, 1.0 - abs(x + shift) * 1.5);
    float band = smoothstep(0.36, 0.86, chop + 0.51 * sin(wave) + 0.35 * y);
    vec3 water = mix(c2, c1, 0.32 * sky * p_power) * (0.3 + 0.32 * sky * p_power);
    water = mix(water, c0, band * (0.68 + 0.25 * sky * p_power));
    return vec4(mix(water, mix(c1, c0, gleam), rim * (0.42 + 0.58 * gleam)), mask);
  }
  if (p_pass < 1.5) {
    vec2 q = uv;
    q.x += shift + 0.013 * sin(87.0 * y + z) + 0.11 * sin(z) * y;
    vec2 a = vec2(0.07, -0.76);
    vec2 b = vec2(-0.22, -0.27);
    vec2 c = vec2(0.11, -0.34);
    vec2 d = vec2(-0.09, 0.24);
    vec2 e = vec2(0.11, 0.18);
    vec2 f = vec2(-0.08, 0.77);
    float trunk = min(min(channel(q,a,b), channel(q,b,c)), channel(q,c,d));
    trunk = min(trunk, min(channel(q,d,e), channel(q,e,f)));
    vec2 left = b + vec2(-0.22 * p_fork, -0.12);
    vec2 right = e + vec2(0.23 * p_fork, -0.18);
    float fork = min(channel(q,b,left), channel(q,left,left + vec2(-0.12 * p_fork,-0.19)));
    fork = min(fork, min(channel(q,e,right), channel(q,right,right + vec2(0.19 * p_fork,-0.36))));
    float dist = min(trunk, fork * 1.68);
    float w = p_thickness * p_power * (1.14 + 0.22 * chop + 0.15 * y);
    float body = fillw(dist - w, 0.055);
    float aura = halo(dist, w * 4.6 + 0.01) * EDGE;
    vec3 bolt = mix(mix(c2, c0, body), c1, fillw(dist - w * 0.48, 0.03));
    return vec4(bolt, max(body, aura) * mask * smoothstep(0.0, 0.22, p_power));
  }
  float crest = abs(fract(wave / 6.2831853 + 0.5) - 0.5) / p_count;
  float gleam = sin(12.0 * x + 4.0 * y + z + t * 2.0);
  float arc = max(crest - 0.024 - 0.012 * gleam, 0.06 * (-0.25 - gleam));
  float ring = fillw(arc, 0.045) * fillw(r - 0.24 - 1.9 * t, 0.1);
  vec3 tint = mix(c0, c1, smoothstep(0.15, 0.95, r));
  return vec4(mix(tint, c2, 0.54 * p_power * max(gleam, 0.0)), ring * mask);
}`,
});
