import { defineShape } from '../core/define.ts';

// The rough edge and the staggered mortar lines belong to the receiving surface, not the cast.
export const whitewash = defineShape({
  name: 'flame-wall-whitewash',
  about: 'A patch of limewash with shallow joints showing through the plaster.',
  params: { grain: 0.55, white: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float grit = vnoise(uv * 39.0 + PLAY * 8.0);
    vec2 tile = uv * vec2(1.56, 3.45);
    tile.x += 0.5 * mod(floor(tile.y), 2.0);
    vec2 seam = abs(fract(tile + 0.5) - 0.5) / vec2(1.56, 3.45);
    float joint = fillw(min(seam.x, seam.y) - 0.006 - grit * 0.004, 0.08);
    float d = max(abs(uv.x) - 0.946, abs(uv.y) - 0.906) + (grit - 0.5) * 0.035;
    float shade = (0.09 * grit + 0.25 * joint + 0.11 * abs(uv.x)) * p_grain;
    vec3 lime = mix(c0, vec3(max(c0.r, max(c0.g, c0.b))), p_white * 0.88);
    // A supplied palette paints the cooler side walls and the light bouncing up the centre.
    float bounce = 1.0 - smoothstep(0.12, 0.84, abs(uv.x) + 0.24 * uv.y);
    vec3 wash = mix(lime, mix(c1, c2, bounce), (1.0 - p_white) * 0.58);
    vec3 plaster = mix(wash, c1, shade) * (1.0 - 0.62 * shade);
    return vec4(inked(plaster, d), fillw(d, 0.32));
  }`,
});

export const hearthSpill = defineShape({
  name: 'flame-wall-spill',
  about: 'Reflected firelight fans out from a low source just beneath the cast.',
  params: { reach: 0.6, pulse: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x / 0.92, (uv.y + 0.87) / (p_reach * p_pulse));
    float r = length(q) + 0.14 * q.y * sin(uv.x * 12.0 + p_pulse * 5.0);
    float d = max((r - 1.0) * 0.65, -0.88 - uv.y);
    float light = 1.0 - smoothstep(0.32, 1.0, r);
    vec3 tint = mix(c0, c1, light);
    tint = mix(tint, c2, 1.0 - smoothstep(0.02, 0.42, r));
    float coverage = EDGE > 0.2 ? light : 1.0;
    return vec4(inked(tint, 2.0 * d), fillw(d, 0.3) * coverage);
  }`,
});

// A rising bend travels from the broad root to each narrow tip. The offset soft cast
// uses the same field so it follows each fork, even when the play changes speed.
export const flameCast = defineShape({
  name: 'flame-wall-cast',
  about: 'Joined flame silhouettes taper into separately curling split tips.',
  params: { count: 5, reach: 1.48, curl: 0.12, phase: 0, time: 0, motion: 1, spread: 0, shade: 0.26 },
  glsl: `vec4 shape(vec2 uv) {
    float h = uv.y + 0.84;
    float x = uv.x - p_spread * (0.46 + h * 0.32);
    float d = 2.0;
    float pitch = 1.46 / p_count;
    for (int i = 0; i < 8; i++) {
      float j = float(i);
      if (j < p_count) {
        float root = (j - 0.5 * (p_count - 1.0)) * pitch;
        float seed = p_phase + j * 2.39;
        float wave = p_time + seed;
        float flick = 0.12 * sin(wave) + 0.065 * sin(2.0 * p_time - seed);
        float height = p_reach * (0.78 - 0.36 * abs(root) + 0.095 * cos(seed) + p_motion * flick);
        float t = clamp(h / height, 0.0, 1.0);
        float turn = mix(sin(seed - 5.0 * t), sin(wave - 6.0 * t), p_motion);
        float bend = p_curl * min(1.0, pitch * 2.65) * t * (turn + 0.28 * mix(sin(11.0 * t - seed), sin(11.0 * t - seed - p_time), p_motion));
        float dx = x - root - bend;
        float bulge = 0.78 + 0.2 * sin(9.0 * t - wave) * p_motion;
        float width = pitch * (1.0 - t) * bulge;
        float tongue = max(abs(dx) - width, h - height + abs(dx) * 1.6);
        float fork = abs(dx + (0.33 + 0.18 * t) * pitch * sin(seed)) - pitch * (0.36 - t * 0.53);
        d = min(d, min(tongue, max(fork, h - height * 0.67)));
      }
    }
    d = max(d - p_spread, max(-h, abs(uv.x) - 0.89));
    float edge = smoothstep(-0.16, 0.02, d);
    vec3 tint = mix(c0, c1, clamp(0.28 * h + 0.48 * edge, 0.0, 1.0));
    float blur = 0.03 + 0.07 * max(h, 0.0);
    float a = EDGE > 0.2 ? 1.0 - smoothstep(-blur, blur, d) : fillw(d, 0.25);
    return vec4(inked(tint * p_shade, d * 2.6), a);
  }`,
});
