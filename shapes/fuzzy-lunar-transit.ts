import { defineShape } from '../core/define.ts';

export const lunarMist = defineShape({
  name: 'transit-mist',
  about: 'A falloff of moonlight from the limb out through a bank of haze.',
  params: { reach: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float t = max(0.0, (r * (1.0 + p_reach) - 1.0) / p_reach);
  float soft = 0.46 * (1.0 - smoothstep(0.0, 1.0, t)) * exp(-2.3 * t);
  float a = EDGE > 0.2 ? soft : fillw((t - 0.24) * p_reach, 0.15);
  float inner = fillw(0.97 / (1.0 + p_reach) - r, 0.12);
  return vec4(mix(c0, c1, smoothstep(0.0, 0.54, t)), a * inner);
}`,
});

export const lunarTerrain = defineShape({
  name: 'transit-terrain',
  about: 'Lunar highlands with dark seas, foreshortened basins and sunlit crater lips.',
  params: { relief: 0.68, tilt: 0, grain: 4 },
  glsl: `float basin(vec2 p, vec2 center, float radius) {
  vec2 q = p - center;
  q += center * dot(q, center) * 0.85;
  float d = length(q) / radius;
  float lip = smoothstep(0.77, 0.94, d) - smoothstep(0.94, 1.14, d);
  return (1.0 - smoothstep(0.57, 1.02, d)) * (0.34 + 0.17 * q.y / radius) - 0.33 * lip;
}
vec4 shape(vec2 uv) {
  vec2 p = rot2(p_tilt) * (uv / 0.92);
  float r = length(p);
  float z = sqrt(max(0.0, 1.0 - r*r));
  vec2 rock = p * (1.28 - 0.28 * z) + vec2(p_grain, 1.7);
  float noiseRock = fbm(rock * 4.1);
  float seas = smoothstep(0.46, 0.65, noiseRock + 0.09 * p.y);
  float pits = basin(p, vec2(-0.53, 0.41), 0.205) + basin(p, vec2(0.51, 0.37), 0.14)
             + basin(p, vec2(-0.31,-0.58), 0.115) + basin(p, vec2(0.64,-0.38), 0.21)
             + basin(p, vec2(0.36,-0.56), 0.066) + basin(p, vec2(-0.74,0.09), 0.09);
  float rockTone = p_relief * (0.58 * seas + pits + 0.19 * (vnoise(rock * 31.0) - 0.5));
  float shade = clamp(0.16 + rockTone + 0.51 * (1.0 - z) - 0.14 * uv.y + 0.11 * uv.x, 0.0, 1.0);
  if (EDGE < 0.2) shade = floor(shade * 5.0 + 0.5) / 5.0;
  vec3 stone = mix(c0, c1, smoothstep(0.0, 0.67, shade));
  float lowlands = p_relief * seas * 0.72;
  float limb = smoothstep(0.32, 0.92, shade);
  stone = mix(stone, c2, mix(limb, 1.0, lowlands));
  stone = mix(stone, c0, smoothstep(0.946, 1.0, r) * 0.84);
  float edge = length(uv) - 0.92;
  return vec4(inked(stone, edge), fillw(edge, 0.18));
}`,
});

export const transitShadow = defineShape({
  name: 'transit-penumbra',
  about: 'A round umbra with a turbulent, out-of-focus penumbra clipped to the illuminated surface.',
  params: { x: 0, y: 0, spot: 0.25, softness: 0.8, grain: 4, shade: 0.045, cover: 1, inset: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv / 0.92 - vec2(p_x, p_y)) / p_spot;
  float mist = vnoise(q * 3.6 + vec2(p_grain, 0.8 * U)) - 0.5;
  float d = length(q) + mist * 0.25 * p_softness;
  float fringe = smoothstep(1.0 - p_softness, 1.0 + p_softness, d);
  float mask = fillw(length(uv) - 0.92 + p_inset, 0.18);
  vec3 pigment = mix(c0, c1, 0.2 + 0.7 * fringe) * p_shade;
  float density = (1.0 - fringe) * p_cover;
  if (EDGE < 0.2) {
    float grain = vnoise(q * 11.0 + vec2(p_grain, 0.0)) - 0.5;
    float band = clamp(density + grain * 0.36 * fringe * sqrt(density), 0.0, 1.0);
    pigment = mix(mix(c1, c2, 0.42), pigment, band);
    density = step(0.15, band);
  }
  return vec4(pigment, mask * density);
}`,
});
