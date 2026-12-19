import { defineShape } from '../core/define.ts';

// All three exposures use the same patch of paving, even as the lamp cuts out.
export const floorBand = defineShape({
  name: 'floor-band-flicker',
  about: 'A raked strip of projected light with a penumbra, recessed joints and broken specular streaks.',
  params: { pass: 1, power: 1, rake: 0.1, spread: 1, tiles: 6, offset: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float x = (uv.x - p_rake * y) / (1.0 - y * 0.16);
    float end = abs(x) - 0.71;
    float row = (y + 0.1) * 1.75;
    vec2 cell = vec2(uv.x * p_tiles * 0.66 / (1.0 - y * 0.24) + p_offset + 0.5 * floor(row), row);
    vec2 joint = abs(fract(cell + 0.5) - 0.5);
    float paving = smoothstep(0.009, 0.036, min(joint.x, joint.y));
    float stone = hash21(floor(cell) + vec2(p_offset, 3.0));
    float grain = vnoise(uv * vec2(21.0, 56.0) + p_offset);
    float level = p_power * (0.84 + 0.16 * stone);
    bool flatStyle = EDGE <= 0.2;
    float d = max(end, abs(y) - 0.30);
    if (p_pass < 0.5) {
      float r = p_spread * (0.12 + 0.12 * level);
      float dist = length(max(vec2(end * 2.6, abs(y) - 0.24), vec2(0.0)));
      float light = halo(dist, r) * smoothstep(0.0, 0.19, 1.0 - abs(uv.x));
      float cover = flatStyle ? fillw(dist - r * (0.35 + 0.16 * grain), 0.2) * step(0.4, paving) : light * (0.45 + 0.55 * paving) * level * 0.78;
      vec3 spill = mix(c0, c1, 0.33 * level);
      return vec4(flatStyle ? spill * (0.42 + 0.58 * level) : spill, cover);
    }
    if (p_pass < 1.5) {
      float feather = 1.0 - smoothstep(0.0, 0.32, abs(y));
      float hot = level * (0.28 + 0.64 * feather + 0.18 * grain);
      vec3 rgb = mix(c1, c0, smoothstep(0.05, 0.65, hot));
      rgb = mix(rgb, c2, smoothstep(0.56, 1.03, hot) * 0.85);
      float cover = fillw(d, 0.34) * (flatStyle ? step(0.42, paving) : (0.2 + 0.8 * paving) * (0.23 + 0.77 * level));
      if (flatStyle) rgb *= 0.36 + 0.64 * level;
      return vec4(mix(rgb, inked(rgb, d), 0.24), cover);
    }
    vec2 grit = vec2(uv.x * 8.0, y * 37.0) + p_offset;
    float sheen = vnoise(grit) * 0.74 + grain * 0.26;
    float edge = max(end + 0.018, abs(y + 0.042) - 0.21 * level);
    float flecks = max(edge, 0.77 - 0.24 * level - sheen);
    return vec4(mix(c0, c1, stone * 0.32), fillw(flecks, 0.055) * step(0.58, paving) * (flatStyle ? 1.0 : level));
  }`,
});
