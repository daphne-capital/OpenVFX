// Shapes for smoke.chimney-smoke-backdraft-hex: sooty arched brick flue throat and scratched spiral ember sigil.
import { defineShape } from '../core/define.ts';

/** Sooty arched brick flue masonry wall backing the scratched chimney hex sigil. */
export const flueBrickThroat = defineShape({
  name: 'flue-brick-throat',
  about: 'A sooty arched chimney flue brick backing: c0 mortar & smoky soot sheen, c1 dark brickwork courses, c2 warm ember glow.',
  params: { rx: 0.72, ry: 0.76, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  // Arched chimney flue opening silhouette (flat hearth floor at bottom, arched brick throat above)
  vec2 p = vec2(uv.x / max(p_rx, 0.2), uv.y / max(p_ry, 0.2));
  float archD = length(vec2(p.x, max(p.y - 0.14, 0.0))) - 0.88;
  float floorD = -p.y - 0.82;
  float sideD = abs(p.x) - 0.88;
  float dArch = max(max(archD, floorD), sideD) * min(p_rx, p_ry);

  // Running-bond brick masonry courses etched across the sooty flue interior
  float rowH = 0.26;
  float rowIdx = floor((uv.y + 1.0) / rowH);
  float rowY = fract((uv.y + 1.0) / rowH);
  float stagger = 0.5 * mod(rowIdx, 2.0);
  float colX = fract((uv.x + 1.0) / 0.44 + stagger);

  float mortarW = max(0.08, 1.0 * PIXEL / rowH);
  float isH = 1.0 - smoothstep(0.0, mortarW, min(rowY, 1.0 - rowY));
  float isV = 1.0 - smoothstep(0.0, mortarW * 0.75, min(colX, 1.0 - colX));
  float isMortar = clamp(max(isH, isV), 0.0, 1.0);

  // Soot-darkened chimney interior recessed behind the brick arch so the glowing scratched sigil pops cleanly
  float brickShade = 0.76 + 0.24 * sin(rowIdx * 3.1 + floor((uv.x + 1.0) / 0.44 + stagger) * 5.7);
  float sootRecess = mix(0.56, 0.94, smoothstep(0.18, 0.72, length(uv)));
  float centerHeat = exp(-dot(uv, uv) * 3.8) * clamp(p_heat, 0.0, 1.8);
  float rimSoot = smoothstep(-0.26, -0.02, dArch);

  vec3 brickCol = c1 * (brickShade * sootRecess);
  vec3 wallCol = mix(brickCol, c0 * (0.78 * sootRecess), clamp(isMortar * 0.7 + rimSoot * 0.38, 0.0, 1.0));
  vec3 col = mix(wallCol, c2, clamp(centerHeat * (0.18 + 0.32 * isMortar), 0.0, 0.65));

  float a = max(fill(dArch), EDGE * (0.2 + 0.2 * min(p_heat, 1.4)) * halo(max(dArch, 0.0), 0.1));
  return vec4(inked(col, dArch * 1.15), a);
}`,
});

/** Progressively scratched spiral hex sigil carved into soot, dimming to glowing ember red when closed. */
export const sootSpiralSigil = defineShape({
  name: 'soot-spiral-sigil',
  about: 'A scratched chimney spiral hex sigil: c0 glowing scratched rune line, c1 smoky soot edge, c2 hot scratch tip and ember seal.',
  params: { progress: 1, turns: 2.25, heat: 1, settle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float aNorm = fract(ang / 6.2831853);
  float turns = clamp(p_turns, 1.4, 3.5);
  float maxR = 0.56;
  float drawn = clamp(p_progress, 0.0, 1.0);

  // Branchless Archimedean spiral SDF up to normalized arc progress drawn
  float n0 = clamp(floor((r / maxR) * turns - aNorm + 0.5), 0.0, turns);
  float t0 = (n0 + aNorm) / turns;
  float over = step(drawn, t0);
  float nUse = max(n0 - over, 0.0);
  float tUse = (nUse + aNorm) / turns;
  float rUse = maxR * clamp(tUse, 0.0, drawn);
  float dCurve = abs(r - rUse) + step(drawn + 0.002, tUse) * 2.0;

  // Glowing scratch tip bead racing along the spiral
  float tipAng = drawn * turns * 6.2831853;
  vec2 tipPos = vec2(cos(tipAng), sin(tipAng)) * (maxR * drawn);
  float dTip = length(uv - tipPos);

  float strokeW = max(0.052, 1.45 * PIXEL);
  float dSpiral = min(dCurve, dTip) - strokeW;

  // Enclosing outer 6-tick hex binding ring that snaps shut once the spiral nears completion (0.70 -> 1.0)
  float ringProg = smoothstep(0.7, 1.0, drawn);
  float ringR = 0.66;
  float ringW = max(0.042, 1.3 * PIXEL);
  float dRingFull = abs(r - ringR) - ringW;
  // 6 hex rune radial ticks notched onto the outer seal ring
  float hexTick = abs(sin(ang * 3.0));
  float isTickSector = 1.0 - smoothstep(0.06, 0.14, hexTick);
  float dTicks = max(abs(r - (ringR + 0.035)) - 0.055, (1.0 - isTickSector) * 0.2);
  float dOuter = min(dRingFull, dTicks) + step(ringProg, aNorm) * 2.0 + step(ringProg, 0.01) * 2.0;

  float dAll = min(dSpiral, dOuter);

  // Glowing hot scratch tip flare while actively scratching, cooling into a bold lingering ember line as p_settle -> 1
  float scratchFlare = exp(-pow(dTip / 0.15, 2.0)) * (1.0 - p_settle) * step(0.02, drawn);
  float coreLine = 1.0 - smoothstep(0.0, strokeW * 0.9, max(dAll + strokeW, 0.0));
  float outerMask = 1.0 - smoothstep(-0.015, 0.015, dOuter);

  // Colour roles: keep strong c0/c2 contrast against the c1 sooty bricks even after settling to ember glow
  vec3 settledCol = mix(c0, c2, clamp(0.28 + 0.28 * p_settle + 0.36 * outerMask, 0.0, 1.0));
  vec3 col = mix(c1 * 0.7, settledCol * (1.08 - 0.18 * p_settle), clamp(coreLine + 0.55, 0.0, 1.0));
  col = mix(col, c2 * (1.15 + 0.22 * min(p_heat, 1.5)), clamp(scratchFlare, 0.0, 1.0));

  float glowAmt = (0.42 + 0.34 * min(p_heat, 1.5)) * (1.0 - 0.25 * p_settle);
  float a = max(fillw(dAll, strokeW * 1.45), EDGE * glowAmt * halo(max(dAll, 0.0), 0.11));
  return vec4(inked(col, dAll * 1.35), a);
}`,
});
