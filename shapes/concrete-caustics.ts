import { defineShape } from '../core/index.ts';

// The three passes share wall coordinates so the pores stay put as the light moves.
export const concreteLight = defineShape({
  name: 'concrete-light',
  about: 'Rough cast concrete, refracted light pools and their winding focal lines.',
  params: { band: 0, height: 0.64, ripples: 4.2, curl: 1.1, width: 1, drift: 1, grain: 0.72, stretch: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_height);
    vec2 seed = vec2(PLAY * 8.0, PLAY * 5.0);
    float grit = hash21(floor(uv * 94.0 + seed));
    float chips = vnoise(uv * 37.0 + seed);
    float edge = max(abs(q.x) - 0.94, abs(q.y) - 0.93) + 0.027 * (chips - 0.5);
    float surface = fillw(edge, 0.06);
    float seam = abs(abs(q.x + 0.09) - 0.52) - 0.009;
    float joint = min(seam, abs(q.y - 0.46) - 0.011);
    float holes = length(fract((q + vec2(0.09, 0.06)) * vec2(0.96, 1.0)) - 0.5);
    float relief = 1.0 - 0.57 * max(fillw(joint, 0.01), fillw(holes - 0.033, 0.04));
    if (p_band < 0.5 || p_band > 2.5) {
      float stone = vnoise(uv * 8.0 + seed) + 0.45 * vnoise(uv * 19.0 - seed);
      float shade = 0.57 + p_grain * (0.41 * (stone - 0.72) + 0.2 * (grit - 0.5) - 0.24 * step(chips, 0.18));
      shade += 0.14 * fillw(abs(joint - 0.014) - 0.007, 0.01);
      shade *= relief;
      vec3 cement = mix(c0, c2, 0.52) * shade;
      if (p_band > 2.5) return vec4(cement, surface * fillw(min(joint, holes - 0.033), 0.009));
      return vec4(inked(cement, edge), surface);
    }
    float t = 6.2831853 * (U + PLAY);
    vec2 tide = p_drift * vec2(sin(t), cos(t));
    vec2 v = uv - vec2(-0.13, 0.04) - 0.065 * tide;
    float angle = p_curl * (1.16 + 0.36 * tide.x) * exp(-3.8 * dot(v,v));
    vec2 w = vec2(v.x * cos(angle) - v.y * sin(angle), v.x * sin(angle) + v.y * cos(angle));
    w += 0.075 * sin(6.5 * w.yx + tide) + 0.028 * sin(14.0 * w + 5.0 * w.yx - tide.yx);
    vec2 f = w * vec2(1.0 / p_stretch, 1.0) * (3.141593 * p_ripples) + tide;
    float a = sin(f.y + 0.62 * sin(f.x + 0.85 * tide.x));
    float b = sin(f.x + 0.54 * cos(f.y - tide.y));
    float line = min(abs(a), abs(b) * p_stretch);
    float light = 0.52 + 0.26 * a + 0.18 * b + 0.12 * sin(4.0 * w.x + 7.0 * w.y - tide.y);
    float mask = length(q * vec2(1.05, 1.09)) + 0.064 * a + 0.04 * b;
    float depth = 1.0 - smoothstep(0.51, 1.01, mask);
    float textureGain = 1.0 + p_grain * (0.23 * (grit - 0.5) + 0.24 * (chips - 0.5));
    if (p_band < 1.5) {
      vec3 pool = mix(c1, c0, clamp(light, 0.0, 1.0));
      pool = mix(pool, c2, 0.34 * exp(-4.0 * line));
      float cover = EDGE > 0.2 ? depth * 0.77 : fillw(mask - 0.82, 0.04);
      return vec4(pool * textureGain * (0.54 + 0.29 * light), surface * cover);
    }
    float focus = 0.5 + 0.5 * sin(1.67 * f.x + 0.72 * f.y + tide.y);
    float d = line / (3.141593 * p_ripples) - p_width * (0.009 + 0.016 * focus);
    float shine = fillw(d, 0.045);
    if (EDGE > 0.2) shine = max(shine, 0.52 * halo(max(d, 0.0), 0.07));
    float rim = EDGE > 0.2 ? depth : fillw(mask - 0.87, 0.035);
    vec3 beam = mix(c1, c0, 0.44 + 0.56 * focus);
    beam = mix(beam, c2, fillw(d + 0.012, 0.02) * (0.35 + 0.58 * focus));
    return vec4(beam * textureGain, surface * shine * rim);
  }`,
});
