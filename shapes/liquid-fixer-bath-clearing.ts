// Custom shapes for liquid.fixer-bath-clearing: the glassy fixer tray plate, the organic milky gelatin emulsion
// draining outward from a chosen corner, and the specular glassy sheen revealed across the cleared sheet.
// All geometry stays well inside the quad borders so glow halos never clip, and flat themes draw crisp clear glass
// rims and solid cel-shaded emulsion bands with zero grey ghosts.
import { defineShape } from '../core/define.ts';

const TRAY_SDF = `
float sdTray(vec2 p, vec2 b, float cr) {
  vec2 d = abs(p) - max(b - vec2(cr), vec2(0.001));
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - cr;
}
`;

/**
 * The rectangular darkroom glass plate / fixer tray frame with a crisp bevelled rim, subtle inner glass reflection
 * bands, and crystal-clear interior that shines cleanly once the milky gelatin drains away.
 * Paint with color 'secondary', color2 'primary', color3 'accent'.
 */
export const fixerTrayPlate = defineShape({
  name: 'fixer-tray-plate',
  about: 'A rounded glass plate and bevelled darkroom fixer tray frame that reveals a clean glassy sheet as the bath clears.',
  params: { clarity: 0.5, scale: 1, sheen: 1, px: 0 },
  glsl: `${TRAY_SDF}
vec4 shape(vec2 uv) {
  float sc = clamp(p_scale, 0.0, 1.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));
  if (sc <= (cel > 0.5 ? 0.18 : 0.05)) return vec4(c0, 0.0);

  vec2 halfBox = vec2(0.82, 0.74) * sc;
  float dTray = sdTray(uv, halfBox, 0.14 * sc);
  float trayMask = mix(fillw(dTray, 0.26), step(dTray, 0.0), hard);

  // Crisp double-bevelled glass tray rim (outer lip + thin inner glass bevel).
  float rimW = (hard > 0.5 ? max(0.068, PIXEL * 1.45) : 0.062) * sc;
  float dRim = abs(dTray + rimW * 0.5) - rimW * 0.5;
  float rimMask = mix(fillw(dRim, 0.24), step(dRim, 0.0), hard);

  // Thin static glassy reflection bands tucked across the clear pane so the cleared tray reads as glass, not an empty box.
  float cl = clamp(p_clarity, 0.0, 1.0);
  float diag = (uv.x * 0.72 + uv.y * 0.69) / max(sc, 0.1);
  float glassBar1 = mix(
    smoothstep(-0.08, 0.04, diag) * (1.0 - smoothstep(0.16, 0.28, diag)),
    step(-0.02, diag) * (1.0 - step(0.14, diag)),
    cel
  );
  float glassBar2 = mix(
    smoothstep(0.32, 0.40, diag) * (1.0 - smoothstep(0.46, 0.54, diag)),
    step(0.36, diag) * (1.0 - step(0.43, diag)),
    cel
  );
  float glassBars = max(glassBar1, glassBar2) * trayMask * smoothstep(0.15, 0.65, cl);

  // Soft outer rim glow bounded inside quad borders.
  float edgeMargin = (1.0 - smoothstep(0.84, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.80, 0.96, abs(uv.y)));
  float haloAmt = (1.0 - cel) * halo(max(dTray, 0.0), 0.15) * 0.45 * edgeMargin * sc;

  // Flat themes: crisp solid rim + solid diagonal glass reflection bars over a truly clear glass interior (zero opaque slab!).
  // Soft themes: delicate translucent glass tint + crisp bevelled rim + glossy reflection bands.
  float floorA = cel > 0.5 ? glassBars : trayMask * (0.14 + 0.14 * cl + glassBars * 0.28 * clamp(p_sheen, 0.25, 1.8));
  float a = clamp(max(max(floorA, rimMask), haloAmt), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 glassCol = mix(c0 * 0.72, c1 * 0.9, 0.45 + 0.35 * cl);
  glassCol = mix(glassCol, c2 * 0.92, glassBars * (cel > 0.5 ? 0.62 : 0.72));
  vec3 rimCol = mix(c0, c1, 0.52);
  rimCol = mix(rimCol, c2, 0.24 * cl);
  vec3 col = mix(glassCol, rimCol, rimMask);
  if (uStyle.z > 0.0 && rimMask > 0.05) {
    col = inked(col, dTray);
  }
  return vec4(col, a);
}`,
});

/**
 * The cloudy milky gelatin film sitting over the tray that thins and drains outward from a chosen corner (`angle`),
 * leaving a glowing opalescent clearing front along its receding boundary.
 * Paint with color 'primary', color2 'secondary', color3 'accent'.
 */
export const fixerMilkFilm = defineShape({
  name: 'fixer-milk-film',
  about: 'A cloudy gelatin milk film inside a fixer tray that drains outward from one corner with a scalloped clearing front.',
  params: { clear: 0, scale: 1, angle: 0.785, density: 1, wave: 1, rim: 1, px: 0 },
  glsl: `${TRAY_SDF}
vec4 shape(vec2 uv) {
  float cl = clamp(p_clear, 0.0, 1.0);
  float sc = clamp(p_scale, 0.0, 1.0);
  if (cl >= 0.995 || sc <= 0.05) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));

  vec2 halfBox = vec2(0.79, 0.71) * sc;
  float dTray = sdTray(uv, halfBox, 0.12 * sc);
  float insideTray = mix(fillw(dTray, 0.24), step(dTray, 0.0), hard);
  if (insideTray <= 0.002) return vec4(c0, 0.0);

  vec2 pNorm = uv / max(sc, 0.1);
  vec2 baseHalf = vec2(0.79, 0.71);
  vec2 dir = vec2(cos(p_angle), sin(p_angle));
  vec2 corner = dir * baseHalf;
  float distFromCorner = length(pNorm - corner);
  vec2 np = pNorm * 2.6 + vec2(fract(PLAY * 7.13) * 6.0, fract(PLAY * 13.7) * 6.0);
  float n1 = fbm(np - dir * cl * 1.15);
  float n2 = fbm(np * 1.8 + vec2(3.1, -2.4) + dir * T * 0.25);
  float swirl = (n1 - 0.5) * 0.44 * p_wave + (n2 - 0.5) * 0.20 * p_wave;

  // Tight start at -0.06 so the corner begins draining visibly right away, sweeping cleanly past the far corner.
  float clearR = mix(-0.06, 2.38, cl);
  float dFront = (clearR + swirl) - distFromCorner;

  float milkCov = cel > 0.5 ? step(dFront, 0.0) : fillw(dFront, 0.52);
  float mask = insideTray * milkCov;
  if (mask <= 0.002) return vec4(c0, 0.0);

  // Opalescent chemical clearing rim right along the receding boundary.
  float rimThick = (0.10 + 0.08 * p_rim) * (hard > 0.5 ? 1.2 : 1.0);
  float edgeBand = clamp(-dFront / max(rimThick, 0.01), 0.0, 1.0);
  float meniscus = mix(1.0 - smoothstep(0.0, 1.0, edgeBand), step(edgeBand, 0.75), cel);
  meniscus *= smoothstep(0.01, 0.10, cl) * (1.0 - smoothstep(0.90, 0.99, cl));

  float dens = clamp(p_density, 0.3, 1.8);
  float cloud = clamp(0.45 + (n1 - 0.45) * 1.18 * dens + (n2 - 0.5) * 0.45, 0.0, 1.0);
  float cloudShade = cel > 0.5 ? step(0.46, cloud) : smoothstep(0.22, 0.82, cloud);

  float softAlpha = clamp((0.62 + 0.32 * cloud) * clamp(0.55 + 0.35 * dens, 0.48, 1.0), 0.0, 1.0);
  float finalA = mask * (cel > 0.5 ? 1.0 : mix(softAlpha, 1.0, meniscus * 0.72));

  vec3 col = mix(c1, c0, cloudShade);
  col = mix(col, c2, meniscus * 0.90);
  if (uStyle.z > 0.0 && mask > 0.05) {
    float dContour = max(dTray, dFront);
    col = inked(col, dContour);
  }
  return vec4(col, finalA);
}`,
});

/**
 * Diagonal glassy sheen sweep and crisp 4-point specular glint gliding across the newly cleared plate.
 * Paint with color 'accent', color2 'primary', color3 'secondary'.
 */
export const fixerGlassSheen = defineShape({
  name: 'fixer-glass-sheen',
  about: 'A diagonal specular glass sheen and crisp corner glint gliding across the cleared fixer tray.',
  params: { sweep: 0.5, scale: 1, width: 0.22, glint: 0.6, px: 0 },
  glsl: `${TRAY_SDF}
vec4 shape(vec2 uv) {
  float w = clamp(p_width, 0.0, 0.6);
  float g = clamp(p_glint, 0.0, 1.0);
  float sc = clamp(p_scale, 0.0, 1.0);
  if ((w <= 0.01 && g <= 0.04) || sc <= 0.05) return vec4(c0, 0.0);
  float hard = step(0.5, p_px);
  float cel = max(hard, 1.0 - smoothstep(0.1, 0.4, EDGE));

  vec2 halfBox = vec2(0.76, 0.68) * sc;
  float dTray = sdTray(uv, halfBox, 0.11 * sc);
  float inside = mix(fillw(dTray, 0.22), step(dTray, 0.0), hard);
  if (inside <= 0.002) return vec4(c0, 0.0);

  vec2 pNorm = uv / max(sc, 0.1);
  float diag = pNorm.x * 0.72 + pNorm.y * 0.69;
  float pos = mix(-1.22, 1.22, clamp(p_sweep, 0.0, 1.0));
  float dStripe = abs(diag - pos) - w * 0.5;
  float stripeMask = w > 0.01 ? mix(fillw(dStripe, 0.42), step(dStripe, 0.0), hard) * inside : 0.0;
  float dSub = abs(diag - (pos - w * 0.95)) - w * 0.18;
  float subMask = w > 0.025 ? mix(fillw(dSub, 0.32), step(dSub, 0.0), hard) * inside : 0.0;

  // Crisp bright 4-point wet glass glint star (un-inked so it gleams brightly even in toon).
  vec2 gp = pNorm - vec2(0.34, 0.26);
  float gs = 0.34 * g;
  float dStar = gs > 0.02 ? (sqrt(abs(gp.x) / gs) + sqrt(abs(gp.y) / gs) - 0.92) * gs * 0.42 : 1.0;
  float starMask = gs > 0.02 ? mix(fillw(dStar, 0.28), step(dStar, 0.0), hard) * inside : 0.0;

  float sheenA = cel > 0.5 ? max(stripeMask, subMask) : max(stripeMask * 0.58, subMask * 0.38);
  float a = clamp(max(sheenA, starMask), 0.0, 1.0);
  if (a <= 0.002) return vec4(c0, 0.0);

  vec3 col = mix(c1, c0, clamp(stripeMask * 0.72 + starMask * 0.95, 0.0, 1.0));
  col = mix(col, c2, subMask * (1.0 - stripeMask) * 0.55);
  return vec4(col, a);
}`,
});
