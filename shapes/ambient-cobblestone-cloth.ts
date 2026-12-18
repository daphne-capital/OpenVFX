import { defineShape } from '../core/index.ts';

export const streetSetts = defineShape({
  name: 'street-setts',
  about: 'Staggered worn cobbles with chipped bevels and an irregular perimeter.',
  params: { stones: 6, salt: 1, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv * vec2(0.5, 0.85) * p_stones;
    p += 0.048 * vec2(sin(5.0 * uv.y + p_salt), sin(7.0 * uv.x));
    float row = floor(p.y + 0.5);
    p.x += 0.49 * mod(row, 2.0);
    vec2 id = floor(p + 0.5);
    vec2 q = p - id;
    float seed = hash21(id + p_salt);
    vec2 centre = (id - vec2(0.49 * mod(row, 2.0), 0.0)) / (0.5 * p_stones);
    float edge = length(centre * vec2(1.0, 0.91));
    float cut = smoothstep(0.78, 1.23, edge + 0.22 * (seed - 0.5));
    float corner = 0.16 + 0.1 * seed;
    vec2 b = abs(q) - (0.47 - 0.38 * cut - corner);
    float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - corner;
    d += 0.052 * (vnoise(p * 5.0 + p_salt) - 0.5);
    float visible = (1.0 - step(1.065, edge)) * (1.0 - step(0.953, abs(centre.x)));
    d = max(d / p_stones, max(abs(uv.x) - 0.965, abs(uv.y) - 0.8));
    vec3 rock = mix(c0, c1, 0.2 + seed * 0.58);
    rock = mix(rock, c2, 0.16);
    float grey = (rock.r + rock.g + rock.b) / 3.0;
    rock = mix(vec3(grey), rock, mix(0.19, 0.88, p_tint));
    float bevel = smoothstep(-0.13, -0.01, d * p_stones);
    float value = 0.54 + seed * 0.26 + 0.14 * vnoise(p * 9.0);
    value += bevel * (q.y - 0.52 * q.x - 0.22);
    return vec4(inked(rock * value, 2.8 * d), visible * fillw(d, 0.11));
  }`,
});

export const looseFabric = defineShape({
  name: 'loose-street-fabric',
  about: 'One gathered end holds fast while a travelling billow lifts the other corner above its cast shadow.',
  params: { length: 0.73, breadth: 0.29, folds: 2.3, gust: 0.17, trim: 0.021, phase: 0, lean: 0.24, layer: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * U + p_phase;
    float shadow = 1.0 - step(0.5, p_layer);
    vec2 q = uv - shadow * vec2(0.027, -0.06);
    float s = clamp(q.x / (2.0 * p_length) + 0.5, 0.0, 1.0);
    float wind = 0.58 + 0.42 * sin(t - 1.4 * s);
    float billow = p_gust * s * wind;
    float wave = 8.7 * s - 2.0 * t;
    float rise = billow * (0.4 + 0.68 * sin(wave) + 0.22 * cos(1.7 * wave + 0.4 * t));
    float spine = q.x * p_lean + 0.053 * sin(6.0 * s + p_phase) - 0.04;
    q.y -= spine + mix(1.0, 0.58, shadow) * rise;
    float span = p_breadth * (0.92 - 0.26 * sin(4.3 * s) + 0.08 * sin(11.0 * s + p_phase));
    float v = q.y / span;
    float pleat = 6.2831853 * (0.5 * p_folds * v + 0.24 * sin(5.0 * s + v) + 0.14 * s);
    pleat += billow * 4.6 * sin(wave + v);
    float freeEnd = 0.046 * sin(5.2 * v + p_phase) + 0.027 * cos(9.0 * v + 0.7);
    float end = abs(q.x + 0.09 * q.y + freeEnd + billow * (0.55 + 0.35 * cos(wave + 2.8 * v))) - p_length;
    float side = abs(q.y) - span + 0.024 * sin(13.0 * s + 1.8 * v) + billow * 0.24 * sin(wave + v);
    float d = max(side, end);
    if (p_layer < 0.5) {
      return vec4(c0 * 0.19, fillw(d, 0.28));
    }
    float ridge = 0.5 + 0.5 * cos(pleat + 0.55 * sin(9.0 * s - 2.5 * v));
    float light = 0.51 + 0.4 * smoothstep(0.04, 0.82, ridge) + 0.09 * sin(pleat + 0.8) + 0.1 * sin(5.0 * s - v);
    light += billow * 0.78 * cos(wave + v);
    if (p_layer > 1.5) {
      float stripe = min(abs(d + 0.048), abs(end + 0.119) + 0.004);
      float border = max(stripe - p_trim * 0.5, d + 0.025);
      return vec4(mix(c0, c1, 0.33 * ridge) * (0.62 + 0.45 * light), fillw(border, 0.045));
    }
    vec3 dye = mix(c1, c0, smoothstep(0.02, 0.66, ridge));
    dye = mix(dye, c2, 0.46 * smoothstep(0.63, 1.0, ridge));
    return vec4(inked(dye * light, d), fillw(d, 0.18));
  }`,
});
