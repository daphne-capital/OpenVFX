// Custom WGSL-portable shapes for tech.flip-phone-clamshell-open:
// 1. clamshellBase: side-profile lower flip-phone handset body with steel hinge barrel, keypad bumps and silver latch button.
// 2. clamshellLid: side-profile upper clamshell lid with stubby aerial nub, inner screen glow strip and bevelled spine.
import { defineShape } from '../core/define.ts';

export const clamshellBase = defineShape({
  name: 'clamshell-handset-base',
  about: 'Side-profile lower body of a folding clamshell handset with a steel hinge barrel, rubber keypad bumps and silver release latch.',
  thin: '',
  params: {
    scale: 1,
    latch: 0,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  if (p_scale < 0.02) return vec4(c0, 0.0);
  float sc = max(p_scale, 0.02);
  vec2 p = uv / sc;

  // Main horizontal lower handset casing (hinge on left at x = -0.52, latch nose on right at x = +0.58).
  float bodyD = sdRoundBox(p - vec2(0.04, -0.04), vec2(0.56, 0.16), 0.08);
  // Circular steel hinge barrel on the left end (-0.52, 0.04).
  float hingeD = length(p - vec2(-0.5, 0.04)) - 0.17;
  // Small silver release latch button protruding slightly on the right top seam (+0.52, 0.12).
  float latchPush = p_latch * 0.045;
  float latchD = sdRoundBox(p - vec2(0.52 - latchPush, 0.11), vec2(0.09, 0.055), 0.025);

  float d = min(bodyD, min(hingeD, latchD));
  float aa = EDGE > 0.2 ? 0.02 : max(0.009, PIXEL * 0.85);

  // Retro handset shell shading: bright bevelled upper body (c0 primary), shaded lower belly (c2 secondary).
  float topShade = clamp((p.y + 0.2) / 0.34, 0.0, 1.0);
  vec3 col = mix(mix(c2, c0, 0.55), c0, 0.35 + 0.65 * topShade);

  // Subtle row of raised rubber keypad buttons along the top deck (zero loops via periodic x).
  float keySpan = smoothstep(-0.28, -0.24, p.x) * (1.0 - smoothstep(0.36, 0.4, p.x));
  float keyCell = abs(fract((p.x + 0.26) * 6.5) - 0.5);
  float keyMask = keySpan * (1.0 - smoothstep(0.28, 0.36, keyCell)) * smoothstep(0.03 - aa, 0.03 + aa, p.y);
  col = mix(col, c2 * 0.82, keyMask * 0.85);

  // Recessed seam trim line along lower face.
  float trim = 1.0 - smoothstep(0.018, 0.018 + aa, abs(p.y + 0.08));
  col = mix(col, c2, trim * 0.48);

  // Steel hinge cylinder (c2 outer metal + c1 metallic pin rivet at center).
  float onHinge = 1.0 - smoothstep(-aa, aa, hingeD);
  float pinR = length(p - vec2(-0.5, 0.04)) - 0.075;
  float onPin = 1.0 - smoothstep(-aa, aa, pinR);
  vec3 hingeCol = mix(c2 * 0.82, c1, onPin * 0.82);
  col = mix(col, hingeCol, onHinge);

  // Silver thumb latch button flashing brightly in c1 (accent) when pressed.
  float onLatch = 1.0 - smoothstep(-aa, aa, latchD);
  col = mix(col, c1, onLatch * (0.72 + 0.28 * p_latch));

  float a = fill(d * sc);
  return vec4(inked(col, d * sc), a);
}`,
});

export const clamshellLid = defineShape({
  name: 'clamshell-handset-lid',
  about: 'Side-profile upper lid of a folding clamshell handset with a stubby aerial nub and waking inner screen strip.',
  thin: '',
  params: {
    scale: 1,
    wake: 0,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  if (p_scale < 0.02) return vec4(c0, 0.0);
  float sc = max(p_scale, 0.02);
  vec2 p = uv / sc;

  // Upper clamshell lid centred around x = 0, hinge socket at left (-0.54, -0.05), top outer spine above.
  float lidD = sdRoundBox(p - vec2(0.0, 0.03), vec2(0.56, 0.13), 0.068);
  // Stubby retro aerial nub extending off the top nose/spine corner of the lid.
  float antD = sdRoundBox(p - vec2(0.58, 0.11), vec2(0.16, 0.045), 0.03);
  float d = min(lidD, antD);

  float aa = EDGE > 0.2 ? 0.02 : max(0.009, PIXEL * 0.85);

  // Outer shell spine (c0 primary) and inner dark screen bezel underside (c2 secondary).
  float topShade = clamp((p.y + 0.1) / 0.26, 0.0, 1.0);
  vec3 col = mix(c2 * 0.84, c0, smoothstep(0.0 - aa, 0.05 + aa, p.y));
  col = mix(col, mix(c0, c1, 0.22), topShade * 0.35);

  // Stubby dark antenna housing in c2 with tiny tip accent.
  float onAnt = (1.0 - smoothstep(-aa, aa, antD)) * smoothstep(-aa, aa, lidD);
  col = mix(col, c2 * 0.78, onAnt);

  // Waking inner monochrome screen light strip running along the inner face of the open lid (c1 accent).
  float scrD = sdRoundBox(p - vec2(0.04, -0.045), vec2(0.38, 0.052), 0.022);
  float onScr = 1.0 - smoothstep(-aa, aa, scrD);
  float wakeAmt = clamp(p_wake, 0.0, 1.5);
  col = mix(col, c1, onScr * clamp(0.32 + 0.65 * wakeAmt, 0.0, 1.0));

  float bodyA = fill(d * sc);
  if (EDGE > 0.2) {
    float g = halo(max(scrD * sc, 0.0), 0.12) * EDGE * clamp(wakeAmt * 0.42, 0.0, 0.65);
    return vec4(mix(c1, col, clamp(bodyA * 1.2, 0.0, 1.0)), clamp(max(bodyA, g), 0.0, 1.0));
  }
  return vec4(inked(col, d * sc), bodyA);
}`,
});
