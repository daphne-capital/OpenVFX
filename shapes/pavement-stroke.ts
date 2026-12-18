import { defineShape } from '../core/define.ts';

// All three passes use the same footprint, including the grain under the nib.
export const pavementStroke = defineShape({
  name: 'pavement-stroke',
  about: 'A painted arc with a granular edge, broken reflections on staggered paving and a hot nib.',
  params: { head: 1, tail: 0, start: 0, width: 0.13, grain: 0.5, courses: 8, bleed: 0.14, pass: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float radius = 0.71;
    float tau = 6.2831853;
    float phi = fract(atan(uv.x, uv.y + 0.00001) / tau + 1.0);
    float mid = (p_head + p_tail) * 0.5 + p_start;
    float along = abs(fract(phi - mid + 0.5) - 0.5) - (p_head - p_tail) * 0.5;
    float gap = max(0.0, along) * radius * tau;
    vec2 q = uv + PLAY * vec2(4.7, 2.2);
    float grit = vnoise(q * 57.0) - 0.5;
    float rough = (vnoise(q * 14.0) - 0.5) + grit * 0.75;
    float across = length(uv) - radius + p_grain * 0.025 * rough;
    float w = p_width * (0.5 + rough * p_grain * 0.23);
    float d = length(vec2(across, gap)) - w;
    if (p_pass < 0.5) {
      vec2 tile = uv * vec2(0.55, 1.0) * p_courses + PLAY;
      tile.x += 0.5 * mod(floor(tile.y), 2.0);
      vec2 joint = abs(fract(tile) - 0.5);
      float bevel = max(joint.x, joint.y);
      float block = hash21(floor(tile));
      float spill = p_bleed * (0.68 + 0.37 * block + rough * p_grain * 0.13);
      float edge = max(d - spill, (bevel - 0.454) / p_courses);
      float light = clamp(1.0 - max(d, 0.0) / spill, 0.0, 1.0);
      vec3 base = mix(c0, c1, 0.18 * block + 0.12 * light);
      vec3 tint = mix(base, c2, smoothstep(0.395, 0.47, bevel) * 0.48);
      float coverage = fillw(edge, 0.04);
      if (EDGE > 0.2) coverage *= light * (0.74 + block * 0.26);
      return vec4(tint, coverage);
    }
    if (p_pass < 1.5) {
      float ridge = abs(across + w * 0.22) / max(w, 0.001);
      vec3 paint = mix(c0, c1, smoothstep(0.42, 1.0, ridge));
      paint = mix(paint, c2, 1.0 - smoothstep(0.12, 0.35, ridge));
      float bloom = EDGE * 0.68 * halo(max(0.0, d), p_bleed * 0.74);
      return vec4(inked(paint, d * 3.8), max(fillw(d, 0.14), bloom));
    }
    float angle = tau * (p_head + p_start);
    vec2 point = radius * vec2(sin(angle), cos(angle));
    float tip = length(uv - point) - p_width * 0.61;
    vec3 hot = mix(c0, c1, smoothstep(-0.52 * p_width, 0.0, tip));
    return vec4(hot, max(fillw(tip, 0.12), EDGE * halo(max(tip, 0.0), p_width * 0.55)));
  }`,
});
