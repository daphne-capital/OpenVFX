import { defineShape } from '../core/define.ts';

/**
 * Four calm L-shaped corner brackets hugging a selected box, breathing gently in and out.
 * Outer L-arms use c0 (primary) + c1 (core) inner gleam; nested inner corner trim uses c2 (secondary).
 */
export const selectionBrackets = defineShape({
  name: 'selection-brackets',
  about: 'Four upright L-shaped corner brackets around a box that snap in, breathe gently and spring outward on stop.',
  params: {
    boxW: 0.62,
    boxH: 0.62,
    arm: 0.34,
    thick: 0.055,
    inset: 0,
    breath: 0.06,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 selOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_thick;
  float alive = step(mix(0.004, 0.014, S), w);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.9 * alive) : w;

  // Work in isotropic coordinates (y units) so horizontal and vertical bracket arms have identical weight.
  vec2 p = vec2(abs(uv.x) * p_aspect, abs(uv.y));
  float breathWave = p_breath * sin(TURN * U);
  float shift = p_inset + breathWave;
  float bx = max(0.14, p_boxW * p_aspect + shift);
  float by = max(0.14, p_boxH + shift);

  // Corner arm length is proportional to the shorter box side so square, wide and tall boxes all feel balanced.
  float armLen = max(pxW * 2.2, clamp(p_arm, 0.16, 0.48) * 2.0 * min(bx, by));
  float hw = pxW * 0.5;

  // Horizontal leg of the top-right L-bracket (mirrored to all 4 corners by abs(uv)).
  float dH = sdRect(p - vec2(bx - armLen * 0.5, by), vec2(armLen * 0.5 + hw, hw));
  // Vertical leg of the top-right L-bracket.
  float dV = sdRect(p - vec2(bx, by - armLen * 0.5), vec2(hw, armLen * 0.5 + hw));
  float dMain = min(dH, dV);

  // Nested secondary inner corner trim tucked slightly inside each L-bracket so 2- and 3-colour palettes read cleanly.
  float trimGap = pxW * mix(1.45, 1.65, S);
  float trimW = max(pxW * mix(0.56, 0.72, S), PIXEL * 0.75 * S * alive);
  float trimLen = max(trimW * 1.8, armLen * 0.58);
  float tbx = max(0.06, bx - trimGap);
  float tby = max(0.06, by - trimGap);
  float dTH = sdRect(p - vec2(tbx - trimLen * 0.5, tby), vec2(trimLen * 0.5 + trimW * 0.5, trimW * 0.5));
  float dTV = sdRect(p - vec2(tbx, tby - trimLen * 0.5), vec2(trimW * 0.5, trimLen * 0.5 + trimW * 0.5));
  float dTrim = min(dTH, dTV);

  float trimIn = fillw(dTrim, max(0.04, trimW * 1.4)) * alive;
  float trimHalo = (1.0 - S) * EDGE * 0.55 * halo(max(dTrim, 0.0), min(0.11, trimW * 2.2)) * alive;
  float trimA = max(trimIn, trimHalo);
  vec3 trimBody = mix(c2, inked(c2, dTrim), smoothstep(0.045, 0.1, trimW) * S);
  vec4 col = vec4(mix(c2, trimBody, trimIn), trimA * mix(0.92, 1.0, S));

  float mainIn = fillw(dMain, max(0.045, pxW * 1.3)) * alive;
  float mainHalo = (1.0 - S) * EDGE * 0.75 * halo(max(dMain, 0.0), min(0.14, pxW * 2.1)) * alive;
  float mainA = max(mainIn, mainHalo);
  float spine = clamp(1.0 - max(0.0, dMain + hw) / max(hw, 0.01), 0.0, 1.0);
  vec3 mainCol = mix(c0, c1, (0.38 + 0.52 * spine * spine) * (1.0 - S * 0.65));
  vec3 mainBody = mix(mainCol, inked(mainCol, dMain), smoothstep(0.05, 0.12, pxW) * S);
  col = selOver(vec4(mix(c0, mainBody, mainIn), mainA), col);

  return col;
}`,
});

/**
 * Calm backplate glow behind the selection box on soft themes, and a crisp hairline perimeter frame on flat themes.
 */
export const selectionGlow = defineShape({
  name: 'selection-glow',
  about: 'A soft rectangular aura behind a selected box in soft themes, and a crisp hairline frame in flat themes.',
  params: {
    boxW: 0.62,
    boxH: 0.62,
    inset: 0,
    breath: 0.06,
    strength: 1,
    aspect: 1,
    solid: 0,
  },
  glsl: `float sdRect(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float str = clamp(p_strength, 0.0, 2.0);
  float alive = step(0.03, str);

  vec2 p = vec2(uv.x * p_aspect, uv.y);
  float breathWave = p_breath * sin(TURN * U);
  float shift = p_inset + breathWave;
  vec2 halfBox = vec2(max(0.12, p_boxW * p_aspect + shift), max(0.12, p_boxH + shift));

  float dBox = sdRect(p, halfBox);
  float dPerim = abs(dBox);
  float pulse = 0.88 + 0.12 * sin(TURN * U);

  // Soft themes: glowing translucent rim hugging the box perimeter while keeping the interior clear for the selected item.
  float outerHalo = halo(max(dBox, 0.0), 0.2) * 0.38;
  float innerRim = step(dBox, 0.0) * exp(dBox * 9.5) * 0.28;
  float softA = (1.0 - S) * clamp((outerHalo + innerRim) * str * pulse, 0.0, 0.65) * alive;

  // Flat themes: crisp thin dashed perimeter guide in c0 (secondary) so there is never a grey fill patch or ghost.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float lineW = max(0.013 * min(1.3, 0.65 + 0.35 * str), max(0.55 * px, 0.75 * PIXEL));
  float aa = 0.5 * fwidth(dPerim) + 1e-5;
  float rimFlat = PIXEL > 0.0 ? stroke(dPerim, lineW) : 1.0 - smoothstep(lineW - aa, lineW + aa, dPerim);
  // Subtle dash breaks along the four sides so it clearly reads as a delicate inner selection guide.
  float seg = abs(uv.x * p_aspect) / max(halfBox.x, 0.05) > abs(uv.y) / max(halfBox.y, 0.05)
    ? uv.y * 5.0
    : uv.x * p_aspect * 5.0;
  float dash = step(0.28, fract(seg + 0.5));
  float flatA = S * rimFlat * dash * step(0.18, str) * alive;

  float a = max(softA, flatA);
  vec3 softCol = mix(c0, c1, clamp(0.32 * exp(-dPerim * 9.0), 0.0, 1.0));
  vec3 col = mix(softCol, c0, S);
  return vec4(col, a);
}`,
});

/**
 * Slowly turning segmented floor ring lying in ground space under the selected unit.
 * 4-fold rotational symmetry turns 1/4 turn per period for a completely seamless calm loop.
 */
export const selectionRing = defineShape({
  name: 'selection-ring',
  about: 'A calm 4-segment floor ring in ground space that turns slowly beneath a selected unit.',
  params: {
    radius: 0.76,
    thick: 0.055,
    spin: 1,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float w = p_thick;
  float r0 = p_radius;
  float alive = step(mix(0.004, 0.014, S), w) * step(0.08, r0);
  float pxW = PIXEL > 0.0 ? max(w, PIXEL * 0.9 * alive) : w;

  float r = length(uv);
  float ang = atan(uv.y, uv.x) - TURN * 0.25 * p_spin * U;
  // 4-fold symmetry: 4 smooth curved arcs spanning ~62% of each quadrant, separated by crisp gaps.
  float quad = fract(ang / (TURN * 0.25));
  float arcDist = abs(quad - 0.5) - 0.31;
  float arcDistR = arcDist * (TURN * 0.25 * max(r, 0.1));

  // Euclidean distance to the 4 rounded-end arc segments.
  vec2 q = vec2(max(arcDistR, 0.0), abs(r - r0));
  float dArc = (arcDistR > 0.0 ? length(q) : abs(r - r0)) - pxW * 0.5;

  // Fine continuous inner guide track just inside the rotating segments.
  float trackW = max(pxW * mix(0.36, 0.48, S), PIXEL * 0.92 * S * alive);
  float dTrack = abs(r - (r0 - pxW * 1.18)) - trackW * 0.5;
  float trackIn = fillw(dTrack, max(0.03, trackW * 1.4)) * alive * mix(0.45, 0.95, S);

  float arcIn = fillw(dArc, max(0.04, pxW * 1.3)) * alive;
  float arcHalo = (1.0 - S) * EDGE * 0.68 * halo(max(dArc, 0.0), min(0.13, pxW * 2.0)) * alive;
  float arcA = max(arcIn, arcHalo);

  float lead = smoothstep(0.15, 0.8, quad);
  vec3 arcCol = mix(c0, c1, (0.2 + 0.45 * lead) * (1.0 - S * 0.7));
  vec3 arcBody = mix(arcCol, inked(arcCol, dArc), smoothstep(0.05, 0.12, pxW) * S);

  float a = max(arcA, trackIn);
  vec3 col = mix(c2, mix(c0, arcBody, arcIn), clamp(arcA / max(a, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});
