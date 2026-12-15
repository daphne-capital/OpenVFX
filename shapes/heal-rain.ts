// Shapes for healing rain: a soft low cloud of healing light, a faint floor pool and a bright landing bloom.
import { defineShape } from '../core/define.ts';

/**
 * A low, billowy cloud of healing light hovering above the area. Overlapping puffs blend smoothly with smin into one
 * cohesive cloud silhouette that breathes gently over U (0..1) so looping layers join seamlessly. Soft themes draw a
 * seamless volumetric glow with a luminous underbelly; toon draws an iconic puffy inked cloud; pixel draws a crisp
 * solid cloud with no translucent dithering.
 */
export const healCloud = defineShape({
  name: 'heal-cloud',
  about: 'A soft, billowy healing cloud of light with gently breathing puffs and a glowing underbelly.',
  params: { billow: 1, pulse: 0.08, glow: 0.8, scale: 1 },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  float s = max(p_scale, 0.001);
  vec2 q = uv / s;
  float breath = sin(U * 6.2831853);
  float b = 0.78 + 0.22 * p_billow;
  float dy = 0.045 * p_pulse * breath;

  // Six smoothly blended puffs forming a fluffy, recognizable cloud crown above a soft flat underside.
  float d0 = length((q - vec2(0.0, 0.20 + dy)) / vec2(0.27, 0.40 * b)) - 1.0;
  float d1 = length((q - vec2(-0.29, 0.11 - dy * 0.7)) / vec2(0.23, 0.31 * b)) - 1.0;
  float d2 = length((q - vec2(0.29, 0.10 + dy * 0.7)) / vec2(0.23, 0.30 * b)) - 1.0;
  float d3 = length((q - vec2(-0.50, -0.04 + dy * 0.4)) / vec2(0.19, 0.23 * b)) - 1.0;
  float d4 = length((q - vec2(0.50, -0.04 - dy * 0.4)) / vec2(0.19, 0.23 * b)) - 1.0;
  float base = length((q - vec2(0.0, -0.10)) / vec2(0.62, 0.20)) - 1.0;

  float d = smin(d0 * 0.30, d1 * 0.24, 0.08);
  d = smin(d, d2 * 0.24, 0.08);
  d = smin(d, d3 * 0.19, 0.07);
  d = smin(d, d4 * 0.19, 0.07);
  d = smin(d, base * 0.22, 0.09);
  float flatBot = -q.y - 0.28;
  d = -smin(-d, -flatBot, 0.07);

  float edgeFade = (1.0 - smoothstep(0.82, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.97, abs(uv.y)));
  // In soft themes, blend the cloud body seamlessly into its mist halo with no hard inner seam; in flat themes, keep fill().
  float softBody = smoothstep(0.14, -0.10, d) * edgeFade;
  float body = mix(fill(d) * edgeFade, softBody, EDGE);
  float mist = EDGE * p_glow * 0.62 * halo(max(d, 0.0), 0.26) * edgeFade;
  float a = max(body, mist) * smoothstep(0.0, 0.08, p_scale);

  // Luminous underbelly highlight where light drops emerge, blending seamlessly across the soft cloud.
  float belly = smoothstep(0.38, -0.26, q.y) * smoothstep(0.76, 0.08, abs(q.x));
  vec3 tint = mix(c0, c1, belly * mix(0.36, 0.68, EDGE));
  vec3 col = inked(tint, d);
  return vec4(mix(mix(c0, tint, 0.45), col, clamp(body / max(a, 0.0001), 0.0, 1.0)), a);
}`,
});

/**
 * A faint pool of healing light lying flat on the floor under the cloud. Kept delicate so it supports the falling
 * rain and floor blooms rather than competing with them: soft radial glow in neon, light un-inked wash with a gentle
 * inner ring in toon, and a clean dotted shimmer rim in pixel (zero checkerboard dithering).
 */
export const healPool = defineShape({
  name: 'heal-pool',
  about: 'A faint ground pool of healing light under the cloud, soft in neon and clean in flat themes.',
  params: { radius: 0.78, rim: 0.045, fill: 0.2, shimmer: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float breath = 0.5 - 0.5 * cos(U * 6.2831853);
  float rad = p_radius * (1.0 + p_shimmer * (breath - 0.5));
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);

  if (PIXEL > 0.0) {
    // Crisp dashed shimmer rim in pixel art so it reads as a faint pool of light without dither blocks.
    float ang = atan(uv.y, uv.x) + U * 0.5235988;
    float dash = step(0.15, sin(ang * 12.0));
    float dRim = abs(r - rad) - max(p_rim * 0.55, PIXEL * 0.65);
    float a = fill(dRim) * dash * edgeFade;
    return vec4(c0, a);
  }

  float dRim = abs(r - rad) - p_rim * 0.5;
  float rimA = fill(dRim) * mix(0.62, 0.34, EDGE) * edgeFade;
  float softPool = EDGE * 0.42 * pow(clamp(1.0 - r / max(rad, 0.01), 0.0, 1.0), 1.45) * (0.85 + 0.15 * breath) * edgeFade;
  float toonWash = (1.0 - EDGE) * p_fill * fill(r - rad) * edgeFade;
  float glowA = EDGE * 0.30 * halo(max(dRim, 0.0), 0.18) * edgeFade;

  float a = max(max(rimA, glowA), max(softPool, toonWash));
  // Kept un-inked so the pool reads as a faint pool of light rather than a hard cartoon puddle.
  vec3 col = mix(c0, c1, 0.35 * (1.0 - smoothstep(0.0, rad, r)));
  return vec4(col, a);
}`,
});

/**
 * A bright floor bloom where a stronger healing drop lands: an expanding glowing ring around a soft radiant centre
 * flash. Drawn without heavy ink so thin expanding rings stay bright healing colour in cartoon themes too.
 */
export const healBloom = defineShape({
  name: 'heal-bloom',
  about: 'An expanding floor bloom where a brighter healing drop lands: vivid glowing ring and radiant core.',
  params: { radius: 0.65, width: 0.1, core: 0.45, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);
  float w = max(p_width, PIXEL * 1.1);
  float dRim = abs(r - p_radius) - w * 0.5;
  float rim = fill(dRim) * edgeFade;
  float haloA = EDGE * p_bloom * 0.65 * halo(max(dRim, 0.0), w * 1.8 + 0.06) * edgeFade;
  float center = p_core * (1.0 - smoothstep(0.0, max(0.05, p_radius * 0.9), r)) * mix(fill(r - p_radius * 0.45), 1.0, EDGE) * edgeFade;
  float a = max(max(rim, haloA), center);
  vec3 col = mix(c0, c1, clamp(0.45 + 0.45 * center, 0.0, 1.0));
  return vec4(col, a);
}`,
});
