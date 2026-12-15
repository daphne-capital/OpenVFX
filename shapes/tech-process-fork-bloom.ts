// Process fork bloom shapes: a recessed notched dark instrument panel slot, a stepped hairline
// filament with trailing afterglow and Y-fork branches, and geometric corolla process blooms.
// All shapes are WGSL-portable GLSL ES 3.00 and use only role colours c0, c1, c2.
import { defineShape } from '../core/define.ts';

/** Dark recessed tech instrument panel with chamfered bezel, terminal sockets and graduated notch ticks. */
export const forkPanelSlot = defineShape({
  name: 'fork-panel-slot',
  about:
    'Recessed dark instrument panel slot with graduated notch ticks: c0 dark panel body, c1 chamfered frame and notch ticks, c2 inner slot lit by the advancing filament.',
  params: {
    /** Half-length of the panel housing in uv.x (0..0.9). */
    len: 0.86,
    /** Half-height of the panel housing in uv.y. */
    height: 0.52,
    /** Number of graduated notch divisions along the slot. */
    notches: 7,
    /** Current stepped filament progress 0..1 illuminating the inner slot track behind the tip. */
    prog: 0.5,
  },
  thin: '',
  glsl: `
float sdPill(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  // Chamfered instrument panel body with subtle mounting corner notches.
  float dOuter = sdPill(uv, vec2(p_len, p_height), 0.11);
  float bodyA = fill(dOuter);

  // Recessed narrow horizontal slot channel where the hairline filament ignites.
  float trackH = p_height * 0.32;
  float dTrack = sdPill(uv, vec2(p_len - 0.10, trackH), 0.045);
  float inTrack = fillw(dTrack, 0.14) * bodyA;
  float trackRim = fillw(abs(dTrack) - 0.018, 0.10) * bodyA;
  float frameRim = fillw(abs(dOuter + 0.05) - 0.026, 0.12) * bodyA;

  // Graduated notch tick marks along both upper and lower instrument margins.
  float nN = max(3.0, floor(p_notches + 0.5));
  float span = (p_len - 0.16) * 2.0;
  float stepX = span / nN;
  float localX = uv.x + (p_len - 0.16);
  float nearIdx = clamp(floor(localX / max(stepX, 0.04) + 0.5), 0.0, nN);
  float tickX = -(p_len - 0.16) + nearIdx * stepX;
  float dTickX = abs(uv.x - tickX) - 0.018;
  float dTickY = abs(abs(uv.y) - (trackH + (p_height - trackH) * 0.48)) - (p_height - trackH) * 0.28;
  float tickA = fillw(max(dTickX, dTickY), 0.10) * bodyA;

  // Terminal socket pads at left and right ends of the slot.
  float dEndL = length(uv - vec2(-(p_len - 0.12), 0.0)) - 0.085;
  float dEndR = length(uv - vec2( (p_len - 0.12), 0.0)) - 0.085;
  float endRing = fillw(abs(min(dEndL, dEndR)) - 0.022, 0.10) * bodyA;

  // Illumination cast onto the inner recessed slot behind the filament's advancing tip.
  float tipX = mix(-(p_len - 0.14), p_len - 0.14, clamp(p_prog, 0.0, 1.0));
  float litMask = smoothstep(tipX + 0.06, tipX - 0.10, uv.x) * smoothstep(0.0, 0.05, p_prog);
  float nearTip = exp(-abs(uv.x - tipX) * 4.5) * smoothstep(0.0, 0.05, p_prog);

  // Dark instrument housing in c0, deeper recessed track, crisp c1 bezel/ticks, c2 lit slot channel.
  vec3 panelCol = mix(c0 * 0.42, c0 * 0.70, clamp((uv.y + p_height) / max(2.0 * p_height, 0.05), 0.0, 1.0));
  vec3 trackCol = mix(c0 * 0.18, c2 * 0.72, clamp(litMask * 0.42 + nearTip * 0.58, 0.0, 0.90));
  vec3 col = mix(panelCol, trackCol, inTrack);
  col = mix(col, c1, clamp(frameRim * 0.82 + trackRim * 0.45 + tickA * (0.72 + 0.28 * litMask) + endRing * 0.90, 0.0, 0.95));

  if (EDGE < 0.2) {
    col = mix(c0 * 0.56, c0 * 0.22, inTrack);
    col = mix(col, c2 * 0.86, inTrack * step(0.42, litMask * 0.5 + nearTip * 0.7));
    col = mix(col, c1, step(0.42, frameRim + tickA + endRing) * 0.94);
  }
  return vec4(inked(col, dOuter), bodyA);
}`,
});

/** Stepped hairline filament igniting one notch at a time, leaving a trailing afterglow and Y-fork sprouts. */
export const forkHairlineFilament = defineShape({
  name: 'fork-hairline-filament',
  about:
    'Stepped hairline filament advancing notch by notch across a slot with Y-fork branches: c0 main filament, c1 incandescent tip and core, c2 trailing afterglow.',
  params: {
    /** Half-length of the filament path in uv.x. */
    len: 0.78,
    /** Filament half-thickness in uv units. */
    width: 0.032,
    /** Continuous ignition progress 0..1 (quantised inside shader to ratchet notch by notch). */
    prog: 0.5,
    /** Number of discrete notches along the slot. */
    notches: 7,
    /** Afterglow trail length as a share of the slot (0.15..1.2). */
    afterglow: 0.55,
    /** Vertical reach of the Y-forking sub-filaments in uv.y. */
    forkReach: 0.62,
    /** Subtle ignition flicker amplitude (0..1). */
    flicker: 0.6,
    /** Per-play seed. */
    phase: 0,
  },
  glsl: `
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  float nN = max(3.0, floor(p_notches + 0.5));
  float rawP = clamp(p_prog, 0.0, 1.0);
  // Ratchet forward one notch at a time: crisp snap to each notch followed by a brief hold beat.
  float scaled = rawP * nN;
  float stepP = (floor(scaled) + smoothstep(0.08, 0.52, fract(scaled))) / nN;
  float x0 = -p_len;
  float xTip = mix(-p_len, p_len, stepP);

  // Crisp ignition flicker near the active leading notch.
  float flk = 1.0 - p_flicker * 0.22 * (0.5 + 0.5 * sin(U * 44.0 + fract(p_phase) * 25.0)) * (1.0 - smoothstep(0.68, 1.0, rawP));
  float hw = max(p_width * flk, 0.0);
  float vis = smoothstep(0.0, 0.004, hw) * smoothstep(0.0, 0.015, stepP);

  // Main horizontal hairline segment from slot origin to current stepped tip.
  float dMain = sdSeg(uv, vec2(x0, 0.0), vec2(xTip, 0.0)) - hw;

  // Three crisp Y-forking process branches sprouting cleanly above and below the panel slot.
  float j1x = mix(-p_len, p_len, 0.32);
  float j2x = mix(-p_len, p_len, 0.56);
  float j3x = mix(-p_len, p_len, 0.78);
  float f1 = clamp((stepP - 0.30) / 0.26, 0.0, 1.0);
  float f2 = clamp((stepP - 0.54) / 0.26, 0.0, 1.0);
  float f3 = clamp((stepP - 0.76) / 0.22, 0.0, 1.0);
  float fr = clamp(p_forkReach, 0.18, 0.80);

  vec2 b1Top = vec2(j1x + 0.24 * f1,  fr * 0.90 * f1);
  vec2 b1Bot = vec2(j1x + 0.20 * f1, -fr * 0.55 * f1);
  vec2 b2Bot = vec2(j2x + 0.24 * f2, -fr * 0.92 * f2);
  vec2 b2Top = vec2(j2x + 0.18 * f2,  fr * 0.52 * f2);
  vec2 b3Top = vec2(j3x + 0.20 * f3,  fr * 0.82 * f3);

  float dFork1 = f1 > 0.01 ? min(sdSeg(uv, vec2(j1x, 0.0), b1Top), sdSeg(uv, vec2(j1x, 0.0), b1Bot)) - hw * 0.74 : 10.0;
  float dFork2 = f2 > 0.01 ? min(sdSeg(uv, vec2(j2x, 0.0), b2Bot), sdSeg(uv, vec2(j2x, 0.0), b2Top)) - hw * 0.74 : 10.0;
  float dFork3 = f3 > 0.01 ? sdSeg(uv, vec2(j3x, 0.0), b3Top) - hw * 0.74 : 10.0;
  // Crisp terminal bud beads capping the two shorter secondary fork stubs.
  float dStub1 = f1 > 0.15 ? length(uv - b1Bot) - hw * 1.85 * f1 : 10.0;
  float dStub2 = f2 > 0.15 ? length(uv - b2Top) - hw * 1.85 * f2 : 10.0;
  float dStubs = min(dStub1, dStub2);

  // Bright notched beads along the lit segment where the filament stepped past each notch.
  float span = p_len * 2.0;
  float stepX = span / nN;
  float nearIdx = clamp(floor((uv.x + p_len) / max(stepX, 0.04) + 0.5), 0.0, nN);
  float nx = -p_len + nearIdx * stepX;
  float notchLit = step(nx, xTip + 0.015);
  float dNotch = notchLit > 0.5 ? length(uv - vec2(nx, 0.0)) - hw * 1.45 : 10.0;

  float dLine = min(min(dMain, dNotch), min(min(dFork1, dFork2), min(dFork3, dStubs)));

  // Trailing afterglow intensity along the filament behind its leading tip.
  float trailSpan = max(0.14, p_afterglow * 1.15);
  float distBehind = max(xTip - uv.x, 0.0);
  float trailFactor = clamp(1.0 - distBehind / trailSpan, 0.0, 1.0);
  float keepBase = mix(0.45, 0.24, EDGE);
  float glowWeight = mix(keepBase, 1.0, pow(trailFactor, 1.1));

  // Incandescent leading tip bead.
  float dTip = length(uv - vec2(xTip, 0.0)) - hw * 1.95;
  float tipA = fill(dTip) * vis;

  float lineA = fill(dLine) * vis * (EDGE > 0.2 ? (0.42 + 0.58 * glowWeight) : 1.0);
  float coreA = fill(dLine + hw * 0.52) * vis;

  // Crisp, focused outer bloom on glowing themes (never washing out the razor hairline).
  float quadFade = (1.0 - smoothstep(0.86, 0.99, abs(uv.x))) * (1.0 - smoothstep(0.84, 0.99, abs(uv.y)));
  float bloom = EDGE * (0.42 + 0.52 * glowWeight) * halo(max(dLine, 0.0), hw * 2.1 + 0.048) * quadFade * vis;
  float tipBloom = EDGE * 0.85 * halo(max(dTip, 0.0), 0.14) * quadFade * vis;
  float a = max(max(lineA, tipA), max(bloom, tipBloom));

  // Role colours: c2 (accent) cooling afterglow tail, c0 (primary) active filament & forks, c1 (core) hot tip & centreline.
  vec3 lineRgb = mix(c2, c0, clamp(trailFactor * 1.15, 0.0, 1.0));
  lineRgb = mix(lineRgb, c1, clamp(coreA * (0.50 + 0.50 * trailFactor) + tipA, 0.0, 1.0));
  float inkD = min(dLine, dTip) * max(1.0, 0.09 / max(hw, 0.002));
  vec3 finalRgb = mix(mix(c2, c0, trailFactor), inked(lineRgb, inkD), clamp(max(lineA, tipA) / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

/** Geometric botanical-tech corolla bloom flaring cleanly at the filament tip and fork buds. */
export const forkBloomNode = defineShape({
  name: 'fork-bloom-node',
  about:
    'A crisp geometric corolla light blossom for process-fork ignition nodes: c0 lush petals, c1 glowing pistil core, c2 outer calyx rim.',
  params: {
    radius: 0.78,
    petals: 5,
    spin: 0,
    width: 0.1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_spin;
  float nP = max(3.0, floor(p_petals + 0.5));
  // Full, organic-geometric corolla petals instead of spindly snowflake spikes.
  float wave = pow(abs(cos(ang * nP * 0.5)), 1.35);
  float edge = p_radius * (0.36 + 0.64 * wave);
  float dPetal = r - edge;

  // Inner pistil disc and subtle petal vein ribs.
  float dCore = r - p_radius * 0.32;
  float vein = abs(sin(ang * nP * 0.5)) * r;
  float onVein = 1.0 - smoothstep(0.015, 0.055, vein);

  float vis = smoothstep(0.0, 0.02, p_radius);
  float solidA = fill(dPetal) * vis;
  float coreA = fill(dCore) * vis;
  float quadFade = 1.0 - smoothstep(0.72, 0.96, r);
  float bloom = EDGE * 0.58 * halo(max(dPetal, 0.0), 0.14) * quadFade * vis;
  float a = max(solidA, bloom);

  // Colour: c2 outer petal tips, c0 rich petal body, c1 luminous central pistil & vein highlights.
  float radial = clamp(r / max(p_radius, 0.05), 0.0, 1.0);
  vec3 col = mix(c0, c2, smoothstep(0.45, 0.95, radial));
  col = mix(col, c1, clamp(coreA * 0.95 + onVein * (1.0 - radial) * 0.45, 0.0, 1.0));
  float inkD = dPetal * max(1.0, 0.10 / max(p_radius * 0.38, 0.005));
  vec3 finalRgb = mix(c2, inked(col, inkD), clamp(solidA / max(a, 0.0001), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
