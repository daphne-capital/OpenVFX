// Shapes for ui.cooldown-ready: a closing rounded-box cooldown ring with a bright leading head, a border ready flash,
// a diagonal icon-clipped shine sweep, and an expanding rounded-box burst ring with corner accents.
import { defineShape } from '../core/define.ts';

const ROUND_BOX = `
float cdRoundBox(vec2 p, float b, float r) {
  vec2 q = abs(p) - vec2(b - r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec2 cdBoxPoint(float ang, float b, float r) {
  vec2 dir = vec2(sin(ang), cos(ang));
  float m = b / max(max(abs(dir.x), abs(dir.y)), 0.0001);
  vec2 hit = dir * m;
  float inner = b - r;
  if (abs(hit.x) > inner && abs(hit.y) > inner) {
    vec2 cc = vec2(hit.x >= 0.0 ? inner : -inner, hit.y >= 0.0 ? inner : -inner);
    vec2 off = hit - cc;
    float ol = length(off);
    hit = cc + (ol > 0.0001 ? off / ol : vec2(0.7071)) * r;
  }
  return hit;
}
`;

/** A cooldown border ring finishing its clockwise closure to 12 o'clock with a bright leading head. */
export const cooldownRing = defineShape({
  name: 'cooldown-ring',
  about: 'A closing rounded-box ring whose bright head meets its tail at top-center: c0 main arc, c1 deep trailing tail, c2 hot head and snap flash.',
  params: {
    box: 0.72,
    round: 0.24,
    width: 0.09,
    fill: 0.75,
    headSize: 0.11,
    snap: 0,
    solid: 0,
  },
  glsl: `${ROUND_BOX}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w <= 0.002) return vec4(0.0);
  if (S > 0.5 && PIXEL <= 0.0 && w < 0.75 * px) return vec4(0.0);

  float r = p_box * clamp(p_round, 0.04, 1.0);
  float dBox = cdRoundBox(uv, p_box, r);
  float dBorder = abs(dBox) - w;

  // Clockwise perimeter progress starting at 12 o'clock (0..1).
  float prog = fract(atan(uv.x, uv.y) / TURN + 1.0);
  float f = clamp(p_fill, 0.0, 1.0);
  float closed = step(0.995, f);

  // Arc mask: visible from 0 to f; smooth feather at the leading edge, crisp when closed.
  float aaP = max(0.008, 1.5 * px / max(p_box * TURN, 0.1));
  float inArc = mix(1.0 - smoothstep(f - aaP, f + aaP, prog), 1.0, closed);

  // Bright leading head bead riding the exact rounded-box perimeter (meets tail at 12 o'clock).
  vec2 headPt = cdBoxPoint(f * TURN, p_box, r);
  float dHead = length(uv - headPt) - p_headSize;
  float headCov = p_headSize > 0.005 ? fillw(dHead, 0.35) : 0.0;

  // Tail-end anchor tick at 12 o'clock so the meeting point reads clearly before closure.
  vec2 tailPt = vec2(0.0, p_box);
  float dTail = length(uv - tailPt) - w * 1.15;
  float tailCov = fillw(dTail, 0.3);

  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float ringCov = S > 0.5
    ? stroke(dBox, max(w, 0.85 * PIXEL)) * step(0.5, inArc)
    : max(fillw(dBorder, 0.45) * inArc, EDGE * 0.4 * halo(max(dBorder, 0.0), p_width * 1.1 + 0.025) * inArc * edgeFade);

  float headGlow = (1.0 - S) * EDGE * 0.65 * halo(max(dHead, 0.0), p_headSize * 1.8 + 0.025) * step(0.005, p_headSize) * edgeFade;
  float cov = max(max(ringCov, tailCov * 0.85), max(headCov, headGlow));

  // Colour along the arc: c1 deeper tail transitioning into c0 main body, hot c2 near the leading head and snap pulse.
  float along = clamp(prog / max(f, 0.05), 0.0, 1.0);
  float bodyMix = mix(smoothstep(0.16, 0.62, along), step(0.42, along), S);
  vec3 arcCol = mix(c1, c0, bodyMix);
  float centerCore = (1.0 - S) * (1.0 - smoothstep(0.0, max(w * 0.55, 0.01), abs(dBox))) * 0.24;
  float nearHead = smoothstep(0.76, 1.0, along) * (1.0 - closed);
  arcCol = mix(arcCol, c2, clamp(max(max(nearHead * 0.78, p_snap * 0.82), centerCore), 0.0, 1.0));

  float isHead = clamp(max(headCov, tailCov * closed), 0.0, 1.0);
  vec3 rgb = mix(arcCol, c2, isHead);

  float dAll = min(dBorder, min(dHead, dTail));
  float inkD = dAll * max(1.0, 0.11 / max(w, 0.005));
  return vec4(inked(rgb, inkD), cov);
}`,
});

/** Crisp icon border & face ready flash at the moment the cooldown ring snaps shut. */
export const cooldownFlash = defineShape({
  name: 'cooldown-flash',
  about: 'A rounded-box ready flash: c0 hot core rim, c1 main icon fill pulse, c2 accent outer bevel.',
  params: {
    box: 0.72,
    round: 0.24,
    thick: 0.16,
    fillAlpha: 0.42,
    solid: 0,
  },
  glsl: `${ROUND_BOX}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float t = p_thick;
  if (t <= 0.003) return vec4(0.0);
  if (S > 0.5 && PIXEL <= 0.0 && t < 0.85 * px) return vec4(0.0);

  float r = p_box * clamp(p_round, 0.04, 1.0);
  float dBox = cdRoundBox(uv, p_box, r);

  // Inner solid bevel frame (contracts inward cleanly in flat themes; soft pulse + hot rim in soft themes).
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, max(abs(uv.x), abs(uv.y)));
  float dFrame = max(dBox, -(dBox + t));
  float frameCov = S > 0.5
    ? fillw(dFrame, 0.45)
    : max(fillw(dFrame, 0.45), EDGE * 0.45 * halo(max(dFrame, 0.0), t * 1.2 + 0.03) * edgeFade);

  float interior = (1.0 - S) * fillw(dBox, 0.5) * clamp(p_fillAlpha, 0.0, 0.75);
  float cov = max(frameCov, interior);

  float edgeHot = 1.0 - smoothstep(0.0, max(t * 0.65, 0.01), abs(dBox + t * 0.35));
  float outerTrim = smoothstep(-t * 0.4, 0.02, dBox);
  vec3 frameCol = mix(mix(c1, c0, edgeHot * 0.85), c2, outerTrim * 0.55);
  vec3 rgb = mix(c1, frameCol, clamp(frameCov / max(cov, 0.001), 0.0, 1.0));

  float inkD = dFrame * max(1.0, 0.1 / max(t, 0.005));
  return vec4(inked(rgb, inkD), cov);
}`,
});

/** A diagonal metallic shine band sweeping across the rounded-box icon face. */
export const cooldownShine = defineShape({
  name: 'cooldown-shine',
  about: 'A diagonal shine sweeping across a rounded icon box: c0 bright specular core, c1 vivid accent sheen band, c2 outer trim.',
  params: {
    box: 0.72,
    round: 0.24,
    pos: 0,
    width: 0.22,
    solid: 0,
  },
  glsl: `${ROUND_BOX}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w <= 0.003) return vec4(0.0);
  if (S > 0.5 && PIXEL <= 0.0 && w < 0.75 * px) return vec4(0.0);

  float r = p_box * clamp(p_round, 0.04, 1.0);
  float dBox = cdRoundBox(uv, p_box, r);

  // Classic diagonal sheen slash (/) sweeping cleanly from top-left to bottom-right across the icon face.
  float diag = uv.x * 0.74 - uv.y * 0.67;
  float dMain = abs(diag - p_pos) - w;
  float dSub = abs(diag - (p_pos - w * 2.05)) - w * 0.48;
  float dBands = min(dMain, dSub);
  float dClip = max(dBox, dBands);

  float cov = S > 0.5
    ? fillw(dClip, 0.4)
    : max(fillw(dClip, 0.45), EDGE * 0.28 * halo(max(dBands, 0.0), w * 1.4 + 0.02) * fillw(dBox, 0.4));

  float isCore = 1.0 - smoothstep(w * 0.28, w * 0.68, abs(diag - p_pos));
  float isSub = 1.0 - smoothstep(-0.01, 0.01, dSub - dMain);
  vec3 mainCol = mix(c1, c0, mix(isCore * 0.85, step(0.45, isCore), S));
  vec3 subCol = mix(c1, c2, 0.35);
  vec3 rgb = mix(mainCol, subCol, isSub);

  float inkD = dClip * max(1.0, 0.1 / max(w, 0.005));
  return vec4(inked(rgb, inkD), cov);
}`,
});

/** Expanding rounded-box burst ring with four bold diagonal corner accents. */
export const cooldownBurst = defineShape({
  name: 'cooldown-burst',
  about: 'An outward-bursting rounded-box frame with corner accent chevrons: c0 main border, c1 inner echo bevel, c2 corner accents.',
  params: {
    box: 0.75,
    round: 0.24,
    width: 0.1,
    accentSpan: 0.32,
    solid: 0,
  },
  glsl: `${ROUND_BOX}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w <= 0.002) return vec4(0.0);
  if (S > 0.5 && PIXEL <= 0.0 && w < 0.8 * px) return vec4(0.0);

  float r = p_box * clamp(p_round, 0.04, 1.0);
  float dBox = cdRoundBox(uv, p_box, r);
  float dRing = abs(dBox) - w;

  // Four crisp corner accent brackets riding the 45-degree diagonals of the expanding frame.
  vec2 a = abs(uv);
  float diagOff = abs(a.x - a.y);
  float inCorner = 1.0 - smoothstep(p_accentSpan * 0.75, p_accentSpan, diagOff);
  float dCorner = max(abs(dBox - w * 0.25) - w * 1.15, diagOff - p_accentSpan * 0.88);
  float d = min(dRing, dCorner);

  float edgeFade = 1.0 - smoothstep(0.86, 0.99, max(abs(uv.x), abs(uv.y)));
  float cov = S > 0.5
    ? max(stroke(dBox, max(w, 0.9 * PIXEL)), fillw(dCorner, 0.4))
    : max(fillw(d, 0.45), EDGE * 0.46 * halo(max(d, 0.0), p_width * 1.15 + 0.025) * edgeFade);

  // Inner half of the expanding border is c1 (secondary), outer half c0 (primary), four corner brackets c2 (accent).
  float outerHalf = mix(smoothstep(-w * 0.35, w * 0.35, dBox), step(-w * 0.05, dBox), S);
  vec3 frameCol = mix(c1, c0, outerHalf);
  float cornerAmt = mix(inCorner, step(0.45, inCorner), S);
  vec3 rgb = mix(frameCol, c2, cornerAmt);

  float inkD = d * max(1.0, 0.14 / max(w, 0.005));
  return vec4(inked(rgb, inkD), cov);
}`,
});
