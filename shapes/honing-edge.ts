import { defineShape } from '../core/index.ts';

/** The bevel turns up into the point. In tape mode the left grip becomes the reel. */
export const honingEdge = defineShape({
  name: 'honing-edge',
  about: 'Pinned knife handle and polished bevel, or a tape reel with extending graduations.',
  params: { travel: 0, tape: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    float front = p_travel;
    if (p_tape > 0.5) {
      float reel = length(vec2((x + 0.68) * 5.4, y)) - 0.88;
      float strip = max(max(-0.64 - x, x - front), abs(y + 0.31) - 0.43);
      float hook = max(abs(x - front) - 0.035, abs(y + 0.47) - 0.51);
      float tick = abs(fract((x + 0.36) * 12.0 + 0.5) - 0.5);
      float tall = step(0.5, cos((x + 0.36) * 25.13274));
      vec3 face = mix(c0, c1, step(tick, 0.12) * step(-0.3 - 0.22 * tall, y));
      if (hook < 0.0) face = c2;
      if (reel < 0.0) face = mix(c1, c2, step(abs(reel + 0.34), 0.105));
      float d = min(reel, min(strip, hook));
      return vec4(inked(face, d), fillw(d, 0.1));
    }
    float curve = pow(max(0.0, (x - 0.44) / 0.5), 2.3);
    float edge = y + 0.74 - 1.45 * curve;
    float steel = max(max(-0.46 - x, y - 0.71), -edge);
    float grip = length(vec2(max(abs(x + 0.71) - 0.155, 0.0) * 5.4, y - 0.22)) - 0.43;
    float guard = max(abs(x + 0.47) - 0.047, abs(y - 0.05) - 0.86);
    float pin = length(vec2((abs(x + 0.72) - 0.1) * 5.4, y - 0.22));
    float polish = 1.0 - smoothstep(0.02, 0.13, abs(x - front - 0.08 * y));
    vec3 metal = mix(c0, c2, 0.65 * polish + 0.24 * step(0.51, y));
    metal = mix(metal, c2, 1.0 - smoothstep(0.28, 0.32, edge));
    if (grip < 0.0) metal = mix(c1, c2, 1.0 - smoothstep(0.1, 0.16, pin));
    if (guard < 0.0) metal = mix(c1, c2, step(0.012, x + 0.47));
    float d = min(guard, min(grip, steel));
    return vec4(inked(metal, d), fillw(d, 0.12));
  }`,
});
