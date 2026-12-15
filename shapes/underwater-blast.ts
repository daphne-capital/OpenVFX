// Shapes for an underwater explosion:
// `gasCavity` draws the pulsing pale bubble sphere below the surface (swelling, pinching in collapse, and rebounding
// with frothy scalloped cells and specular sheen), and `waterDome` draws the delayed dome of water heaving up from the
// surface line above before splitting open into a bursting column of spray.
import { defineShape } from '../core/define.ts';

export const gasCavity = defineShape({
  name: 'gas-cavity',
  about:
    'A pulsing underwater bubble sphere: c0 primary body, c1 pale frothy core and highlight, c2 deep secondary shading. ' +
    'Animate radius to swell, collapse and swell again; raise pinch during collapse.',
  params: {
    radius: 0.74,
    pinch: 0,
    froth: 1,
    halo: 0.22,
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.001);
  float alive = step(0.02, p_radius) * (EDGE > 0.2 ? 1.0 : step(1.4 * px, p_radius));
  float len = length(uv);
  float ang = atan(uv.y, uv.x);
  float k1 = fract(p_phase * 7.3) * 8.0;
  float k2 = fract(p_phase * 17.1) * 8.0;
  float lobe = sin(ang * 5.0 + k1 + U * 4.0) * 0.045 + sin(ang * 9.0 - k2 - U * 6.0) * 0.025;
  float rEff = p_radius * (1.0 + lobe * p_froth);
  float d = len - rEff;
  float bodyA = fillw(d, 0.65) * alive;
  float rn = clamp(len / max(rEff, 0.01), 0.0, 1.0);
  // Cellular froth pattern inside the bubble sphere.
  float cellA = vnoise(uv * 5.5 + vec2(k1, -U * 3.5));
  float cellB = vnoise(uv * 11.0 + vec2(k2, U * 4.5));
  float foam = smoothstep(0.44, 0.78, cellA * 0.65 + cellB * 0.35) * p_froth;
  // Upper-left specular crescent and deep lower underside give the sphere clear underwater volume.
  vec2 hiPos = uv - vec2(-0.26, 0.28) * rEff;
  float hi = smoothstep(0.55 * rEff, 0.08 * rEff, length(hiPos));
  float shade = clamp(0.5 - 0.55 * (uv.y / max(rEff, 0.01)) + 0.35 * rn * rn, 0.0, 1.0);
  float rim = smoothstep(0.62, 0.96, rn);
  vec3 col = mix(c0, c2, shade * 0.68);
  col = mix(col, c1, clamp(hi * 0.72 + foam * 0.42 + rim * 0.48 + p_pinch * (1.0 - rn) * 0.75, 0.0, 1.0));
  float inkD = d * max(1.0, 0.14 / max(p_radius, 0.01));
  vec3 inkedCol = inked(col, inkD);
  float haloA = EDGE * 0.52 * halo(max(d, 0.0), max(p_halo, 0.04)) * alive;
  float a = EDGE > 0.2 ? max(bodyA, haloA) : bodyA;
  vec3 rgb = EDGE > 0.2 ? mix(mix(c0, c1, 0.4 + 0.4 * p_pinch), inkedCol, clamp(bodyA / max(a, 0.001), 0.0, 1.0)) : inkedCol;
  return vec4(rgb, a);
}`,
});

export const waterDome = defineShape({
  name: 'water-dome',
  about:
    'A heaving dome of water rising above a surface line: c0 primary water body, c1 deep secondary base and ribs, c2 bright accent foam crest. ' +
    'Raise heave to swell upward, then burst to split the crown as spray erupts.',
  params: {
    heave: 0.95,
    halfW: 0.78,
    burst: 0,
    halo: 0.18,
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.001);
  float yBase = -0.58;
  float yLocal = uv.y - yBase;
  float hw = max(p_halfW, 0.02);
  float xn = clamp(uv.x / hw, -1.0, 1.0);
  float edgeMask = max(0.0, 1.0 - xn * xn);
  float k1 = fract(p_phase * 11.3) * 7.0;
  float ripple = (0.045 * sin(uv.x * 15.0 + k1) + 0.035 * vnoise(vec2(uv.x * 7.0 + k1, U * 3.0))) * p_heave * edgeMask;
  float arch = pow(edgeMask, 0.85) * p_heave + ripple;
  float crater = p_burst * p_heave * 0.9 * exp(-xn * xn * 5.0);
  float topY = max(0.0, arch - crater);
  float alive = step(0.025, p_heave) * (EDGE > 0.2 ? 1.0 : step(1.2 * px, topY));
  float dTop = yLocal - topY;
  float dBot = -yLocal;
  float dSide = abs(uv.x) - hw;
  float d = max(max(dTop, dBot), dSide);
  float bodyA = fillw(d, 0.48) * alive;
  float yFrac = clamp(yLocal / max(topY, 0.01), 0.0, 1.0);
  float ribs = smoothstep(0.38, 0.74, vnoise(vec2(uv.x * 8.5 + k1, yLocal * 2.5 - U * 4.5)));
  float crest = smoothstep(0.6, 0.95, yFrac);
  float baseLip = (1.0 - smoothstep(0.0, 0.16, yFrac)) * smoothstep(0.35, 0.92, abs(xn));
  float rimFoam = smoothstep(0.26, 0.82, p_burst) * exp(-xn * xn * 3.4) * smoothstep(0.28, 0.9, yFrac);
  vec3 col = mix(c1, c0, smoothstep(0.06, 0.64, yFrac));
  col = mix(col, c1, ribs * 0.32 * (1.0 - crest));
  col = mix(col, c2, clamp(crest * 0.86 + rimFoam * 0.68 + baseLip * 0.45, 0.0, 1.0));
  float inkD = d * max(1.0, 0.12 / max(p_heave, 0.01));
  vec3 inkedCol = inked(col, inkD);
  float haloA = EDGE * 0.42 * halo(max(d, 0.0), max(p_halo, 0.04)) * alive;
  float a = EDGE > 0.2 ? max(bodyA, haloA) : bodyA;
  vec3 rgb = EDGE > 0.2 ? mix(mix(c0, c2, 0.5), inkedCol, clamp(bodyA / max(a, 0.001), 0.0, 1.0)) : inkedCol;
  return vec4(rgb, a);
}`,
});
