import { defineShape } from '../core/index.ts';

// The plate and its reflection share a cut edge, so the latter can play on its own.
export const dustyMetal = defineShape({
  name: 'dusty-metal',
  about: 'Chamfered brushed metal with slotted fasteners, or the sunlight reflected by its grain.',
  params: { height: 0.34, span: 0.85, grit: 0.5, shine: 0, travel: 0, beam: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(0.985 * uv.x + 0.172 * uv.y, 0.985 * uv.y - 0.172 * uv.x);
    vec2 edge = abs(q) - vec2(p_span, p_height);
    float d = max(max(edge.x, edge.y), (edge.x + edge.y + 0.105) * 0.7071);
    vec2 g = q * vec2(34.0, 39.0) + PLAY * 21.0;
    vec2 cell = floor(g);
    float grain = hash21(cell);
    vec2 jitter = vec2(hash21(cell + 4.0), hash21(cell - 11.0)) - 0.5;
    float dust = 1.0 - smoothstep(0.09, 0.33, length(fract(g) - 0.5 + jitter * 0.58));
    dust *= step(1.0 - p_grit, grain);
    float nick = vnoise(vec2(q.x * 6.0 + PLAY * 32.0, q.y * 156.0));
    float axis = q.x - 0.39 * q.y - p_travel;
    float beam = max(0.0, 1.0 - abs(axis) / p_beam);
    float lip = 1.0 - smoothstep(0.025, 0.045, -d);
    if (p_shine > 0.5) {
      float fleck = dust * smoothstep(0.03, 0.55, beam);
      float glint = beam * (0.32 + 0.68 * nick) + fleck + beam * lip;
      float hot = smoothstep(0.52, 0.94, glint);
      vec3 sun = mix(mix(c0, c1, beam), c2, hot);
      float amount = EDGE > 0.2 ? min(1.0, glint) : step(0.46, glint);
      return vec4(sun, fillw(d, 0.1) * amount);
    }
    float band = q.y / p_height - 0.24 * q.x;
    float reflection = 0.18 + 0.48 * smoothstep(-0.55, 0.48, band) - 0.4 * smoothstep(0.48, 0.54, band);
    float scratch = smoothstep(0.69, 0.81, nick);
    vec3 metal = mix(c0, c1, reflection) * (0.49 + 0.27 * nick);
    metal = mix(metal, c2, 0.28 * scratch + 0.09 * smoothstep(0.55, 0.86, band));
    metal = mix(metal, mix(c1, c2, 0.32), dust * 0.75);
    float facing = edge.x > edge.y ? -sign(q.x) : sign(q.y);
    metal = mix(metal, mix(c0 * 0.32, c2, 0.43 + facing * 0.39), lip);
    vec2 bolt = vec2(abs(q.x) - p_span + 0.135, q.y);
    float r = length(bolt);
    vec3 cap = mix(c0 * 0.42, c2, clamp(0.42 + 5.2 * bolt.y - 3.8 * bolt.x, 0.0, 1.0));
    float slot = max(abs(bolt.y - 0.55 * bolt.x) - 0.011, abs(bolt.x) - 0.045);
    cap = mix(cap, c0 * 0.18, fillw(slot, 0.025));
    metal = mix(metal, c0 * 0.23, fillw(r - 0.086, 0.08));
    metal = mix(metal, cap, fillw(r - 0.063, 0.05));
    return vec4(inked(metal, d), fillw(d, 0.12));
  }`,
});

export const sunCatch = defineShape({
  name: 'dusty-metal-sun-catch',
  about: 'A pair of tapered diffraction rays at a polished nick on the rim.',
  params: { reach: 0.35, width: 0.056, x: 0, y: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv - vec2(p_x, p_y);
    vec2 a = abs(vec2(0.985 * v.x + 0.172 * v.y, 0.985 * v.y - 0.172 * v.x));
    float r = length(v);
    float b = p_width * p_reach;
    float d = min(a.y + b * a.x / p_reach, a.x + b * a.y / (0.76 * p_reach)) - b;
    d = min(d, r - 1.45 * b);
    float star = fillw(d, b);
    float aura = EDGE > 0.2 ? 0.68 * halo(r, p_reach * 0.68) : 0.0;
    vec3 paint = mix(c0, c1, smoothstep(0.14, 0.85, star));
    paint = mix(paint, c2, 1.0 - smoothstep(b, b * 3.0, r));
    return vec4(paint, max(star, aura));
  }`,
});
