// Ghosting double-image signal shapes: a vintage wooden CRT television set with a crisp offset ghost
// double-image test pattern, V-shaped telescoping rabbit-ear rods anchored at their swivel base, and
// fine crackling reception fuzz hanging beneath their tips.
// All shapes are WGSL-portable GLSL ES 3.00 and use only role colours c0, c1, c2.
import { defineShape } from '../core/define.ts';

/** Vintage wooden CRT television cabinet displaying a scanlined broadcast picture with a drifting double-image ghost. */
export const tvSetGhostScreen = defineShape({
  name: 'tv-set-ghost-screen',
  about:
    'Retro CRT television cabinet with rotary dials and a glass screen showing an offset double-image broadcast signal: c0 cabinet body, c1 accent ghost copy and dials, c2 primary screen picture.',
  params: {
    /** Horizontal offset of the doubled ghost image inside the CRT screen (0.2..2.2). */
    ghost: 1,
    /** Integer vertical-hold scan sweep cycles per period (0..3). */
    scan: 1,
    /** Static snow grain strength on the glass (0.3..2). */
    fuzz: 1,
    /** Per-play seed. */
    phase: 0,
  },
  thin: '',
  glsl: `
float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sdBroadcastIcon(vec2 p) {
  // Bold broadcast test-card emblem: ring + inner core + lower horizon bar, super readable when doubled.
  float ring = abs(length(p - vec2(-0.04, 0.06)) - 0.13) - 0.028;
  float dotC = length(p - vec2(-0.04, 0.06)) - 0.045;
  float bar = sdRoundBox(p - vec2(-0.04, -0.17), vec2(0.24, 0.042), 0.018);
  return min(min(ring, dotC), bar);
}
vec4 shape(vec2 uv) {
  // Wooden TV cabinet body well inside quad margins.
  float dCab = sdRoundBox(uv, vec2(0.70, 0.52), 0.08);
  float cabA = fill(dCab);

  // Tapered cabinet feet along bottom edge.
  float dFootL = sdRoundBox(uv - vec2(-0.48, -0.54), vec2(0.08, 0.048), 0.02);
  float dFootR = sdRoundBox(uv - vec2( 0.48, -0.54), vec2(0.08, 0.048), 0.02);
  float dAll = min(dCab, min(dFootL, dFootR));
  float bodyA = fill(dAll);

  // Rounded CRT glass screen positioned left-of-centre on the cabinet front.
  vec2 sp = uv - vec2(-0.11, 0.01);
  float dScreen = sdRoundBox(sp, vec2(0.47, 0.38), 0.11);
  float inScreen = fillw(dScreen, 0.14) * cabA;
  float screenRim = fillw(abs(dScreen) - 0.026, 0.10) * cabA;

  // Right-side control strip: twin rotary tuning dials + horizontal speaker grille slats.
  float dDial1 = length(uv - vec2(0.51,  0.23)) - 0.074;
  float dDial2 = length(uv - vec2(0.51,  0.03)) - 0.074;
  float dialsA = max(fillw(dDial1, 0.10), fillw(dDial2, 0.10)) * cabA;
  float dialRim = max(fillw(abs(dDial1) - 0.017, 0.08), fillw(abs(dDial2) - 0.017, 0.08)) * cabA;
  float inGrille = fillw(sdRoundBox(uv - vec2(0.51, -0.23), vec2(0.088, 0.135), 0.02), 0.10) * cabA;
  float slats = step(0.48, fract((uv.y + 0.5) * 18.0)) * inGrille;

  // Crisp broadcast signal + drifting offset ghost double-image copy inside the CRT glass.
  float gShift = (0.06 + 0.085 * clamp(p_ghost, 0.2, 2.2)) * (0.68 + 0.32 * sin(U * 6.2831853 + fract(p_phase) * 6.2831853));
  float mainImg = fillw(sdBroadcastIcon(sp), 0.11) * inScreen;
  float ghostImg = fillw(sdBroadcastIcon(sp - vec2(gShift, 0.022 * sin(U * 6.2831853))), 0.11) * inScreen;

  // Seamless rolling vertical-hold scan band + CRT scanlines.
  float scanCycles = floor(p_scan + 0.5);
  float bandY = -0.46 + 0.92 * fract(U * scanCycles + fract(p_phase));
  float scanBand = scanCycles > 0.5 ? exp(-abs(sp.y - bandY) * 13.0) * inScreen : 0.0;
  float scanLines = 0.84 + 0.16 * sin(sp.y * 54.0);

  // Periodic static snow flicker inside the CRT screen (wraps cleanly at U = 0 and U = 1).
  float stepU = floor(fract(U) * 12.0) / 12.0;
  vec2 gCell = floor((sp + 1.0) * 18.0);
  float snow = hash21(mod(gCell + stepU * 37.0, 41.0)) * clamp(p_fuzz * 0.32, 0.05, 0.60) * inScreen;

  // Compose wooden cabinet (c0 = secondary), dials & ghost double-image (c1 = accent), CRT signal (c2 = primary).
  float woodGrad = clamp((uv.y + 0.52) / 1.04, 0.0, 1.0);
  vec3 woodCol = mix(c0 * 0.46, c0 * 0.92, woodGrad);
  woodCol = mix(woodCol, c0 * 0.26, slats * 0.80);
  woodCol = mix(woodCol, c1 * 0.88, clamp(dialsA * 0.78 + screenRim * 0.68, 0.0, 0.92));
  woodCol = mix(woodCol, c2, dialRim * 0.88);

  vec3 glassCol = mix(c0 * 0.20, c2 * 0.42, 0.42);
  glassCol = mix(glassCol, c1, clamp(ghostImg * 0.85 + scanBand * 0.55 + snow * 0.72, 0.0, 0.94));
  glassCol = mix(glassCol, c2, clamp(mainImg * 0.94, 0.0, 0.96));
  glassCol *= scanLines;

  vec3 col = mix(woodCol, glassCol, inScreen);

  // Subtle CRT screen glow halo only on glowing themes, well inside quad border.
  float quadFade = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.72, 0.95, abs(uv.y)));
  float bloom = EDGE * 0.36 * halo(max(dScreen, 0.0), 0.14) * quadFade;
  float a = max(bodyA, bloom);

  vec3 finalRgb = mix(c2, inked(col, dAll), clamp(bodyA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Telescoping V-shaped rabbit-ear antenna rods anchored at uv=(0,0) so they retract straight into the TV top. */
export const rabbitEarRods = defineShape({
  name: 'rabbit-ear-rods',
  about:
    'Two telescoping rabbit-ear antenna rods bent into a V anchored at their swivel base dome: c0 rod shafts and base, c1 chrome sheen and tip balls, c2 joint collars and doubled ghost echo.',
  params: {
    /** Rod extension in uv units (0..0.76); animating to 0 telescopes the rods cleanly down into the swivel base. */
    len: 0.62,
    /** Half V-spread angle in radians (0.32..1.15). */
    spread: 0.72,
    /** Periodic nudge tilt toward the window in radians. */
    nudge: 0.14,
    /** Horizontal ghost double-outline echo distance (0..0.14). */
    ghost: 0.06,
    /** Shaft half-width in uv units. */
    width: 0.024,
  },
  glsl: `
float sdSegR(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  // Periodic nudge toward the right (the window), seamless over U in 0..1.
  float tilt = p_nudge * (0.5 - 0.5 * cos(U * 6.2831853));
  vec2 base = vec2(0.0, 0.0);
  float aL = 1.5707963 + p_spread - tilt;
  float aR = 1.5707963 - p_spread - tilt;
  float rLen = clamp(p_len, 0.0, 0.78);
  vec2 tipL = base + vec2(cos(aL), sin(aL)) * rLen;
  vec2 tipR = base + vec2(cos(aR), sin(aR)) * rLen;

  float hw = max(p_width, 0.004);
  float baseScale = smoothstep(0.0, 0.06, rLen + 0.04);
  float dBase = length((uv - base) * vec2(0.82, 1.35)) - 0.105 * baseScale;
  float showRod = step(0.02, rLen);
  float dRodL = showRod > 0.5 ? sdSegR(uv, base, tipL) - hw : 10.0;
  float dRodR = showRod > 0.5 ? sdSegR(uv, base, tipR) - hw : 10.0;
  float dTipL = showRod > 0.5 ? length(uv - tipL) - hw * 2.1 : 10.0;
  float dTipR = showRod > 0.5 ? length(uv - tipR) - hw * 2.1 : 10.0;

  // Telescoping mid-joint collars along both rods.
  vec2 midL = mix(base, tipL, 0.52);
  vec2 midR = mix(base, tipR, 0.52);
  float dMid = showRod > 0.5 ? min(length(uv - midL), length(uv - midR)) - hw * 1.6 : 10.0;

  float dRods = min(min(dBase, min(dRodL, dRodR)), min(min(dTipL, dTipR), dMid));
  float rodsA = fill(dRods);
  float tipsA = fill(min(dTipL, dTipR));
  float midA = fill(dMid);

  // Offset ghost double-image copy of the V-rods shifted slightly right.
  vec2 gOff = vec2(clamp(p_ghost, 0.0, 0.14), 0.0);
  float dGhost = showRod > 0.5 ? min(sdSegR(uv - gOff, base, tipL), sdSegR(uv - gOff, base, tipR)) - hw * 0.70 : 10.0;
  float ghostA = EDGE > 0.2
    ? fill(dGhost) * 0.44 * (1.0 - rodsA)
    : fill(dGhost) * step(0.02, p_ghost) * (1.0 - rodsA);

  float quadFade = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float bloom = EDGE * 0.48 * halo(max(dRods, 0.0), 0.10) * quadFade;
  float a = max(max(rodsA, ghostA), bloom);

  vec3 col = mix(c0, c2, clamp(midA * 0.85, 0.0, 0.9));
  col = mix(col, c1, clamp(tipsA * 0.92 + (1.0 - smoothstep(-hw, hw, dRods)) * 0.35, 0.0, 0.95));
  float inkD = dRods * max(1.0, 0.10 / max(hw, 0.002));
  vec3 mainRgb = inked(col, inkD);
  vec3 finalRgb = mix(c2, mainRgb, clamp(rodsA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Fine hanging broadcast-static reception fuzz draping down off an antenna tip, thickening on each nudge. */
export const antennaTipFuzz = defineShape({
  name: 'antenna-tip-fuzz',
  about:
    'Fine static fuzz draping downward off an antenna tip and thickening on each nudge: c0 static fuzz drape, c1 crisp snow spark grain, c2 outer reception fringe.',
  params: {
    /** Fuzz radius inside the quad (0.18..0.56). */
    radius: 0.42,
    /** Fuzz density & static grain contrast (0.3..2). */
    fuzz: 1,
    /** Periodic nudge thickening pulse (0..1.5). */
    pulse: 1,
    /** Per-tip seed offset. */
    phase: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  // Anchor tip at (0, 0.24) so the fine fuzz visibly drapes/hangs downward beneath the rod tip.
  vec2 p = uv - vec2(0.0, 0.08);
  float nudgeBeat = 0.5 - 0.5 * cos(U * 6.2831853);
  float swell = 1.0 + clamp(p_pulse, 0.0, 1.5) * 0.30 * nudgeBeat;
  float rad = clamp(p_radius * swell, 0.12, 0.56);
  float ph = fract(p_phase);

  // Seamless periodic fuzz shiver & hanging teardrop drape (exact wrap at U = 0 and U = 1).
  float stepU = floor(fract(U) * 12.0) / 12.0;
  float ang = atan(p.y, p.x);
  // Narrower at the top tip, draping softly wider and hanging lower beneath the rod end.
  float drapeW = mix(0.75, 1.15, clamp((0.25 - p.y) * 1.4, 0.0, 1.0));
  vec2 q = vec2(p.x / drapeW, (p.y + 0.14) * 0.82);
  float wobble = 0.15 * sin(ang * 6.0 + ph * 6.2831853 + sin(U * 6.2831853) * 1.3)
               + 0.09 * cos(ang * 9.0 - ph * 8.0 + cos(U * 6.2831853) * 1.5);
  float r = length(q);
  float dCloud = r - rad * (0.84 + wobble);

  // Fine television snow speckles & horizontal micro-interference ticks inside the hanging fuzz.
  vec2 cell = floor((p + 1.0) * 18.0);
  float grain = hash21(mod(cell + vec2(stepU * 31.0, ph * 17.0), 43.0));
  float hStreak = hash21(mod(vec2(floor((p.y + 1.0) * 26.0), stepU * 23.0 + ph * 11.0), 37.0));
  float hotSpeck = step(mix(0.78, 0.52, clamp(p_fuzz * 0.45, 0.0, 1.0)), grain * 0.75 + hStreak * 0.25);

  float quadFade = 1.0 - smoothstep(0.66, 0.94, length(uv));
  float vis = smoothstep(0.0, 0.02, p_radius);

  vec3 col = mix(c2, c0, clamp(0.52 + 0.38 * grain, 0.0, 1.0));
  col = mix(col, c1, hotSpeck * 0.90);

  if (EDGE > 0.2) {
    float coreCloud = smoothstep(rad * 0.30, -rad * 0.42, dCloud);
    float wispy = clamp((0.32 + 0.68 * grain) * halo(max(dCloud, 0.0), 0.17) * (0.52 + 0.45 * clamp(p_fuzz, 0.3, 2.0)), 0.0, 0.88);
    float a = max(coreCloud * 0.72, wispy) * quadFade * vis;
    return vec4(col, a);
  }
  // Flat themes: crisp hanging static tuft with bright snow speckles (zero grey ghosting).
  float flatA = fill(dCloud) * vis;
  vec3 flatCol = mix(c0, c2, step(0.48, r / max(rad, 0.05)) * 0.75);
  flatCol = mix(flatCol, c1, hotSpeck * 0.92);
  return vec4(inked(flatCol, dCloud), flatA);
}`,
});
