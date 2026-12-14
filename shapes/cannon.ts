// Directional muzzle flame tongue and forward-rolling billowing smoke vortex ring for heavy cannon blasts.
// Painted strictly with c0, c1, c2 and theme ink/edge macros; zero alpha well before quad edges.
import { defineShape } from '../core/define.ts';

/** A long directional cannon muzzle flame stabbing out along +x with breech side lobes. */
export const cannonFlame = defineShape({
  name: 'cannon-flame',
  about: 'A long directional tongue of cannon muzzle fire stabbing along +x with hot core, primary flame body and deeper secondary licks.',
  params: { flare: 1, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  // Normalised position along the flame tongue from breech (-0.78) to tip (+0.78).
  float t = clamp((uv.x + 0.78) / 1.56, 0.0, 1.0);
  float bulb = sin(pow(t, 0.52) * 3.14159265);
  float fScale = clamp(p_flare, 0.5, 1.35);
  float lanceW = (0.16 + 0.38 * bulb) * (1.0 - t * 0.86) * fScale;

  // Fiery turbulent licks along the tongue, kept bounded inside the quad.
  float lick = (vnoise(vec2(uv.x * 3.8 - U * 4.5 + fract(SEED) * 7.0, uv.y * 3.2 + 2.3)) - 0.5) * 0.14 * bulb;
  float dTongue = abs(uv.y) - max(0.0, lanceW + lick);
  float dEnds = max(-0.78 - uv.x, uv.x - 0.78);
  float dMain = max(dTongue, dEnds);

  // Bold swept muzzle-brake blast lobes fanning +/- y right at the barrel mouth.
  vec2 bp = vec2((uv.x + 0.60) * 1.9 + abs(uv.y) * 0.25, abs(uv.y) - 0.28);
  float dBrake = length(bp / vec2(0.32, 0.42 * fScale)) * 0.32 - 0.25;

  // Smooth union of main lance and side lobes.
  float k = 0.09;
  float h = clamp(0.5 + 0.5 * (dBrake - dMain) / k, 0.0, 1.0);
  float d = mix(dBrake, dMain, h) - k * h * (1.0 - h);

  // Inner white-hot core spear along the barrel axis.
  float coreW = max(0.0, lanceW * 0.54);
  float dCore = max(abs(uv.y) - coreW, max(-0.74 - uv.x, uv.x - 0.42));

  float bodyA = fill(d);
  float coreA = fillw(dCore, 0.35) * bodyA;

  // Fade outer halo strictly to 0 well before the quad border.
  float edgeFade = (1.0 - smoothstep(0.76, 0.94, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.94, abs(uv.y)));
  float bloomA = EDGE * 0.52 * p_bloom * halo(max(d, 0.0), 0.16) * edgeFade;
  float cover = max(bodyA, bloomA);

  // Colour layers: c1 blinding core spear, c0 blazing flame body, c2 rich deeper fiery outer edge and tip.
  float edgeBand = smoothstep(-0.18, -0.02, d) * 0.65 + smoothstep(0.55, 0.95, t) * 0.35;
  vec3 bodyCol = mix(c0, c2, EDGE > 0.2 ? clamp(edgeBand, 0.0, 1.0) : step(0.58, edgeBand));
  bodyCol = mix(bodyCol, c1, coreA * 0.94);
  vec3 outlined = inked(bodyCol, d);
  vec3 glowCol = mix(c0, c2, 0.35);
  vec3 finalCol = mix(glowCol, outlined, clamp(bodyA / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});

/** A billowing cloudy vortex smoke ring that rolls forward out of the barrel and widens as it travels. */
export const smokeRing = defineShape({
  name: 'smoke-ring',
  about: 'A billowing smoke vortex ring: c0 outer cloud, c1 bright rolling front rim, c2 hot firelit inner edge. Thins cleanly on flat themes.',
  params: { radius: 0.66, width: 0.32, roll: 0, puff: 1, heat: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Multi-lobe billowing cloud scallops around the ring circumference, rolling as it travels.
  vec2 nc = vec2(cos(ang) * 2.8 + fract(p_roll) * 4.0, sin(ang) * 2.8 + fract(SEED) * 6.0);
  float scallops = 0.045 * sin(ang * 7.0 + p_roll * 3.0) + 0.035 * cos(ang * 11.0 - p_roll * 2.0);
  float billow = (scallops + (vnoise(nc) - 0.5) * 0.13) * p_puff;
  float ringR = p_radius + billow;
  float dr = r - ringR;
  // Slightly wider puffy lobes where billow pushes outward.
  float w = p_width * (0.46 + 0.14 * clamp(billow * 5.0 + 0.5, 0.0, 1.0));
  float d = abs(dr) - w;

  // Fade outer glow cleanly to 0 before the quad border.
  float rimFade = 1.0 - smoothstep(0.76, 0.94, r);
  float solidBand = EDGE < 0.2
    ? stroke(dr, max(w, 0.75 * PIXEL)) * step(0.85 * px, w)
    : fill(d);
  float bloomA = EDGE * 0.44 * p_bloom * halo(max(d, 0.0), w * 1.2 + 0.05) * rimFade;
  float cover = max(solidBand, bloomA);

  // Two-tone cloud shading with bright firelit inner edge while freshly fired.
  float across = clamp(dr / max(w, 0.001) * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(c1, c0, EDGE > 0.2 ? across : step(0.42, across));
  float innerHot = clamp(1.0 - across * 1.5, 0.0, 1.0) * clamp(p_heat, 0.0, 1.0);
  col = mix(col, c2, innerHot * 0.85);

  // Proportional ink outline so thinning rings never turn all-ink on toon.
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  vec3 outlined = inked(col, inkD);
  vec3 finalCol = mix(c0, outlined, clamp(solidBand / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});
