import { defineShape } from '../core/define.ts';

export const contactPlate = defineShape({
  name: 'electrode-contact-plate', about: 'A brushed oval plate with a milled rim and travelling illumination.',
  params: { x: 0, y: 0, spread: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv + vec2(0.0, 0.14)) * vec2(1.0, 1.45);
    float r = length(q);
    float d = r - 0.93;
    float l = length((uv - vec2(p_x, p_y)) * vec2(1.0, 1.4));
    float pool = 1.0 - smoothstep(0.0, p_spread * 1.65, l);
    float trim = stroke(r - 0.856, 0.014) + stroke(r - 0.91, 0.019);
    float ticks = stroke(r - 0.804, 0.037) * smoothstep(0.94, 0.985, cos(32.0 * atan(q.y, q.x)));
    vec3 base = mix(c1, c0, 0.18 + 0.24 * (q.y + 0.94) + 0.48 * pool);
    base *= 0.53 + 0.39 * pool + 0.018 * cos(r * 33.0);
    float bevel = smoothstep(0.73, 0.86, r) * (1.0 - smoothstep(0.87, 0.93, r));
    base = mix(base, c2, min(0.86, 0.73 * pool + 0.33 * bevel + 0.4 * ticks));
    base = mix(base, mix(c0, c2, 0.5 + 0.5 * q.x), 0.8 * trim);
    return vec4(inked(base, d * 2.0), fillw(d, 0.13));
  }`,
});

export const floatingShadow = defineShape({
  name: 'electrode-floating-shadow', about: 'Foreshortened shadow under the wandering head.',
  params: { x: 0, y: 0, bulb: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
    float d = length((uv - vec2(p_x, p_y)) * vec2(0.86, 2.06)) - p_bulb;
    return vec4(mix(c0, c1, 0.12) * 0.19, max(fillw(d, p_bulb), EDGE * halo(max(d, 0.0), 0.07)));
  }`,
});

export const terminalShadow = defineShape({
  name: 'electrode-terminal-shadow', about: 'Three widening penumbras cast away from a common moving source.',
  params: { x: 0, y: 0, reach: 0.82, width: 0.054 },
  glsl: `vec4 shape(vec2 uv) {
    float shade = 0.0;
    for (int i = 0; i < 3; i++) {
      float k = float(i) - 1.0;
      vec2 foot = vec2(k * 0.322, -0.305 + 0.08 * abs(k));
      vec2 ray = (foot - vec2(p_x, p_y + 0.24)) * p_reach;
      vec2 local = uv - foot;
      float t = clamp(dot(local, ray) / max(0.001, dot(ray, ray)), 0.0, 1.0);
      float d = length(local - ray * t) - p_width * (0.96 + 0.49 * t);
      float a = max(fillw(d, 0.07), EDGE * halo(max(d, 0.0), 0.016 + 0.037 * t));
      shade = max(shade, a * (1.0 - 0.25 * t * EDGE));
    }
    float rim = length((uv + vec2(0.0, 0.14)) * vec2(1.0, 1.45)) - 0.89;
    return vec4(mix(c0, c1, 0.09) * 0.14, shade * fillw(rim, 0.08));
  }`,
});

export const terminalPins = defineShape({
  name: 'electrode-terminal-pins', about: 'Contact pegs with turned collars and highlights facing the moving tip.',
  params: { x: 0, y: 0, width: 0.054 },
  glsl: `vec4 shape(vec2 uv) {
    float k = clamp(floor(uv.x / 0.322 + 0.5), -1.0, 1.0);
    vec2 foot = vec2(k * 0.322, -0.305 + 0.08 * abs(k));
    vec2 q = uv - foot;
    float h = 0.205 - abs(k) * 0.053;
    float base = length(q * vec2(1.0, 2.4)) - p_width * 1.54;
    float shaft = length(vec2(q.x, 2.4 * (q.y - clamp(q.y, 0.0, h)))) - p_width;
    float cap = length((q - vec2(0.0, h)) * vec2(1.0, 2.35)) - p_width * 1.17;
    float d = min(base, min(shaft, cap));
    float side = clamp((p_x - foot.x) * 2.3, -1.0, 1.0);
    float shine = 1.0 - smoothstep(0.0, 0.69, abs(q.x / p_width - 0.57 * side));
    vec3 metal = mix(c1 * 0.46, c0, shine * 0.79 + 0.12);
    metal = mix(metal, c2, 0.88 * stroke(q.y - h * 0.72, 0.021));
    metal = mix(metal, mix(c2, c0, 0.41 + p_y), fillw(cap, 0.05));
    return vec4(inked(metal, d * 4.5), fillw(d, 0.062));
  }`,
});

export const probeSleeve = defineShape({
  name: 'electrode-probe-sleeve', about: 'A narrow conductor emerging from a ribbed insulator and ferrule.',
  params: { x: 0, y: 0, bulb: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_x, p_y + 0.42);
    q.x += q.y * p_x * 0.49;
    float a = abs(q.x);
    float neck = max(a - p_bulb * 0.34, abs(q.y - 0.13) - 0.13);
    float grip = max(a - 0.084, abs(q.y - 0.295) - 0.119);
    float flange = max(a - 0.106, abs(q.y - 0.197) - 0.022);
    float d = min(neck, min(grip, flange));
    float shine = 1.0 - smoothstep(0.0, 0.053, abs(q.x + 0.024));
    vec3 metal = mix(c1 * 0.42, c0, 0.18 + 0.78 * shine);
    float bands = step(0.48, cos(102.0 * q.y)) * step(0.238, q.y);
    metal = mix(metal, c1 * 0.37, bands * 0.83);
    metal = mix(metal, c2, fillw(flange, 0.05));
    return vec4(inked(metal, d * 4.0), fillw(d, 0.065));
  }`,
});

export const probeAura = defineShape({
  name: 'electrode-probe-aura', about: 'Pulsing plasma sheath and fine radial discharge points.',
  params: { x: 0, y: 0, bulb: 0.11, pulse: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(p_x, p_y + 0.42);
    float r = length(q) / p_bulb;
    float spikes = pow(abs(cos(5.0 * atan(q.y, q.x) + 3.0 * p_pulse)), 14.0);
    float d = r - (1.19 + 0.47 * spikes) * p_pulse;
    float a = max(0.92 * fillw(d * p_bulb, 0.09), EDGE * 0.72 * halo(max(0.0, r - 0.9), 1.15));
    return vec4(mix(c0, c1, 0.32 + 0.38 * spikes), a);
  }`,
});

export const probeTip = defineShape({
  name: 'electrode-probe-tip', about: 'Incandescent spherical tip with a curved hot spot and a coloured rim.',
  params: { x: 0, y: 0, bulb: 0.11, pulse: 1, boost: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - vec2(p_x, p_y + 0.42)) / p_bulb;
    float d = length(q) - 1.0;
    float light = length(q - vec2(-0.26, 0.31));
    vec3 body = mix(c2, c1, smoothstep(0.25, 1.08, light));
    vec3 hot = c0 + (c1 + c2) * p_boost;
    body = mix(body, hot, 1.0 - smoothstep(0.27, 0.8 * p_pulse, light));
    body = mix(body, c0, 0.52 * stroke(d + 0.09, 0.095));
    return vec4(inked(body, d), fillw(d * p_bulb, p_bulb));
  }`,
});
