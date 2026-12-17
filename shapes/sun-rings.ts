import { defineShape } from '../core/define.ts';

export const sunFace = defineShape({
  name: 'solar-face',
  about: 'A hot disc with drifting granules and a bright scalloped limb.',
  params: { phase: 0, grain: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 tide = vec2(cos(p_phase), sin(p_phase));
    float r = length(uv);
    float cells = vnoise(uv * 6.0 + tide * 0.55 + PLAY * 9.0);
    float fleck = vnoise(uv * 17.0 - tide * 0.8 + cells * 1.5);
    float heat = (cells - 0.5) * 0.6 + (fleck - 0.5) * 0.4;
    float d = r - 0.84 - heat * p_grain * 0.055;
    float edge = smoothstep(0.23, 0.87, r + p_grain * heat * 0.52);
    if (EDGE < 0.2) edge = floor(edge * 3.0 + 0.5) / 3.0;
    vec3 body = mix(c1, c0, edge);
    body = mix(body, c2, smoothstep(0.70, 0.81, r - heat * p_grain * 0.3) * 0.8);
    body = mix(body, c1, smoothstep(-0.055, -0.023, d));
    return vec4(inked(body, d * 1.8), fill(d));
  }`,
});

export const sunRays = defineShape({
  name: 'solar-needles',
  about: 'Uneven needles of sunlight projecting from the limb.',
  params: { phase: 0, rays: 18, length: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.283185;
    float fan = 0.5 + 0.5 * cos(a * p_rays + 0.65 * sin(a * 5.0 + p_phase));
    float reach = p_length * (0.68 + 0.21 * sin(a * 7.0 - p_phase) + 0.11 * cos(a * 3.0));
    float tip = 0.48 + reach * pow(fan, 2.2);
    float d = max(0.417 - r, r - tip);
    float haze = EDGE * 0.5 * halo(abs(r - 0.44), 0.26) * smoothstep(0.33, 0.44, r);
    return vec4(mix(c0, c1, smoothstep(0.46, 0.72, r)), max(fillw(d, 0.13), haze));
  }`,
});

export const sunPeel = defineShape({
  name: 'solar-peel',
  about: 'A luminous shell lifts first at one end, opens along its seam and unwinds into a tapered curl.',
  params: { age: 0, angle: 0, start: 0.3, reach: 0.84, width: 0.035, peel: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) - p_angle;
    float s = fract(a / 6.283185);
    float t = p_age;
    float open = smoothstep(0.31, 1.0, t) * p_peel;
    float lift = smoothstep(0.0, 1.0, t + 0.22 * p_peel * (s - 0.5));
    float end = 1.0 - 0.12 * open;
    float tip = smoothstep(end - 0.12, end, s);
    float track = mix(p_start, p_reach, lift) + 0.075 * tip * open;
    float tail = smoothstep(0.0, 0.10, s - open * 0.86);
    float head = 1.0 - smoothstep(end - 0.055, end, s);
    float envelope = smoothstep(0.0, 0.11, t) * (1.0 - smoothstep(0.77, 1.0, t));
    float taper = p_peel > 0.0 ? tail * head * envelope : 1.0;
    float w = p_width * (0.89 + 0.24 * cos(a - 0.9)) * (1.0 + tip * open * 1.6);
    float d = abs(r - track);
    float band = stroke(d, w * taper);
    float bloom = EDGE * 0.52 * taper * halo(d, w * 1.8);
    vec3 tint = mix(c0, c1, 0.5 + 0.5 * cos(a + 1.4));
    tint = mix(tint, c2, max(tip * open, 0.6 * (1.0 - smoothstep(0.0, w * 0.26, d))));
    return vec4(tint, max(band, bloom) * smoothstep(0.0, 0.18, taper));
  }`,
});
