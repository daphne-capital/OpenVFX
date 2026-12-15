// Custom shape for ambient.bunker-door-unseal: a circular bunker hatch rubber gasket ring
// with segmented steel latch clamp lugs and organic pressurized mist turbulence around the seal.
import { defineShape } from '../core/define.ts';

/**
 * Circular mechanical gasket ring with segmented clamp lugs and a bright pressurized inner seam.
 * - c0: outer rubber gasket / mist bleed collar (primary)
 * - c1: bright pressurized seam slit (core)
 * - c2: steel latch clamp lugs and pressurized vent collar accents (accent)
 * Clean on flat themes (EDGE < 0.2): thins away cleanly without grey fade bands or pixel checkers.
 */
export const gasketSeal = defineShape({
  name: 'gasket-seal',
  about: 'A circular bunker hatch gasket ring with segmented steel clamp lugs and an organic pressurized seam.',
  params: {
    radius: 0.66,
    width: 0.12,
    clamps: 8,
    lug: 0.085,
    turbulence: 0.35,
    bloom: 1.0,
    phase: 0.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Organic pressure ripple along the rubber gasket edge, wrapped cleanly on the unit circle.
  vec2 unit = vec2(cos(ang), sin(ang));
  float n1 = vnoise(unit * 3.4 + vec2(p_phase * 5.0 + U * 1.6, p_phase * 3.0 - U * 1.1));
  float n2 = vnoise(unit * 6.8 - vec2(U * 2.4, p_phase * 4.0));
  float ripple = (n1 * 0.65 + n2 * 0.35 - 0.5) * 0.06 * p_turbulence;

  float halfW = p_width * 0.5;
  float rRing = r - (p_radius + ripple);
  float dRing = abs(rRing) - halfW;

  // Segmented steel clamp lugs seated slightly toward the outer rim of the gasket perimeter.
  float count = max(1.0, floor(p_clamps + 0.5));
  float cell = 6.2831853 / count;
  float shift = p_phase * cell;
  float k = floor((ang - shift) / cell + 0.5);
  float ca = k * cell + shift;
  vec2 dir = vec2(cos(ca), sin(ca));
  vec2 tanDir = vec2(-dir.y, dir.x);
  vec2 rel = uv - dir * (p_radius + halfW * 0.28);

  // Clamp block protrudes slightly beyond the gasket rim so hardware reads crisply from frame one,
  // and thins away together with the gasket band.
  float wScale = clamp(p_width / 0.11, 0.0, 1.45);
  float lugR = halfW * 0.7 + p_lug * 0.72 * wScale;
  float lugT = p_lug * 0.56 * (0.38 + 0.62 * wScale);
  vec2 q = vec2(abs(dot(rel, dir)) - lugR, abs(dot(rel, tanDir)) - lugT);
  float dLug = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);

  // Flat themes clip cleanly once thinner than ~1.5 pixels so there is no dotted ink or checker ghost.
  float alive = mix(step(0.75 * px, halfW), 1.0, step(0.2, EDGE));
  float ringCov = fill(dRing) * alive;
  float lugCov = fillw(dLug, max(lugR * 1.8, 0.045)) * alive;
  float solid = max(ringCov, lugCov);

  // Annular pressurized mist halo around the gasket ring on soft themes only (never fills the hatch centre).
  float outerFade = 1.0 - smoothstep(0.84, 1.0, r);
  float innerClear = smoothstep(p_radius * 0.25, p_radius * 0.72, r);
  float mistHalo = EDGE * p_bloom * 0.62 * halo(max(dRing, 0.0), halfW * 2.6 + 0.09) * outerFade * innerClear * (0.72 + 0.56 * n1);
  float cover = max(solid, mistHalo);

  // Colouring: c0 outer gasket collar, c1 hot pressurized inner slit, c2 clamp lugs & outer vent edge.
  float slit = 1.0 - smoothstep(0.0, max(halfW * 0.56, 0.004), abs(rRing));
  vec3 ringCol = mix(c0, c1, slit * (0.52 + 0.38 * EDGE));
  float outerBevel = smoothstep(0.0, max(halfW, 0.004), rRing);
  ringCol = mix(ringCol, c2, outerBevel * 0.34);

  // Scale distance for ink outline so thinning bands never turn all-black in toon.
  float dMin = min(dRing, dLug);
  float inkScale = max(1.0, 0.075 / max(halfW, 1e-4));
  vec3 bodyCol = mix(ringCol, c2, clamp(lugCov * (1.0 - slit * 0.35), 0.0, 1.0));
  vec3 inkedCol = inked(bodyCol, dMin * inkScale);

  // Blend annular mist halo tint into the solid inked body.
  vec3 haloCol = mix(c0, c2, 0.35);
  vec3 finalRgb = mix(haloCol, inkedCol, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
