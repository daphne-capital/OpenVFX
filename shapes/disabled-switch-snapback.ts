import { defineShape } from '../core/define.ts';

export const switchBed = defineShape({
  name: 'switch-bed',
  about: 'A recessed capsule with a raised lip and a sliding pool of light under the thumb.',
  params: { span: 1, slide: 0, flare: 0, lip: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0 + p_span, 1.0);
    float d = length(vec2(max(0.0, abs(q.x) - p_span), q.y)) - 0.88;
    float well = length(q - vec2(p_slide, 0.0));
    float shade = smoothstep(-0.76, 0.74, q.y);
    vec3 bed = mix(c1, c0, 0.24 * (1.0 - shade) + 0.23 * (1.0 - smoothstep(0.7, 1.7, well)));
    bed = mix(bed, c2, p_flare * (0.52 + 0.28 * shade));
    vec3 rim = mix(c0, c2, 0.28 * shade + 0.68 * p_flare);
    vec3 paint = mix(rim, bed, fillw(d + p_lip, 0.18));
    return vec4(inked(paint, d), fillw(d, 0.42));
  }`,
});

export const switchThumb = defineShape({
  name: 'switch-thumb',
  about: 'A bevelled slider cap stamped with a closed padlock and keyhole.',
  params: { stamp: 1, glint: 0.4, flare: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float d = length(uv) - 0.93;
    float face = length(uv - vec2(0.0, 0.048)) - 0.824;
    vec3 metal = mix(c0, c2, 0.22 + smoothstep(-0.85, 0.88, uv.y) * 0.33 + p_flare * 0.22);
    vec3 paint = mix(c1, metal, fillw(face, 0.25));
    float shine = abs(length(uv) - 0.732) - 0.036;
    paint = mix(paint, c2, fillw(shine, 0.08) * smoothstep(0.73, 0.84, uv.y - uv.x * p_glint + 0.17));
    vec2 q = uv / p_stamp;
    vec2 b = abs(q + vec2(0.0, 0.142)) - vec2(0.31, 0.185);
    float body = length(max(b, vec2(0.0))) + min(max(b.x, b.y), 0.0) - 0.073;
    float arch = abs(length(vec2(q.x, max(q.y - 0.215, 0.0))) - 0.225) - 0.065;
    float lockD = min(body, max(arch, -q.y));
    float key = min(length(q + vec2(0.0, 0.105)) - 0.092, max(abs(q.x) - 0.045, abs(q.y + 0.206) - 0.075));
    float bright = smoothstep(0.38, 0.61, (metal.r + metal.g + metal.b) / 3.0);
    vec3 stamp = c1 * (1.0 - 0.7 * bright);
    paint = mix(paint, stamp, fillw(max(lockD, -key) * p_stamp, 0.12));
    return vec4(inked(paint, d), fillw(d, 0.33));
  }`,
});

export const switchPulse = defineShape({
  name: 'switch-pulse',
  about: 'A single thin contour radiating from a capsule.',
  params: { span: 1, radius: 0.9, width: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0 + p_span, 1.0);
    float d = length(vec2(max(0.0, abs(q.x) - p_span), q.y)) - p_radius;
    return vec4(mix(c0, c1, smoothstep(-0.7, 0.7, uv.x)), stroke(d, p_width));
  }`,
});
