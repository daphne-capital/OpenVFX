import { defineShape } from '../core/index.ts';

// Shared relief keeps the advancing water, reflected light and stone chips in register.
export const wetStone = defineShape({
  name: 'wet-stone',
  about: 'A chipped flagstone with an uneven soaking front, broken sky reflection and beaded water.',
  params: { layer: 0, depth: 0.7, wet: 0.5, grit: 1, sweep: 0, shine: 1, drops: 5, tint: 1 },
  glsl: `vec3 stoneTone(vec3 pigment) {
  float gray = pigment.r * 0.30 + pigment.g * 0.55 + pigment.b * 0.15;
  return mix(vec3(gray), pigment, p_tint);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y - 0.05) / p_depth);
  vec2 s = vec2(PLAY * 12.0, 6.0 * PLAY);
  float fleck = vnoise(q * 37.0 + s);
  float grain = vnoise(q * vec2(8.0, 18.0) + s);
  float ridge = vnoise(q * 4.0 + s);
  float chip = (0.052 * (ridge - 0.5) + 0.036 * (grain - 0.5) + 0.017 * (fleck - 0.5)) * p_grit;
  vec2 a = q + vec2(q.y * 0.12, -q.x * 0.08);
  float side = max(abs(a.x) - 0.865, abs(a.y) - 0.74);
  float cut = max(abs(a.x + a.y * 0.69) - 1.08, abs(a.x - a.y * 0.83) - 1.15);
  float face = max(side, cut) + chip;
  float foot = max(max(abs(a.x - 0.01) - 0.85, -a.y - 0.89), max(-a.x - 0.69 * a.y - 1.16, a.x - 0.83 * a.y - 1.23)) + chip;
  float body = min(face, max(foot, a.y + 0.12));
  float seam = min(abs(a.x + 0.52 - 0.35 * a.y + chip * 3.0) + max(0.0, a.y + 0.15) * 0.25,
                   abs(a.x - 0.42 + abs(a.y - 0.4) * 0.55 + chip * 2.0) + max(0.0, 0.19 - a.y) * 0.4);
  float split = fillw(seam - 0.012, 0.05);
  float rock = 0.31 * ridge + 0.32 * grain + 0.16 * fleck + 0.21 * smoothstep(-0.6, 0.7, q.y);
  float bevel = fillw(face + 0.078 + chip * 1.5, 0.22);
  float value = (0.53 + 0.65 * rock) * (1.0 - 0.64 * split);
  value *= mix(0.75 - 0.34 * a.x + 0.26 * a.y, 1.0, bevel);
  float front = length((q + vec2(0.23, -0.08)) * vec2(0.83, 1.0)) + (ridge - 0.5) * 0.31 + chip * 4.0 - 0.08 * split - p_wet;
  float pool = max(face + 0.014, front);
  if (p_layer < 0.5) {
    vec3 dry = stoneTone(mix(c1, c0, rock));
    dry = mix(dry, c2, 0.16 + 0.18 * rock);
    dry *= value * mix(0.32 + 0.23 * grain, 1.0, fillw(face, 0.1));
    return vec4(inked(dry, body), fillw(body, 0.24));
  }
  if (p_layer < 1.5) {
    vec3 mineral = stoneTone(mix(c1, c0, 0.16 + 0.62 * rock));
    vec3 film = mineral * value * 0.48;
    float lip = fillw(abs(front + 0.047) - 0.019, 0.08);
    float sky = smoothstep(0.21, 0.78, a.y + chip * 3.0 + 0.22 * ridge);
    film = mix(film, c2, (0.30 * sky + 0.31 * lip) * (1.0 - split));
    return vec4(film, fillw(pool, 0.23));
  }
  float line = a.y - a.x * 0.18 + 1.35 * chip + 0.06 * grain - p_sweep;
  float streak = min(abs(line) - (0.052 + 0.11 * ridge) * p_shine, abs(line + 0.23) - 0.027 * p_shine);
  float gleam = fillw(max(streak, (0.42 - grain) * 0.35), 0.09);
  vec2 grid = q * p_drops + s;
  vec2 id = floor(grid);
  float r = hash21(id);
  vec2 bead = fract(grid) - vec2(0.35 + 0.3 * r, 0.35 + 0.3 * hash21(id + 3.8));
  bead.y *= 1.25;
  float rad = 0.12 + 0.17 * r;
  float spot = max(length(bead) - rad, 0.61 - r);
  float rim = max(spot, min(rad * 0.81 - length(bead) + 0.16 * bead.y, length(bead + vec2(0.075, -0.105)) - 0.108));
  float dew = fillw(rim / p_drops, 0.045);
  float mask = fillw(pool + 0.045, 0.14) * (1.0 - split);
  vec3 light = mix(c0, c1, clamp(0.5 + 0.42 * sin(19.0 * line) + 0.5 * dew, 0.0, 1.0));
  return vec4(light, max(dew, gleam) * mask);
}`,
});
