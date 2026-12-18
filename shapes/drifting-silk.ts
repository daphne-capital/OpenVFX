import { defineShape } from '../core/index.ts';

// Lay out both the cloth and its embroidery in the same moving material coordinates.
export const driftingSilk = defineShape({
  name: 'drifting-silk',
  about: 'A billowing swatch with a turned hem and pinpricks of reflected light on the weave.',
  params: { layer: 0, breadth: 0.3, billow: 0.16, travel: 0.1, pleats: 3, columns: 7, jewel: 0.075, tempo: 2, calm: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float turn = 6.2831853;
    float t = turn * U;
    float phase = turn * PLAY;
    float gust = t + phase;
    vec2 q = uv - p_travel * vec2(sin(gust), 0.64 * cos(gust));
    float wave = mix(sin(q.x * 4.5 + phase), sin(q.x * 4.5 - t + phase), p_calm);
    float ripple = mix(cos(q.x * 8.0 + phase), cos(q.x * 8.0 + t + phase), p_calm);
    q.y -= 0.21 * q.x + p_billow * (wave + 0.24 * ripple);
    float halfWidth = p_breadth * (0.88 + 0.12 * ripple + 0.08 * q.x);
    float v = q.y / halfWidth;
    q.x += 0.085 * v + 0.05 * v * v * wave;
    float x = q.x / 0.715;
    float edge = max((abs(x) - 1.0) * 0.715, abs(q.y) - halfWidth);
    float fold = p_pleats * 3.14159265 * x + 1.2 * wave + v * (0.85 + 0.46 * ripple) + phase;
    float crest = 0.5 + 0.5 * sin(fold);
    if (p_layer < 0.5) {
      float sheen = pow(crest, 5.0) * (0.74 + 0.26 * cos(v * 3.0));
      float shade = 0.13 + 0.64 * crest + 0.14 * sin(2.0 * fold + 0.6) + 0.09 * v;
      if (EDGE < 0.2) {
        shade = floor(shade * 4.0 + 0.5) * 0.25;
        sheen = smoothstep(0.52, 0.6, sheen);
      }
      vec3 body = mix(c1, c0, clamp(shade, 0.0, 1.0));
      body = mix(body, c2, sheen * 0.82);
      return vec4(inked(body, edge), fillw(edge, 0.18));
    }
    if (p_layer < 1.5) {
      float inset = edge + 0.034;
      float trim = stroke(inset, 0.014);
      float stitch = stroke(inset + 0.024, 0.007) * smoothstep(-0.3, 0.0, cos(107.0 * q.x + 94.0 * q.y));
      return vec4(mix(c0, c1, crest), max(trim, stitch));
    }
    vec2 grid = vec2((x + 1.0) * 0.5 * p_columns, (v + 1.0) * 1.5);
    vec2 cell = floor(grid);
    float seed = hash21(cell + 17.0 * PLAY);
    float skew = hash21(cell + 7.0 + 11.0 * PLAY);
    vec2 pin = vec2(0.33 + 0.34 * seed, 0.33 + 0.34 * skew);
    vec2 spacing = vec2(1.43 / p_columns, 2.0 * halfWidth / 3.0);
    vec2 delta = (fract(grid) - pin) * spacing;
    float beat = 0.5 + 0.5 * cos(turn * (skew + 0.33 * seed) + p_tempo * t);
    float flash = mix(0.3, pow(beat, 4.0), p_calm);
    float radius = p_jewel * (0.24 + 1.02 * flash) * (0.8 + 0.4 * seed);
    vec2 room = spacing * min(pin, 1.0 - pin);
    vec2 d = abs(delta) * max(vec2(1.12, 0.9), vec2(radius) / (0.9 * room));
    float dist = (max(d.x, d.y) + 2.2 * min(d.x, d.y) - radius) * 0.52;
    float point = fillw(dist, 0.045);
    float rim = fillw(dist - 0.008, 0.045);
    float haloLight = halo(length(delta), radius * 1.28) * EDGE * 0.64;
    return vec4(mix(c1, c0, point), max(rim, haloLight) * fillw(edge, 0.04));
  }`,
});
