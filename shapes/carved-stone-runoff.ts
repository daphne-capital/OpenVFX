import { defineShape } from '../core/define.ts';

/** A chipped tablet with an incised flower, a double border and picked-out facets. */
export const rainRelief = defineShape({
  name: 'rain-relief',
  about: 'A pitted block with a rosette cut into the front face.',
  params: { petals: 8, radius: 0.54, grain: 1, neutral: 1 },
  glsl: `float slab(vec2 q) {
  vec2 b = abs(q);
  return max(max(b.x - 0.82, b.y - 0.83), (b.x + b.y - 1.49) * 0.7071);
}
float cut(vec2 q) {
  float r = length(q);
  float sector = 6.2831853 / p_petals;
  float a = mod(atan(q.y, q.x + 0.00001) + 0.5 * sector, sector) - 0.5 * sector;
  vec2 v = r * vec2(cos(a), abs(sin(a))) / p_radius;
  float leaf = (abs(v.x - 0.50) * 0.47 + v.y * p_petals * 0.125 - 0.134) * p_radius;
  float carving = min(abs(leaf), min(abs(r - p_radius * 0.91), abs(r - p_radius * 0.19)));
  float trim = abs(slab(q) + 0.135);
  return min(carving, trim);
}
vec4 shape(vec2 uv) {
  vec2 q = uv + PLAY * 6.0;
  float grit = hash21(floor(q * 112.0));
  float grain = vnoise(q * 24.0) - 0.5;
  float weather = vnoise(q * 6.0) - 0.5;
  float wear = p_grain * (0.031 * grain + 0.034 * weather + 0.007 * (grit - 0.5));
  float d = slab(uv) + wear;
  float bevel = fillw(d + 0.072, 0.12);
  vec2 sun = vec2(-0.014, 0.019);
  float face = 0.76 + 0.30 * (slab(uv + sun) - slab(uv - sun)) / 0.04;
  float groove = cut(uv) + 0.29 * wear;
  float ridge = cut(uv - sun) + 0.32 * wear;
  float light = fillw(ridge - 0.025, 0.05);
  float shade = fillw(groove - 0.021, 0.045);
  vec3 rock = mix(c0, c1, clamp(0.36 + weather * 0.46 + uv.y * 0.19, 0.0, 1.0));
  float lower = smoothstep(-0.45, 0.53, -uv.y + 0.24 * uv.x + 0.19 * weather);
  rock = mix(rock, c2, 0.15 + 0.38 * lower + 0.24 * shade + 0.16 * (1.0 - bevel));
  float value = mix(face, 0.92, bevel) + light * 0.24 - shade * 0.53;
  value += p_grain * (0.16 * grain + 0.24 * weather + (grit - 0.5) * 0.17);
  rock = mix(rock, vec3((rock.r + rock.g + rock.b) / 3.0), p_neutral);
  return vec4(inked(rock * max(0.11, value), d * 1.9), fillw(d, 0.2));
}`,
});

/** Each channel's wet footprint and its moving meniscus share the same meander. */
export const stoneRunlets = defineShape({
  name: 'stone-runlets',
  about: 'Uneven soak marks with narrow descending threads and beaded tips.',
  params: { count: 6, breadth: 1, bend: 1, phase: 0, soak: 1, tail: 0.4, film: 0, reverse: 1, neutral: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y * p_reverse;
  float t = (0.82 - y) / 1.64;
  float lane = 1.42 / p_count;
  float i = floor((uv.x + 0.71) / lane);
  float id = hash21(vec2(i + 3.0, PLAY * 17.0));
  float h = hash21(vec2(PLAY + 3.0, i + 8.0));
  float run = fract(p_phase * (1.0 + floor(h * 2.0)) + id * 3.0);
  float head = run * (1.08 + p_tail) - 0.025;
  float slope = vnoise(vec2(t * 8.0, id * 13.0)) - 0.5;
  float chip = vnoise(vec2(t * 38.0, h * 19.0)) - 0.5;
  float shift = (id - 0.5) * 0.25 + p_bend * (0.23 * slope + 0.058 * chip);
  float x = uv.x + 0.71 - (i + 0.5 + shift) * lane;
  float edge = max(max(abs(uv.x) - 0.71, abs(y) - 0.82), abs(uv.x) + abs(y) - 1.47);
  float w = lane * p_breadth * (0.11 + 0.085 * h) * (1.0 + chip * 0.43 - 0.29 * t);
  float behind = head - t;
  float wave = smoothstep(-0.035, 0.03, behind) * (1.0 - smoothstep(0.04, p_tail, behind));
  if (p_film < 0.5) {
    float reach = 0.48 + 0.66 * id + 0.2 * wave;
    float taper = 0.43 + 0.57 * smoothstep(0.0, 0.33, reach - t);
    float wide = w * p_soak * (1.13 + 0.42 * wave + 0.46 * slope + 0.15 * chip) * taper;
    float stain = length(vec2(x, max(t - reach, 0.0) * 1.25)) - wide;
    vec3 wet = mix(c0, c1, clamp(0.38 + 0.44 * slope + 0.18 * chip, 0.0, 1.0));
    wet = mix(wet, vec3((wet.r + wet.g + wet.b) / 3.0), p_neutral);
    wet *= 0.48 + 0.25 * smoothstep(0.0, wide, abs(x)) + 0.10 * chip;
    return vec4(wet, fillw(max(stain, edge), 0.12));
  }
  float bead = max(1.03 * w, 0.83 * PIXEL);
  float tip = length(vec2(x, behind * 1.14)) - bead;
  float line = max(abs(x) - max(w * (0.24 + 0.36 * wave), PIXEL * 0.48), max(-behind, behind - p_tail));
  float thread = min(tip, line);
  float spec = length(vec2(x + bead * 0.31, behind * 1.07 - bead * 0.32)) - bead * 0.36;
  vec3 water = mix(c0, c1, clamp(0.53 + x / max(w, 0.001) + 0.25 * chip, 0.0, 1.0));
  water = mix(water, c2, max(fillw(spec, 0.015), wave * smoothstep(0.0, 0.32, -x / w)));
  return vec4(water, fillw(max(thread, edge), 0.028));
}`,
});
