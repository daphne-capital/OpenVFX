import { defineShape } from '../core/index.ts';

export const stageLight = defineShape({
  name: 'stage-light',
  about: 'A theatre lamp with a feathered shaft and a raking oval of light on the floor.',
  params: { shaft: 0, depth: 0.5, lean: 0.2, focus: 1, beam: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float aperture = p_focus;
    if (p_shaft > 0.5) {
      float h = clamp(uv.y, 0.0, 1.0);
      float x = uv.x - p_lean * h;
      float w = (0.74 - 0.52 * h) * aperture;
      float edge = abs(x) - w;
      float fade = smoothstep(0.0, 0.22, h) * (1.0 - smoothstep(0.54, 0.98, h));
      float streak = vnoise(vec2(x / max(0.1, w) * 8.0 + PLAY, 7.0));
      float light = (0.28 + 0.35 * streak) * fade * p_beam;
      if (EDGE <= 0.2) {
        float across = x / max(w, 0.1);
        float ray = min(abs(across + 0.78) - 0.075, abs(across - 0.65) - 0.11);
        float body = abs(across + 0.08) - 0.48;
        float top = 0.92 - 0.14 * across * across;
        float d = max(min(max(ray * w, h - top + 0.12), body * w), max(0.06 - h, h - top));
        return vec4(mix(c1, c0, 0.2 + 0.62 * fillw(ray, 0.08)), fillw(d, 0.22));
      }
      return vec4(mix(c1, c0, streak), light * fill(edge) * (1.0 - smoothstep(-0.19, 0.02, edge)));
    }
    vec2 floorUV = vec2(uv.x, uv.y / p_depth);
    float r = length(floorUV);
    float d = r - 0.79 * aperture;
    float rim = smoothstep(0.31, 0.79, r);
    float grain = vnoise(uv * vec2(28.0, 106.0) + PLAY * 13.0);
    vec3 pool = mix(c0, c1, 0.12 + 0.84 * rim);
    pool = mix(pool, c2, (1.0 - smoothstep(0.0, 0.66, r)) * 0.64);
    pool *= 0.84 + 0.2 * grain;
    if (EDGE <= 0.2) {
      pool = mix(c0, c1, 0.76 * smoothstep(-0.105, -0.098, d));
      pool = mix(pool, c2, 0.45 * fill(r - 0.48 * aperture));
      return vec4(inked(pool, d), fill(d));
    }
    float coverage = 0.84 * fill(d) + 0.16 * halo(max(d, 0.0), 0.15);
    return vec4(pool, coverage * (1.0 - 0.44 * rim));
  }`,
});

export const stageCross = defineShape({
  name: 'stage-cross',
  about: 'Two overlapping dry brush strokes with dragged ends, scraped pigment and a soft contact shadow.',
  params: { depth: 0.5, breadth: 0.13, wear: 0.7, shadow: 0, shade: 1, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_depth);
    q.x += q.y * p_skew;
    vec2 ab = vec2(q.x + q.y, q.x - q.y) * 0.707107;
    vec2 brush = abs(ab.y) < abs(ab.x) ? ab : vec2(ab.y, -ab.x);
    vec2 seed = vec2(PLAY * 17.0, PLAY * 11.0);
    float bristle = vnoise(brush * vec2(4.0, 68.0) + seed);
    float torn = vnoise(brush * vec2(15.0, 31.0) - seed);
    float edge = abs(brush.y) - p_breadth + (torn - 0.5) * 0.072 * p_wear;
    float end = abs(brush.x) - 0.77 + (bristle - 0.45) * 0.28 * p_wear;
    float d = max(edge, end);
    if (p_shadow > 0.5) {
      float shadow = fillw(d - 0.022, 0.35);
      if (EDGE > 0.2) shadow = 0.6 * shadow + 0.4 * halo(max(d, 0.0), 0.08);
      return vec4(c0 * p_shade, shadow);
    }
    float scratches = vnoise(vec2(q.x * 8.0, (q.y - 0.18 * q.x) * 56.0) + seed);
    float chip = (0.7 * scratches + 0.3 * torn) * p_wear * (1.15 - 0.24 * p_wear);
    d = max(d, (chip - 0.55) * 0.72);
    vec3 paint = mix(c0, c1, 0.57 * smoothstep(0.3, 0.86, bristle));
    paint = mix(paint, c2, smoothstep(0.39, 0.76, torn) * 0.55);
    return vec4(inked(paint, d * 2.4), fillw(d, 0.15));
  }`,
});
