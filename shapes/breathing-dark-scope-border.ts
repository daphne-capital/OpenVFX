import { defineShape } from '../core/index.ts';

export const scopeShade = defineShape({
  name: 'scope-shade',
  about: 'Eyepiece shadow with a feathered inner lip and a recessed outer barrel.',
  params: { radius: 0.72, softness: 0.12, tint: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / min(ASPECT, 1.0);
    float r = length(q);
    float d = r - p_radius;
    if (d < -2.0 * p_softness) return vec4(c0, 0.0);
    float lip = halo(max(0.0, -d), p_softness);
    float outside = fillw(-d, 0.08);
    float bevel = halo(abs(d - 0.072), 0.058);
    float bounce = (0.82 * q.y - 0.57 * q.x) / max(0.01, r);
    vec3 barrel = mix(c1, c0, smoothstep(-0.64, -0.23, bounce));
    barrel = mix(barrel, c2, smoothstep(0.23, 0.64, bounce));
    float recessed = mix(0.42, 0.88, p_tint);
    vec3 shade = mix(c0, barrel, outside) * p_tint * mix(recessed, 1.0, bevel);
    return vec4(shade, max(outside, lip * 0.88));
  }`,
});

export const scopeScale = defineShape({
  name: 'scope-scale',
  about: 'Graduated lens seat with mirrored coating reflections and long quarter divisions.',
  params: { radius: 0.72, weight: 0.014, divisions: 12, reflection: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / min(ASPECT, 1.0);
    float r = length(q);
    float d = r - p_radius;
    float w = p_weight;
    if (abs(d - w) > 4.5 * w + PIXEL) return vec4(c0, 0.0);
    float angle = atan(abs(q.y), abs(q.x) + 0.00001);
    float index = angle * (0.63661977 * p_divisions);
    float across = abs(fract(index + 0.5) - 0.5) * 1.57079633 * p_radius / p_divisions;
    float major = 1.0 - step(0.5, mod(floor(index + 0.5), 3.0));
    float tickWidth = max(PIXEL * 0.5, w * (0.58 + 0.36 * major));
    float ticks = fillw(max(across - tickWidth, abs(d - 2.3 * w) - w * (1.18 + major)), w);
    float rim = stroke(d, w * 1.22);
    float axis = 0.93 + (PLAY - 0.5) * 0.55;
    float sheen = abs(dot(q, vec2(cos(axis), sin(axis)))) / max(0.01, r);
    float glint = stroke(d + 1.55 * w, w * 0.7) * smoothstep(p_reflection, 1.0, sheen);
    vec3 metal = mix(c1, c0, sheen * sheen);
    return vec4(mix(metal, c2, max(ticks, glint)), max(max(rim, ticks), glint));
  }`,
});

export const scopeSight = defineShape({
  name: 'scope-sight',
  about: 'Open crosshair with stepped shoulders and paired range notches on each arm.',
  params: { radius: 0.72, reference: 0.72, gap: 0.12, weight: 0.014 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs((uv - ANCHOR) * vec2(ASPECT, 1.0)) / min(ASPECT, 1.0);
    float along = max(q.x, q.y);
    float across = min(q.x, q.y);
    if (across > 4.0 * p_weight + 1.5 * PIXEL) return vec4(c0, 0.0);
    float start = p_gap * p_reference;
    float t = (along - start) / (p_reference - start);
    float shoulder = smoothstep(0.47, 0.52, t);
    float w = p_weight;
    float wire = across - max(PIXEL * 0.55, w * (0.76 + 0.75 * shoulder));
    float range = max(abs(abs(t - 0.24) - 0.09) * p_reference - max(0.6 * w, PIXEL * 0.52), across - 2.55 * w);
    float edge = max(min(wire, range), max(start - along, along - p_radius));
    vec3 enamel = mix(c0, c1, shoulder);
    vec3 paint = mix(enamel, c2, 1.0 - smoothstep(0.0, 0.08, t));
    float keyline = max(PIXEL * 0.51, 0.48 * w);
    return vec4(paint * (0.16 + 0.84 * fillw(edge, w)), fillw(edge - keyline, w));
  }`,
});
