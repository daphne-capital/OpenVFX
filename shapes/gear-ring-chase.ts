import { defineShape } from '../core/index.ts';

export const chaseWheel = defineShape({
  name: 'chase-wheel',
  about: 'A bevelled drive wheel with a pierced hub, tapered spokes and two teeth per lamp.',
  params: { count: 8, turn: 0, depth: 0.14, web: 0.068 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.000001) + 6.28318531 * (PLAY + p_turn);
    float pitch = 3.14159265 / p_count;
    float tooth = mod(a + pitch * 0.5, pitch) - pitch * 0.5;
    vec2 q = r * vec2(cos(tooth), abs(sin(tooth)));
    float root = 0.72;
    float tip = root + p_depth;
    float side = q.y - pitch * (0.235 - (q.x - root) * 0.43);
    float cog = min(r - root, max(side, q.x - tip));
    float rim = max(cog, 0.49 - r);
    float axis = mod(a + pitch, 2.0 * pitch) - pitch;
    float strut = abs(sin(axis)) * r - p_web * (0.8 + 3.0 * abs(r - 0.375));
    float spokes = max(strut, r - 0.54);
    float hub = r - 0.235;
    float body = max(0.104 - r, min(rim, min(hub, spokes)));
    float lightSide = 0.5 + 0.5 * cos(a - 2.2);
    float edge = 1.0 - smoothstep(0.012, 0.035, -body);
    float face = smoothstep(0.48, 0.5, r) * (1.0 - smoothstep(0.69, 0.71, r));
    vec3 metal = mix(c0, c1, 0.21 + 0.39 * lightSide + 0.27 * edge);
    metal = mix(metal, c0 * 0.53, face);
    metal = mix(metal, c2, 0.76 * stroke(r - 0.177, 0.035));
    metal = mix(metal, c1, 0.72 * stroke(r - 0.505, 0.018));
    metal = mix(metal, c2, 0.62 * smoothstep(tip - 0.045, tip - 0.026, q.x));
    return vec4(inked(metal, body * 2.1), fillw(body, 0.2));
  }`,
});

export const chasePulses = defineShape({
  name: 'chase-pulses',
  about: 'Circular stations light in sequence, each throwing a widening echo and a four-point glint.',
  params: { count: 8, turn: 0, phase: 0, chase: 2, lens: 0.11, reach: 0.2, calm: 0, echo: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float pitch = 6.28318531 / p_count;
    float a = atan(uv.y, uv.x + 0.000001) + 6.28318531 * (PLAY + p_turn);
    float station = floor(a / pitch + 0.5);
    float local = a - station * pitch;
    vec2 q = length(uv) * vec2(cos(local), sin(local)) - vec2(0.605, 0.0);
    float d = length(q);
    float t = fract(p_phase - station * p_chase / p_count);
    float wave = 0.5 - 0.5 * cos(6.28318531 * t);
    float hot = mix(wave * wave * wave, 0.38 + 0.25 * wave, p_calm);
    if (p_echo > 0.5) {
      float age = clamp((t - 0.39) / 0.56, 0.0, 1.0);
      float envelope = smoothstep(0.0, 0.16, age) * (1.0 - smoothstep(0.23, 1.0, age));
      float radius = mix(min(p_lens * 1.2, p_reach * 0.82), p_reach, age * (2.0 - age));
      float width = 0.032 * envelope;
      float ripple = stroke(d - radius, width) * smoothstep(0.02, 0.16, envelope);
      float haze = halo(d, p_lens * 1.85) * hot * 0.68 * EDGE;
      return vec4(mix(c0, c1, hot), max(ripple * (1.0 - 0.72 * p_calm), haze));
    }
    float lens = p_lens * (0.55 + 0.45 * hot);
    float ring = stroke(d - lens, p_lens * (0.24 + 0.16 * hot));
    float rays = (abs(q.x) + abs(q.y) + 3.8 * min(abs(q.x), abs(q.y)));
    float spark = fillw(rays - p_lens * (0.1 + 0.7 * hot), 0.12) * smoothstep(0.12, 0.45, hot);
    float bezel = stroke(d - lens, p_lens * (0.38 + 0.28 * hot));
    vec3 line = mix(c0 * (0.72 + hot * 0.75), c1, hot * 0.58);
    vec3 glowRing = mix(c2, line, ring);
    return vec4(mix(glowRing, c2, spark), max(bezel, spark));
  }`,
});
