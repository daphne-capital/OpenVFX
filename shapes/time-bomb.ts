// Time-bomb device shapes: the compact bomb casing with collar and bezel, and its blinking warning beacon.
import { defineShape } from '../core/define.ts';

/**
 * A compact stylized bomb casing with a top fuse collar, side lugs, circular beacon housing and metallic sheen.
 * c0 is the casing body (secondary), c1 is the collar and bezel trim (accent), c2 is the sheen and rising heat (primary).
 */
export const bombCasing = defineShape({
  name: 'bomb-casing',
  about: 'A stylized round bomb casing with a top fuse collar and recessed beacon housing; c0 body, c1 collar and bezel trim, c2 sheen and heat.',
  params: { radius: 0.58, heat: 0, swell: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float rad = p_radius * (1.0 + 0.14 * p_swell);
  float r = length(uv);
  float dBody = r - rad;

  // Top fuse collar cap sitting on the crown of the casing.
  vec2 cPos = uv - vec2(0.0, rad * 0.88);
  vec2 cHalf = vec2(rad * 0.30, rad * 0.16);
  vec2 cQ = abs(cPos) - cHalf;
  float dCollar = length(max(cQ, vec2(0.0))) + min(max(cQ.x, cQ.y), 0.0) - rad * 0.06;

  // Small horizontal mounting lugs on left and right sides so it reads immediately as a mechanical charge.
  vec2 lPos = vec2(abs(uv.x) - rad * 0.90, uv.y);
  vec2 lHalf = vec2(rad * 0.12, rad * 0.16);
  vec2 lQ = abs(lPos) - lHalf;
  float dLugs = length(max(lQ, vec2(0.0))) + min(max(lQ.x, lQ.y), 0.0) - rad * 0.04;

  float d = min(min(dBody, dCollar), dLugs);
  float bodyFill = fill(d);

  // Subtle soft-theme rim glow, smoothly tapered to 0 before the quad border so it never clips.
  float edgeFade = 1.0 - smoothstep(0.80, 0.98, r);
  float rimGlow = EDGE * p_bloom * (0.24 + 0.32 * p_heat) * halo(max(d, 0.0), 0.16) * edgeFade;
  float cover = max(bodyFill, rimGlow);

  // Trim regions painted with c1 (accent): top collar, side lugs, and a crisp bezel ring framing the centre beacon.
  float collarMask = 1.0 - smoothstep(-0.02, 0.03, dCollar - dBody);
  float lugMask = 1.0 - smoothstep(-0.02, 0.03, dLugs - dBody);
  float bezelRing = 1.0 - smoothstep(rad * 0.06, rad * 0.11, abs(r - rad * 0.56));
  float trim = clamp(max(max(collarMask, lugMask), bezelRing), 0.0, 1.0);

  // Upper-left metallic highlight crescent + rising seam heat near detonation (c2 = primary).
  float shade = clamp(dot(normalize(uv + vec2(0.0001)), vec2(-0.55, 0.83)), 0.0, 1.0);
  float sheen = smoothstep(0.32, 0.85, shade) * smoothstep(rad * 0.56, rad * 0.90, r) * (1.0 - collarMask);
  float rimHeat = p_heat * smoothstep(rad * 0.40, rad * 0.96, r);
  float hi = clamp(sheen * 0.72 + rimHeat * 0.85, 0.0, 1.0);

  vec3 baseCol = mix(c0, c1, trim);
  baseCol = mix(baseCol, c2, hi);
  vec3 filledCol = inked(baseCol, d);
  vec3 glowCol = mix(c1, c2, 0.45 + 0.55 * p_heat);
  vec3 finalRgb = mix(glowCol, filledCol, clamp(bodyFill / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * The blinking warning light mounted on the bomb face.
 * c0 is the warning lamp colour (bad), c1 is the hot centre (core), c2 is the outer bezel highlight (accent).
 */
export const bombBeacon = defineShape({
  name: 'bomb-beacon',
  about: 'A blinking warning light with a hot core and crisp bezel ring; c0 warning lamp, c1 hot centre, c2 bezel ring.',
  params: { radius: 0.34, hot: 0.6, bezel: 0.05, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float rad = max(p_radius, 0.001);
  float dLamp = r - rad;
  float lampFill = fillw(dLamp, max(rad * 1.5, 0.15));

  // Crisp outer ring hugging the lit lamp (clamped inside the bomb silhouette).
  float ringR = min(rad * 1.22, 0.72);
  float ringW = p_bezel;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float ringMask = step(0.6 * px, ringW * 0.5) * stroke(r - ringR, max(ringW * 0.5, 0.75 * PIXEL));

  // Controlled soft-theme radial halo so the casing silhouette stays readable beneath the glow.
  float edgeFade = 1.0 - smoothstep(0.78, 0.98, r);
  float haloA = EDGE * p_bloom * (0.24 + 0.42 * p_hot) * halo(max(dLamp, 0.0), rad * 1.05 + 0.09) * edgeFade;

  float solidPart = max(lampFill, ringMask);
  float cover = max(solidPart, haloA);

  // Hot bright centre inside the bad-role warning lamp when lit or swelling.
  float coreSpot = (1.0 - smoothstep(0.0, rad * (0.36 + 0.36 * p_hot), r)) * p_hot;
  vec3 lampCol = inked(mix(c0, c1, coreSpot), dLamp);
  vec3 solidCol = mix(c2, lampCol, clamp(lampFill / max(solidPart, 0.0001), 0.0, 1.0));
  vec3 glowCol = mix(c0, c1, p_hot * 0.32);
  vec3 finalRgb = mix(glowCol, solidCol, clamp(solidPart / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
