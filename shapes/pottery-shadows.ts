import { defineShape } from '../core/define.ts';

export const potteryShelf = defineShape({
  name: 'pottery-shelf',
  about: 'A bevelled wooden ledge with two triangular wall brackets and a grain line.',
  params: { depth: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y + 0.26;
    float x = abs(uv.x);
    float top = p_depth * 0.64;
    float edge = -p_depth * 0.62;
    float face = edge - 0.094;
    float board = max(max(y - top, face - y), x - 0.93 + 0.4 * max(0.0, y - edge));
    float pin = abs(x - 0.64);
    float bracket = max(max(pin - 0.055, face - 0.215 - y), y - face - 0.048);
    float brace = max(max(abs(x - 0.44 - (face - y)) - 0.039, x - 0.64), y - face - 0.038);
    float d = min(board, min(bracket, brace));
    vec3 wood = c1 * (0.52 + 0.18 * step(0.62, x));
    float grain = 0.009 * sin(uv.x * 14.0) + 0.004 * sin(uv.x * 31.0);
    vec3 plank = mix(c1, c0, 0.32 + 0.3 * smoothstep(face, edge, y));
    plank *= 1.0 - 0.32 * stroke(y - edge + 0.057 + grain, 0.008);
    wood = mix(wood, plank, fillw(face - y, 0.1));
    wood = mix(wood, mix(c0, c2, 0.41 + 0.22 * (y / p_depth)), fillw(edge - y, 0.1));
    wood = mix(wood, c2, 0.82 * stroke(y - edge, 0.013));
    return vec4(inked(wood, d * 2.8), fillw(d, 0.15));
  }`,
});

// Height is measured from the foot to the mouth. Use the same turned profile for the
// projected silhouettes so even the flared lips follow the pottery as the light moves.
const vessel = `
  float jar(vec2 q, float neck) {
    float h = clamp(q.y, 0.0, 1.0);
    float shoulder = sqrt(max(0.0, 1.0 - pow(abs(h - 0.395) * 1.97, 2.0)));
    float r = mix(shoulder, neck, smoothstep(0.59, 0.86, h));
    r += 0.07 * (1.0 - smoothstep(0.02, 0.07, h));
    float body = max(abs(q.x) - r, 2.6 * max(-q.y, q.y - 1.0));
    float rim = length(vec2(max(0.0, abs(q.x) - neck - 0.032), (q.y - 0.974) * 2.85)) - 0.112;
    return min(body, rim);
  }
`;

export const thrownClay = defineShape({
  name: 'thrown-clay',
  about: 'Wheel-thrown jar with a recessed mouth, slip bands and a moving terminator.',
  params: { x: 0, height: 0.8, radius: 0.2, neck: 0.52, sun: 0.5, band: 0.08 },
  glsl: `${vessel}
  vec4 shape(vec2 uv) {
    vec2 q = (uv - vec2(p_x, -0.26)) / vec2(p_radius, p_height);
    float d = jar(q, p_neck) * p_radius;
    float side = q.x * p_sun;
    float curve = q.y + 0.054 * (1.0 - q.x * q.x);
    float band = stroke((curve - 0.59) * p_height, p_band * p_height);
    band = max(band, stroke((curve - 0.59 - p_band * 0.5 - 0.04) * p_height, 0.012));
    vec3 clay = mix(c0, c2, band);
    float light = 0.47 - side * 0.86 + 0.25 * q.y - 0.35 * q.x * q.x;
    float softness = 0.012 + EDGE * 0.24;
    float shade = 1.0 - smoothstep(0.38 - softness, 0.38 + softness, light);
    vec3 paint = mix(clay, mix(c1, clay, 0.19) * 0.69, shade);
    paint = mix(paint, c2, 0.42 * smoothstep(0.9 - softness, 0.9 + softness, light));
    paint *= 1.0 - 0.28 * (1.0 - smoothstep(0.015, 0.18, q.y));
    paint *= 1.0 - 0.35 * stroke((q.y - 0.91) * p_height, 0.023);
    float mouth = (length(vec2(q.x / p_neck, (q.y - 0.987) * 35.0)) - 1.0) * 0.036;
    paint = mix(paint, c1 * 0.26, fillw(mouth, 0.08));
    return vec4(inked(paint, d * 2.85), fillw(d, 0.12));
  }`,
});

export const jarCast = defineShape({
  name: 'jar-cast',
  about: 'A sheared pottery shadow, softening away from its base on the wall.',
  params: { x: 0, height: 0.8, radius: 0.2, neck: 0.52, sun: 0.5, blur: 0.05 },
  glsl: `${vessel}
  vec4 shape(vec2 uv) {
    float h = (uv.y + 0.26) / (p_height * 1.22);
    float outward = max(0.0, sign(p_x) * p_sun);
    float shift = p_sun * (0.07 + 0.39 * h) * p_height * (1.0 - 0.48 * outward);
    vec2 q = vec2((uv.x - p_x - shift) / (p_radius * 1.03), h);
    float d = jar(q, p_neck) * p_radius;
    float penumbra = p_blur * (0.2 + 0.8 * clamp(h, 0.0, 1.0));
    float a = EDGE > 0.2 ? 0.62 * (1.0 - smoothstep(-penumbra, penumbra, d)) : fillw(d + penumbra * 0.23, 0.2);
    return vec4(mix(c0, c1, 0.21), a);
  }`,
});

export const ledgeShade = defineShape({
  name: 'ledge-shade',
  about: 'Contact shade that stretches away from the foot over the shelf surface.',
  params: { x: 0, radius: 0.2, sun: 0.5, depth: 0.16, strength: 1, blur: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
    float travel = p_sun * (1.0 - 0.52 * max(0.0, sign(p_x) * p_sun));
    vec2 q = uv - vec2(p_x + travel * 0.085 * p_strength, -0.26 - p_depth * 0.09 * p_strength);
    float r = p_radius * 0.89 + 0.082 * abs(travel);
    float d = length(q / vec2(r, p_depth * 0.34)) - 1.0;
    float w = p_blur * 4.2;
    if (EDGE > 0.2) return vec4(c0, 0.87 * p_strength * (1.0 - smoothstep(-w, w, d)));
    return vec4(mix(c1, c0, p_strength), fillw((d + 1.0 - p_strength) * 0.1, 0.1));
  }`,
});
