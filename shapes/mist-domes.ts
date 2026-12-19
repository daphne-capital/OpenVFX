import { defineShape } from '../core/define.ts';

export const cupola = defineShape({
  name: 'mist-cupola',
  about: 'A fluted round roof over a drum of arched windows, cut off below the moving fog line.',
  params: { waterline: -0.6, ribs: 7, rise: 0.64, facing: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * p_facing;
  float y = uv.y;
  float cap = length(vec2(x / 0.84, max(y, 0.0) / p_rise));
  float roof = max((cap - 1.0) * 0.73, -y - 0.015);
  float wall = max(abs(x) - 0.772, max(y, -0.94 - y));
  float ledge = max(abs(x) - 0.891, abs(y + 0.023) - 0.046);
  float stem = max(abs(x) - 0.042, abs(y - p_rise - 0.041) - 0.074);
  float bead = length(vec2(x, y - p_rise - 0.102)) - 0.061;
  float edge = min(min(roof, wall), min(ledge, min(stem, bead)));
  float fog = p_waterline + 0.035 * sin(6.3 * x + 8.0 * PLAY) - y;
  float d = max(edge, fog);

  // Project equally spaced meridians onto the visible half of the roof.
  float span = sqrt(max(0.003, 1.0 - pow(clamp(y / p_rise, 0.0, 1.0), 2.0)));
  float lon = asin(clamp(x / (0.84 * span), -1.0, 1.0));
  float rib = abs(fract(lon * p_ribs / 3.14159 + 0.5) - 0.5);
  float key = clamp(0.37 + x * 0.7 + y * 0.52, 0.0, 1.0);
  float shine = smoothstep(0.58, 0.91, key);
  vec3 metal = mix(c0 * 0.45, c1, key);
  metal = mix(metal, c2, 0.83 * shine);
  metal = mix(metal, c2, 0.64 * fillw(rib - 0.054, 0.15) * span);
  metal = mix(metal, c2, 0.85 * fillw(cap - 1.0 - 0.006, 0.11) * smoothstep(0.93, 0.99, cap));

  float bay = mod(x + 0.105, 0.21) - 0.105;
  float arch = max(length(vec2(bay, max(y + 0.213, 0.0))) - 0.063, -0.436 - y);
  vec3 stone = mix(c0 * 0.36, c1, 0.49 + 0.24 * x);
  stone = mix(stone, c2, fillw(arch, 0.1));
  stone = mix(stone, c1, 0.7 * stroke(y + 0.497, 0.039));
  vec3 paint = mix(stone, metal, step(0.0, y));
  paint = mix(paint, mix(c0, c2, 0.58 + 0.38 * x), fillw(ledge, 0.12));
  paint = mix(paint, c2, step(p_rise, y));
  paint = mix(paint, c1, 0.52 * (1.0 - smoothstep(0.0, 0.38, -fog)));
  return vec4(inked(paint, edge * 1.9), fillw(d, 0.36));
}`,
});

export const morningBank = defineShape({
  name: 'morning-bank',
  about: 'A long low shelf of mist with scalloped sunlight and shearing horizontal streaks.',
  params: { drift: 0, curl: 1, density: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float a = x * 3.6 + p_drift;
  float roll = vnoise(vec2(a + 5.0, 2.3 + SEED * 4.0)) - 0.5;
  float billow = vnoise(vec2(2.6 * a + 11.0, 6.0 + SEED * 3.0)) - 0.5;
  float wave = p_curl * (0.31 * roll + 0.16 * billow + 0.04 * sin(3.8 * a));
  float y = uv.y - wave;
  float d = length(vec2(x * 1.08, y * 1.64)) - 0.96;
  float wisp = vnoise(vec2(a * 1.64 + 8.0, y * 5.0 + 9.0));
  d += 0.13 * (0.5 - wisp);
  float lightness = clamp(0.39 + 0.65 * y + 0.46 * (wisp - 0.5), 0.0, 1.0);
  vec3 vapor = mix(c0, c1, lightness);
  vapor = mix(vapor, c2, 0.64 * smoothstep(0.53, 0.92, lightness));
  float body = fillw(d, 0.44);
  float soft = 1.0 - smoothstep(-0.63, 0.14, d);
  float mask = mix(body, soft * p_density, smoothstep(0.2, 0.7, EDGE));
  return vec4(inked(vapor, d * 3.0), mask);
}`,
});
