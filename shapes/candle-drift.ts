import { defineShape } from '../core/define.ts';

// Use the same cross section on both sides of the waterline. The lower
// image samples the flame through successively steeper wave facets.
export const candleTongue = defineShape({
  name: 'candle-drift-tongue',
  about: 'A pear-shaped flame with a shared foot and two tips that can draw apart.',
  params: { bend: 0, fork: 0, wave: 0, shift: 0, phase: 0, mirror: 0, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 0.5 + (0.5 - p_mirror) * uv.y * 1.32;
    t += p_fork * smoothstep(0.16, 0.95, t) * (0.064 + 0.054 * sin(5.0 * uv.x + 6.0 * p_bend));
    float h = clamp(t, 0.0, 1.0);
    float a = p_phase + t * 31.0;
    float chop = sin(a) + 0.46 * sin(2.3 * a - 1.3 * p_phase);
    float x = uv.x - p_shift * (h - 0.4) - p_wave * chop * (0.44 + h);
    x -= p_bend * h * h + 0.05 * sin(6.28 * h) * h;
    float spread = p_fork * smoothstep(0.08, 0.65, h);
    float pin = abs(abs(x) - (0.40 - 0.14 * smoothstep(0.65, 1.0, h)) * spread);
    float radius = 0.72 * sqrt(h) * (1.0 - h) * (1.0 - 0.48 * spread);
    float d = max(pin - radius, max(-t, t - 1.0));
    float crest = 0.5 + 0.5 * cos(a - 0.7);
    float seam = p_wave * (0.37 * crest + 3.1 * pow(crest, 12.0));
    d += seam;
    float heat = (pin + seam) / max(0.012, radius) + 0.63 * h;
    vec3 col = mix(c0, c1, smoothstep(0.24, 0.68, heat));
    col = mix(col, c2, smoothstep(0.87, 1.25, heat));
    float body = fillw(d, 0.5);
    float veil = EDGE * p_haze * halo(max(d, 0.0), 0.27) * (1.0 - smoothstep(0.74, 0.99, abs(uv.y)));
    return vec4(mix(c1, inked(col, d), body), max(veil, body));
  }`,
});

export const votiveWax = defineShape({
  name: 'candle-drift-wax',
  about: 'Low votive with a rolled lip, running wax and one curled wick.',
  params: { skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float lid = length(vec2(q.x, (q.y - 0.29) * 4.0)) - 0.80;
    float wall = length(vec2(q.x, 4.0 * (q.y - clamp(q.y, -0.53, 0.29)))) - 0.80;
    float edge = 0.18 - 0.10 * (1.0 - q.x*q.x) - 0.42 * halo(abs(q.x + 0.39 + p_skew), 0.13)
               - 0.22 * halo(abs(q.x - 0.51), 0.08);
    vec3 wax = mix(c1, c0, (0.5 + 0.38 * cos(4.2*q.x + 1.1)) * (0.77 + 0.3*q.y));
    wax = mix(wax, c0, smoothstep(edge - 0.02, edge + 0.02, q.y));
    wax = mix(wax, mix(c2, c0, smoothstep(-0.22, -0.02, lid)), fillw(lid, 0.3));
    float wick = max(abs(q.x - 0.09 * sin(6.0 * (q.y - 0.26))) - 0.055, abs(q.y - 0.54) - 0.29);
    vec3 col = mix(inked(wax, wall), c1, fillw(wick, 0.11));
    return vec4(col, max(fillw(wall, 0.6), fillw(wick, 0.11)));
  }`,
});

// Three small facets share a strip of the wake and one draw call.
export const candleFacets = defineShape({
  name: 'candle-drift-facets',
  about: 'Staggered light slivers on opposite banks of a short wave train.',
  params: { phase: 0, marks: 3, motion: 1, side: 1, pitch: 0.5, thickness: 0.25, span: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 2.0;
    for (int i = 0; i < 3; i++) {
      float j = float(i);
      float wave = p_motion * cos(p_phase + 2.4 * j);
      float bank = p_side * (1.0 - 2.0 * mod(j, 2.0));
      float x = uv.x - bank * (0.28 + 0.11 * sin(p_phase + j * 3.7) * p_motion) - 0.07 * wave;
      float y = uv.y + (j - 1.0) * p_pitch;
      float s = x / (p_span * (1.0 + 0.52 * wave));
      float line = abs(y + 0.18 * p_thickness * s * s) + p_thickness * (s * s - 1.0);
      if (j < p_marks) d = min(d, line);
    }
    return vec4(mix(c0, c1, smoothstep(0.12, 0.65, abs(uv.x))), fillw(d, p_thickness));
  }`,
});

export const candleRipple = defineShape({
  name: 'candle-drift-ripple',
  about: 'A tapered crescent of light on a passing ripple.',
  params: { curl: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
    float d = abs(uv.y - p_curl * (uv.x * uv.x - 0.34)) + 0.51 * uv.x * uv.x - 0.40;
    return vec4(mix(c0, c1, smoothstep(0.1, 0.88, abs(uv.x))), fillw(d, 0.4));
  }`,
});
