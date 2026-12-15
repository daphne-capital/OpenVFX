// Custom shape for screen.film-cue-dot-blip: a round cinema projection-booth porthole with a blinking corner cue dot.
import { defineShape } from '../core/define.ts';

/**
 * A circular projection-booth porthole aperture: bevelled outer port bezel (c1), recessed darker booth surround framing
 * a 4:3 illuminated cinema picture gate with sprocket ticks (c0), and a bold blinking upper-right 35mm changeover cue
 * dot (c2) before a circular mechanical shutter closes dark.
 */
export const boothPort = defineShape({
  name: 'booth-port',
  about:
    'A cinema projection-booth porthole: c1 round bezel and shutter surround, c0 illuminated 35mm film gate, c2 blinking corner cue dot.',
  params: {
    /** Outer radius of the round porthole inside the quad (-1..1). */
    radius: 0.8,
    /** Thickness multiplier of the bezel rim and film-gate marks (0.5..1.9). */
    rim: 1,
    /** Changeover cue dot blink intensity 0..1 (driven by two smooth blips). */
    blip: 0,
    /** Size multiplier of the upper-right cue dot (0.5..1.85). */
    dotSize: 1,
    /** Projector lamp sheen & film shimmer intensity (0.25..2). */
    sheen: 1,
    /** Mechanical shutter iris close progress 0..1: 0 open port, 1 closed dark. */
    shutter: 0,
    /** Soft glow strength on soft themes (0..1). */
    bloom: 1,
  },
  glsl: `float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float rimW = clamp(p_rim, 0.45, 2.0) * 0.095;
  float outerR = clamp(p_radius, 0.4, 0.88);
  float innerR = max(0.22, outerR - rimW);

  // Mechanical circular shutter iris closing over the booth port at the end.
  float shutAmt = clamp(p_shutter, 0.0, 1.0);
  float openR = innerR * max(0.0, 1.0 - shutAmt);
  float dOuter = r - outerR;
  float dBezel = max(dOuter, innerR - r);
  float dOpen = r - openR;

  float coverOuter = fillw(dOuter, max(0.18, PIXEL * 1.4));
  float coverBezel = fillw(dBezel, max(0.16, PIXEL * 1.4));
  float coverOpen = openR > 0.025 ? fillw(dOpen, max(0.18, PIXEL * 1.4)) : 0.0;

  // Illuminated 4:3 cinema picture screen framed inside the round booth port (contrast against darker surround!).
  vec2 screenHalf = vec2(innerR * 0.72, innerR * 0.54);
  float dScreen = sdBox(uv, screenHalf) - 0.025;
  float inScreen = fillw(dScreen, max(0.14, PIXEL * 1.4)) * coverOpen;
  float dScreenBorder = abs(dScreen) - max(0.018 * clamp(p_rim, 0.5, 2.0), PIXEL * 0.8);
  float screenBorder = fillw(dScreenBorder, max(0.09, PIXEL * 1.3)) * coverOpen;

  // Subtle 35mm film-frame sprocket notches flanking the left & right edges of the screen.
  float sprockY = abs(fract((uv.y + 0.5) * 4.0) - 0.5) - 0.16;
  float sprockX = abs(abs(uv.x) - innerR * 0.83) - 0.032;
  float dSprock = max(sprockX, sprockY * 0.25);
  float sprockets = fillw(dSprock, max(0.08, PIXEL * 1.2)) * coverOpen * step(abs(uv.y), innerR * 0.52);

  // Moving projector lamp grain & subtle diagonal beam sheen (deterministic via PLAY + U).
  float filmTick = floor(U * 14.0);
  float grain = vnoise(uv * 9.5 + vec2(fract(PLAY * 19.3) * 7.0, filmTick * 1.37));
  float sweep = 0.5 + 0.5 * sin(uv.x * 3.4 - uv.y * 2.5 + U * 6.2831853 + PLAY * 6.2831853);
  float sheenAmt = clamp(p_sheen, 0.2, 2.2);

  // Recessed darker booth interior (c1 darkened) vs illuminated cinema screen (c0) so the cue dot POPS!
  vec3 boothWall = c1 * (0.58 + 0.16 * (1.0 - r / max(innerR, 0.1)));
  float vig = 1.0 - 0.26 * smoothstep(0.1, innerR * 0.85, r);
  vec3 screenCol = c0 * (0.72 + 0.24 * vig + 0.14 * (grain - 0.5) + 0.14 * sweep * min(sheenAmt, 1.6));

  vec3 paneCol = mix(boothWall, screenCol, inScreen);
  paneCol = mix(paneCol, c2, sprockets * 0.78);
  paneCol = mix(paneCol, c1 * 1.15, screenBorder * 0.72);

  // Bold upper-right 35mm changeover cue dot ("cigarette burn"): dark contrast halo + blazing c2 core + cue ring!
  vec2 dotPos = vec2(innerR * 0.42, innerR * 0.30);
  float dScale = clamp(p_dotSize, 0.45, 2.0);
  float dotR = max(0.105 * dScale, PIXEL * 1.45);
  float dDot = length(uv - dotPos) - dotR;
  float dDotOutline = abs(length(uv - dotPos) - (dotR + 0.03 * dScale)) - max(0.022, PIXEL * 0.85);
  float dDotRing = abs(length(uv - dotPos) - (dotR + 0.085 * dScale)) - max(0.02, PIXEL * 0.8);

  float blip = clamp(p_blip, 0.0, 1.0);
  float dotBody = fillw(dDot, max(0.11, PIXEL * 1.3)) * coverOpen;
  float dotEdge = fillw(dDotOutline, max(0.09, PIXEL * 1.3)) * coverOpen;
  float dotRing = fillw(dDotRing, max(0.09, PIXEL * 1.3)) * coverOpen;
  float dotGlow = EDGE * blip * (0.68 + 0.26 * min(sheenAmt, 1.8)) * halo(max(dDot, 0.0), 0.24 * dScale) * coverOpen;

  // Contrast dark ring around the cue dot so it reads sharply over both light & dark themes, then bright c2 core!
  paneCol = mix(paneCol, c1 * 0.42, dotEdge * (0.45 + 0.45 * blip));
  paneCol = mix(paneCol, c2, clamp(dotBody * (0.34 + 0.66 * blip) + dotRing * (0.24 + 0.76 * blip) + dotGlow * 0.9, 0.0, 1.0));

  // Bevelled circular booth porthole rim in c2 (accent) with subtle c1 metallic underside shading.
  float bezelLight = clamp(0.65 + 0.35 * (-uv.x * 0.55 + uv.y * 0.82), 0.35, 1.1);
  vec3 bezelCol = mix(c1 * 0.9, c2 * bezelLight, 0.78);

  // Closed mechanical shutter blades (tinted dark c1 so recolour still reaches every pixel).
  vec3 shutCol = c1 * 0.36;
  vec3 interior = mix(shutCol, paneCol, coverOpen);
  vec3 bodyCol = mix(interior, bezelCol, coverBezel);

  // Soft outer projector halo on soft themes (tapered well before quad edge).
  float haloA = EDGE * p_bloom * (0.28 + 0.18 * blip + 0.1 * min(sheenAmt, 1.6)) * halo(max(dOuter, 0.0), 0.16)
              * (1.0 - smoothstep(0.86, 1.0, r));
  float a = max(coverOuter, haloA);
  vec3 inkedBody = inked(bodyCol, dOuter);
  vec3 outRgb = mix(mix(c0, c2, 0.45), inkedBody, clamp(coverOuter / max(a, 1e-4), 0.0, 1.0));
  return vec4(outRgb, a);
}`,
});
