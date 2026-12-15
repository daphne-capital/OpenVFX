// Shapes for energy.force-push: a directional cone wavefront warp (for hosts with a scene image) and a matching curved
// translucent wavefront arc with a thin bright leading rim (for hosts without a scene image, and for reduced motion).
import { defineShape } from '../core/define.ts';

/**
 * Curved wavefront of bent air travelling outward along +x inside a cone. radius, width and strength are in effect
 * units; halfAngle is half the cone's angular spread in radians.
 */
export const forcePushWarp = defineShape({
  name: 'force-push-warp',
  about: 'A curved wavefront of refracted air moving along +x inside a cone, bending the scene behind it.',
  params: { radius: 1.5, width: 0.42, halfAngle: 0.58, strength: 0.14 },
  warp: true,
  glsl: `vec2 warp(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / max(UNIT, 0.00001);
  float r = length(q);
  float ang = acos(clamp(q.x / max(r, 0.0001), -1.0, 1.0));
  float x = (r - p_radius) / max(p_width, 0.001);
  float band = max(0.0, 1.0 - x * x);
  // Broad angular feather so the refracted air fades smoothly out to the cone edges with no pinch crease.
  float cone = 1.0 - smoothstep(p_halfAngle * 0.3, p_halfAngle * 1.18, ang);
  float inner = smoothstep(0.06, 0.26, r);
  float push = x * band * band * 3.5 * cone * inner;
  return (q / max(r, 0.0001)) * push * p_strength * UNIT * 0.5;
}`,
});

/**
 * Curved wavefront arc along +x: an aerodynamic translucent wake (c1 to c0) led by a thin bright rim (c0/c2).
 * In soft themes it draws as compressed refracted air with a crisp glowing rim; with crisp = 1 (flat/pixel themes)
 * it draws as a solid stepped crescent that leaves by thinning cleanly to zero so no alpha ghosts or checker dither appear.
 */
export const forceWaveArc = defineShape({
  name: 'force-wave-arc',
  about: 'A curved cone wavefront arc along +x: trailing translucent wake (c1 to c0) with a bright leading rim (c2).',
  params: {
    centerX: 1,
    radius: 1.5,
    width: 0.42,
    rim: 0.08,
    halfAngle: 0.58,
    crisp: 0,
    vis: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 edgeDist = 1.0 - abs(uv);
  float quadMask = smoothstep(0.0, 0.06, min(edgeDist.x, edgeDist.y));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(SIZE.y, 0.001);
  vec2 pos = uv * SIZE + vec2(p_centerX, 0.0);
  float r = length(pos);
  float ang = acos(clamp(pos.x / max(r, 0.0001), -1.0, 1.0));
  float angNorm = ang / max(p_halfAngle, 0.05);
  // Aerodynamic crescent taper: fuller at the nose (+x), tapering smoothly to razor-sharp cone tips.
  float taper = clamp(1.0 - angNorm * angNorm, 0.0, 1.0);
  float wakeTaper = pow(taper, 0.85);
  float rimTaper = sqrt(taper);
  float mode = step(0.5, p_crisp);
  float thinScale = mix(1.0, p_vis, mode);
  float bodyW = p_width * wakeTaper * thinScale;
  float rimW = p_rim * (0.35 + 0.65 * rimTaper) * thinScale;

  // Bow forward slightly at the nose so the front reads as pushed compressed air, not a geometric bracket.
  float bow = p_radius + 0.14 * p_width * taper;
  float rDist = r - bow;
  float bodyMid = bow - bodyW * 0.5;
  float dBody = (abs(r - bodyMid) - bodyW * 0.5) / sc;
  float angCap = (ang - p_halfAngle) * max(r, 0.2) / sc;
  float dArc = max(dBody, angCap);
  float dRim = max((abs(rDist) - rimW * 0.5) / sc, angCap);

  // Soft/neon mode: faint translucent air wake (c1 -> c0) with subtle compression ripple and a sharp bright leading rim.
  float wakeT = clamp((r - (bow - bodyW)) / max(bodyW, 0.001), 0.0, 1.0);
  float wakeShape = fillw(dArc, 0.5);
  float waveRib = 0.78 + 0.22 * cos(wakeT * 10.5 - U * 4.0);
  float softWake = wakeShape * (0.28 + 0.34 * wakeT) * waveRib * (0.4 + 0.6 * rimTaper);
  float coneFade = 1.0 - smoothstep(0.82, 1.02, angNorm);
  float rimLine = stroke(rDist / sc, (rimW * 0.48) / sc);
  float rimGlow = EDGE * 0.85 * halo(max(dRim, 0.0), (rimW * 2.1) / sc + 0.018);
  float softRim = max(rimLine, rimGlow) * coneFade;
  float softA = clamp(max(softWake, softRim), 0.0, 1.0) * p_vis * quadMask;
  // Trailing translucent wake carries c1 (secondary) across its back half into c0 (primary); bright leading rim gleams with c0 & c2 (accent).
  vec3 softWakeCol = mix(c1, c0, smoothstep(0.36, 0.84, wakeT));
  vec3 rimHighlight = mix(c0, c2, 0.42);
  vec3 softCol = mix(softWakeCol, rimHighlight, clamp(softRim * 0.92 + smoothstep(0.8, 1.0, wakeT) * 0.3, 0.0, 1.0));
  softCol = mix(softCol, c2, rimLine * coneFade * 0.52);

  // Crisp flat/pixel mode: solid stepped crescent (c1 trailing band, c0 mid body, c2 bright leading rim).
  float bodyWUv = bodyW / sc;
  float rimWUv = rimW / sc;
  float crispBody = fillw(dArc, 0.32) * step(1.5 * px, bodyWUv);
  float crispRim = fillw(dRim, 0.24) * step(1.3 * px, rimWUv);
  float crispA = max(crispBody, crispRim) * step(0.02, quadMask);
  vec3 crispBand = mix(c1, c0, step(0.38, wakeT));
  vec3 crispCol = mix(crispBand, c2, max(crispRim, step(0.74, wakeT)));
  float dOuter = min(dArc, dRim);
  float inkD = dOuter * max(1.0, 0.14 / max(bodyWUv, 0.001));
  vec3 crispInked = inked(crispCol, inkD);

  return vec4(mix(softCol, crispInked, mode), mix(softA, crispA, mode));
}`,
});
