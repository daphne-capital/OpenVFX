// Shapes for light.game-show-buzzer-flash: a retro quiz-show contestant desk buzzer pad.
//   - buzzerDeskBezel: bevelled desk housing collar ringed with glowing marquee bulbs
//   - buzzerDomePad: translucent domed buzzer pad that flashes warm white on press and settles into steady glow
//   - buzzerPressBurst: soft non-strobing retro studio star flare on the initial press
//   - buzzerDeskRing: warm expanding light ring gliding across the contestant desk
import { defineShape } from '../core/define.ts';

/** Round retro desk collar housing the buzzer pad, ringed by small illuminated indicator bulbs. */
export const buzzerDeskBezel = defineShape({
  name: 'buzzer-desk-bezel',
  about: 'A round bevelled desk housing collar ringed with small retro quiz-stage indicator bulbs.',
  params: {
    outerR: 0.80,
    innerR: 0.56,
    bulbs: 12,
    lit: 1,
    flash: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dOuter = r - p_outerR;
  float dInner = p_innerR - r;
  float dCollar = max(dOuter, dInner);
  float collarCover = fillw(dCollar, 0.45);

  // Subtle brushed-metal angular sheen across the retro podium collar.
  float ang = atan(uv.y, uv.x);
  float sheen = 0.5 + 0.5 * cos(2.0 * ang - 0.8);
  float midR = 0.5 * (p_outerR + p_innerR);
  float bevel = 1.0 - clamp(abs(r - midR) / max((p_outerR - p_innerR) * 0.5, 0.01), 0.0, 1.0);

  // Ring of retro marquee indicator bulbs spaced evenly around the bezel collar.
  float nBulbs = max(4.0, floor(p_bulbs + 0.5));
  float cellA = 6.2831853 / nBulbs;
  float k = floor(ang / cellA + 0.5);
  float ca = k * cellA;
  vec2 bPos = vec2(cos(ca), sin(ca)) * midR;
  float bulbR = mix(0.056, 0.042, clamp((nBulbs - 6.0) / 10.0, 0.0, 1.0)) + 0.45 * PIXEL;
  float dBulb = length(uv - bPos) - bulbR;
  float bulbCover = fillw(dBulb, 0.25) * collarCover;

  // Inner lip catching warm spill from the glowing buzzer dome.
  float innerSpill = (1.0 - smoothstep(0.0, 0.06, max(r - p_innerR, 0.0))) * collarCover;

  // Housing in deep c0 (secondary), inner spill in c2 (primary), glowing marquee bulbs in vivid c1 (accent).
  vec3 housing = c0 * (0.44 + 0.26 * bevel + 0.16 * sheen);
  vec3 col = mix(housing, c2, innerSpill * (0.35 + 0.35 * clamp(p_lit, 0.0, 1.0)));
  vec3 bulbCol = mix(c1 * 0.72, c1, clamp(p_lit, 0.0, 1.0));
  bulbCol = mix(bulbCol, mix(c1, c2, 0.45) * 1.15, clamp(p_flash, 0.0, 1.0) * 0.55);
  col = mix(col, bulbCol, bulbCover);

  // Gentle desk ambient glow outside the collar on soft themes, tapered cleanly before quad edge.
  float deskGlow = EDGE * 0.30 * clamp(p_lit, 0.0, 1.0)
    * halo(max(dOuter, 0.0), 0.12)
    * (1.0 - smoothstep(0.86, 0.96, r));
  float a = max(collarCover, deskGlow);
  vec3 finalCol = mix(c1, inked(col, dOuter), clamp(collarCover / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Round translucent buzzer dome that depresses, flashes warm white, and settles into a steady amber glow. */
export const buzzerDomePad = defineShape({
  name: 'buzzer-dome-pad',
  about: 'A round domed buzzer pad with subtle Fresnel lens rings, initial white press-flash and steady lit glow.',
  params: {
    radius: 0.58,
    flash: 0.8,
    glowLevel: 1,
    press: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  // Subtle physical press compression of the dome as the thumb pushes it down.
  float domeR = p_radius * (1.0 - 0.06 * clamp(p_press, 0.0, 1.0));
  float d = r - domeR;
  float body = fillw(d, 0.45);
  float rn = clamp(r / max(domeR, 0.001), 0.0, 1.2);

  // Concentric retro Fresnel diffuser rings etched inside the translucent plastic dome.
  float fresnel = 0.5 + 0.5 * cos(rn * 18.849556);
  float centerDome = 1.0 - rn * rn;
  float gNorm = clamp(p_glowLevel, 0.25, 1.8);
  float fl = clamp(p_flash, 0.0, 1.5);

  // Glossy curved glass specular crescent on upper-left dome face.
  vec2 specP = (uv - vec2(-0.18 * domeR, 0.18 * domeR)) * vec2(1.15, 1.55);
  float specD = length(specP) - 0.19 * domeR;
  float spec = fillw(specD, 0.25) * body;

  // Inner luminous rim collar in c2 (accent) framing the domed pad.
  float rimBand = smoothstep(0.76, 0.94, rn) * body;

  // Steady lit dome in c0 (primary), stepped slightly on flat themes for crisp cartoon/pixel reading.
  float shade = clamp(0.58 + 0.42 * centerDome + 0.10 * fresnel, 0.0, 1.15);
  if (EDGE < 0.2) {
    shade = 0.68 + 0.32 * step(0.45, centerDome);
  }
  vec3 steadyCol = c0 * mix(0.72, 1.08, clamp((gNorm - 0.35) / 1.35, 0.0, 1.0)) * shade;
  steadyCol = mix(steadyCol, c2, rimBand * 0.65);

  // Warm white press-flash (c1 = core) surges from the filament centre and settles smoothly into steady c0.
  float corePool = (1.0 - smoothstep(0.0, 0.92, rn)) * clamp(fl, 0.0, 1.0);
  vec3 col = mix(steadyCol, c1, clamp(corePool * (EDGE < 0.2 ? 0.72 : 0.88), 0.0, 1.0));
  col = mix(col, c1, spec * (0.48 + 0.35 * clamp(fl, 0.0, 1.0)));

  // Soft lamp bloom over the lit pad on soft themes, tapered cleanly before quad edge.
  float bloom = EDGE * (0.34 + 0.48 * clamp(fl, 0.0, 1.0)) * clamp(gNorm * 0.75, 0.35, 1.15)
    * halo(max(d, 0.0), 0.22)
    * (1.0 - smoothstep(0.84, 0.96, r));
  float a = max(body, bloom);
  vec3 bloomCol = mix(c0, c1, clamp(fl * 0.6, 0.0, 0.75));
  vec3 finalCol = mix(bloomCol, inked(col, d), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Soft retro studio star-flare radiating gently from the pressed buzzer on initial press. */
export const buzzerPressBurst = defineShape({
  name: 'buzzer-press-burst',
  about: 'A soft retro studio star flare with tapered rays radiating cleanly from a buzzer press.',
  params: {
    reach: 0.76,
    rays: 6,
    width: 0.14,
    strength: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float st = clamp(p_strength, 0.0, 1.5);
  float w = max(p_width, 0.0);
  if (st <= 0.002 || w <= 0.001) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float nRays = max(4.0, floor(p_rays + 0.5));
  float cellA = 6.2831853 / nRays;
  float rayIdx = floor(ang / cellA + 0.5);
  float rayA = rayIdx * cellA;

  // Exact tapered ray capsule SDF along the nearest ray angle.
  vec2 dir = vec2(cos(rayA), sin(rayA));
  vec2 perp = vec2(-dir.y, dir.x);
  float along = dot(uv, dir);
  float across = abs(dot(uv, perp));

  float reach = clamp(p_reach, 0.12, 0.84);
  float frac = clamp(along / max(reach, 0.01), 0.0, 1.0);
  // Silky needle-pointed starlight taper so every studio flare ray narrows cleanly to a point.
  float tipTaper = (1.0 - frac) * (1.0 - frac);
  float rayW = w * 1.25 * tipTaper * smoothstep(0.0, 0.10, frac) + 0.45 * PIXEL;
  float dRay = max(across - rayW, max(along - reach, 0.14 - along));

  float solid = fillw(dRay, 0.35);
  float haloA = EDGE * 0.55 * clamp(st, 0.0, 1.0)
    * halo(max(dRay, 0.0), 0.08 + 0.06 * w)
    * (1.0 - smoothstep(0.84, 0.96, r));
  float a = max(solid, haloA);

  // Vivid c0 (accent) ray bodies with blazing c1 (core) inner roots and c2 (primary) soft outer tips.
  vec3 rayCol = mix(c1, c0, smoothstep(0.14, 0.45, frac));
  rayCol = mix(rayCol, c2, smoothstep(0.72, 1.0, frac) * 0.35);
  vec3 col = mix(c0, rayCol, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

/** Single crisp warm light ring running outward across the contestant desk from the pressed buzzer. */
export const buzzerDeskRing = defineShape({
  name: 'buzzer-desk-ring',
  about: 'A warm expanding ring of light gliding outward across the desk when the buzzer is pressed.',
  params: {
    radius: 0.45,
    width: 0.11,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = max(p_width, 0.0);
  if (w <= 0.0005) return vec4(0.0);

  float d = abs(r - p_radius) - w * 0.5;
  float solid = fillw(d, 0.38);
  float bloom = EDGE * 0.52
    * halo(max(d, 0.0), w * 1.4 + 0.04)
    * (1.0 - smoothstep(0.86, 0.96, r));
  float a = max(solid, bloom);

  // Vivid c0 (accent) band with hot c1 (core) centerline and subtle c2 (primary) outer edge.
  float center = 1.0 - smoothstep(0.0, max(w * 0.48, 0.008), abs(r - p_radius));
  vec3 bandCol = mix(c0, c1, center * (EDGE < 0.2 ? 0.42 : 0.72));
  vec3 col = mix(mix(c0, c2, 0.35), bandCol, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
