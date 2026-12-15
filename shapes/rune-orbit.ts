// Arcane rune orbit shapes: a tilted, wobbling horizontal ring (`runeOrbitRing`), faint geometric
// lines connecting the glyphs (`runeOrbitLinks`), and 4 to 8 readable glowing rune symbols
// (`runeOrbitGlyphs`) that stay upright facing the viewer and dim as they pass behind the target.
//
// T controls just the opening. Every motion that follows uses full turns of U. Fixed loop bounds with
// no break or continue, keeping every shader WGSL-safe and derivative-clean across GPUs.
import { defineShape } from '../core/define.ts';

/** Shared orbital plane parameters read by all three shapes so ring, links and glyphs lock together. */
const ORBIT_PARAMS = {
  /** Glyph orbit radius as a share of the quad half-size; leave margin for glyph size and halo. */
  ringR: 0.60,
  /** Seconds to open and the initial wind-up, in turns. */
  opening: 0.28,
  winding: 0,
  /** Number of evenly spaced glyphs around the ring, 4..8. Rounded to a whole number. */
  glyphs: 6,
  /** Full turns around the ring per layer period. Rounded to a whole number so loops never jump. */
  spin: 1,
  /** Extra turn offset, in turns. Keep at 1 in the standing loop so close.p.turn can spin up smoothly. */
  turn: 0,
  /** Per-play constant phase offset, in turns. */
  phase: 0,
  /** Vertical perspective squish of the horizontal ring (0.2 edge-on .. 0.65 steeper view). */
  tilt: 0.38,
  /** Base roll angle of the ring plane, in radians. */
  roll: 0.17,
  /** Wobble amplitude multiplier; 0 holds the orbital plane steady. */
  wobble: 1,
  /** 1 for flat themes with no see-through paint (fx.look.solid > 0); 0 for soft glowing themes. */
  solid: 0,
};

// Shared GLSL helpers: periodic wobble that starts and ends at (p_roll, p_tilt) at U = 0 and U = 1
// so opening and standing layers meet with zero jump, plus segment SDF and straight-alpha compositing.
const ORBIT_GLSL = `
const float RUNE_TAU = 6.2831853;

vec4 runeOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

float runeSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float orbitStart() {
  return clamp(T / max(p_opening, 1e-4), 0.0, 1.0) - 1.0;
}

float orbitGrow() {
  float b = orbitStart();
  return 1.0 + 0.72 * b * b * (2.70158 * b + 1.70158);
}

float orbitTurns() {
  float b = orbitStart();
  return p_spin * U + p_turn + p_phase - p_winding * b * b;
}

vec2 orbitAngles() {
  float rl = p_roll + 0.11 * p_wobble * sin(RUNE_TAU * U);
  float tl = clamp(p_tilt + 0.055 * p_wobble * (sin(RUNE_TAU * U + 0.6) - sin(0.6)), 0.16, 0.78);
  return vec2(rl, tl);
}

vec3 orbitPoint(int idx, float cnt, float rl, float tl) {
  float ang = (float(idx) / cnt + orbitTurns()) * RUNE_TAU;
  float cx = cos(ang);
  float sz = sin(ang);
  vec2 rawP = vec2(cx, -sz * tl) * p_ringR * orbitGrow();
  return vec3(rot2(rl) * rawP, sz);
}
`;

// Eight distinct, readable arcane rune symbols in local [-1, 1] glyph coordinates (upright, facing viewer).
const GLYPH_GLSL = `
float runeSymbol(vec2 q, int gid) {
  float d = 10.0;
  vec2 aq = abs(q);
  if (gid == 0) {
    // Spear rune: vertical spine, wide top chevron and low crossbar.
    d = min(d, runeSeg(q, vec2(0.0, -0.80), vec2(0.0, 0.80)));
    d = min(d, runeSeg(vec2(aq.x, q.y), vec2(0.0, 0.80), vec2(0.54, 0.22)));
    d = min(d, runeSeg(q, vec2(-0.38, -0.28), vec2(0.38, -0.28)));
  } else if (gid == 1) {
    // Heritage diamond: crisp lozenge resting on crossed legs.
    vec2 dq = vec2(aq.x, abs(q.y - 0.18));
    d = min(d, runeSeg(dq, vec2(0.0, 0.62), vec2(0.52, 0.0)));
    d = min(d, runeSeg(vec2(aq.x, q.y), vec2(0.0, -0.44), vec2(0.48, -0.82)));
  } else if (gid == 2) {
    // Hourglass rune: twin uprights crossed by an X.
    d = min(d, runeSeg(aq, vec2(0.50, 0.0), vec2(0.50, 0.74)));
    d = min(d, runeSeg(aq, vec2(0.0, 0.0), vec2(0.50, 0.74)));
  } else if (gid == 3) {
    // Trident ward: upright stem splitting into twin upper branches with a base bar.
    d = min(d, runeSeg(q, vec2(0.0, -0.80), vec2(0.0, 0.80)));
    d = min(d, runeSeg(vec2(aq.x, q.y), vec2(0.0, -0.06), vec2(0.56, 0.68)));
    d = min(d, runeSeg(q, vec2(-0.34, -0.70), vec2(0.34, -0.70)));
  } else if (gid == 4) {
    // Twin branch rune: tall stem with two ascending right tines.
    d = min(d, runeSeg(q, vec2(-0.36, -0.80), vec2(-0.36, 0.80)));
    d = min(d, runeSeg(q, vec2(-0.36, 0.18), vec2(0.50, 0.76)));
    d = min(d, runeSeg(q, vec2(-0.36, -0.34), vec2(0.44, 0.18)));
  } else if (gid == 5) {
    // Twin beak rune: tall stem with upper and lower angled loops.
    d = min(d, runeSeg(q, vec2(-0.40, -0.80), vec2(-0.40, 0.80)));
    d = min(d, runeSeg(vec2(q.x, aq.y), vec2(-0.40, 0.78), vec2(0.46, 0.36)));
    d = min(d, runeSeg(vec2(q.x, aq.y), vec2(0.46, 0.36), vec2(-0.40, 0.0)));
  } else if (gid == 6) {
    // Arcane eye: split hex-chevron with central axis and equator bar.
    d = min(d, runeSeg(aq, vec2(0.0, 0.80), vec2(0.52, 0.26)));
    d = min(d, runeSeg(q, vec2(0.0, -0.80), vec2(0.0, 0.80)));
    d = min(d, runeSeg(q, vec2(-0.46, 0.0), vec2(0.46, 0.0)));
  } else {
    // Binding bolt: angular Z-sigil with flanking pips.
    d = min(d, runeSeg(q, vec2(-0.46, 0.76), vec2(0.46, 0.22)));
    d = min(d, runeSeg(q, vec2(0.46, 0.22), vec2(-0.46, -0.22)));
    d = min(d, runeSeg(q, vec2(-0.46, -0.22), vec2(0.46, -0.76)));
    d = min(d, length(q - vec2(-0.46, -0.68)) - 0.07);
    d = min(d, length(q - vec2(0.46, 0.68)) - 0.07);
  }
  return d;
}
`;

export const runeOrbitRing = defineShape({
  name: 'rune-orbit-ring',
  about:
    'A sleek tilted, wobbling orbital hoop framing the runes: c0 deeper base and back arc, c1 bright front arc, c2 travelling accent glint.',
  params: {
    ...ORBIT_PARAMS,
    /** Half-width of the orbital ring band in quad uv units. */
    width: 0.015,
  },
  glsl: `${ORBIT_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeFade = 1.0 - smoothstep(0.90, 0.98, max(abs(uv.x), abs(uv.y)));
  float on = step(0.025, p_ringR) * step(0.0025, p_width);

  vec2 angs = orbitAngles();
  float rl = angs.x;
  float tl = angs.y;
  vec2 p = rot2(-rl) * uv;
  vec2 ep = vec2(p.x, p.y / tl);
  float rEl = length(ep);
  float grad = length(vec2(ep.x, ep.y / tl)) / max(rEl, 1e-4);
  // Frame slightly outside the glyph orbit so the inscribed polygonal links read clearly inside it.
  float outerR = p_ringR * orbitGrow() * 1.08;
  float dOuter = (rEl - outerR) / max(grad, 1e-4);

  float depth = clamp(-p.y / max(outerR * tl, 1e-4), -1.0, 1.0);
  float front = 0.5 + 0.5 * depth;
  float theta = atan(-ep.y, ep.x);
  float cnt = max(4.0, floor(p_glyphs + 0.5));
  float rotAng = orbitTurns() * RUNE_TAU;
  float ticks = 0.5 + 0.5 * cos((theta - rotAng) * cnt * 2.0);
  float glint = pow(0.5 + 0.5 * cos(theta - rotAng), 3.0);

  float wMain = p_width * mix(0.72, 1.12, front);
  float wMainS = max(wMain, max(0.75 * px, 0.8 * PIXEL));

  float aMain = mix(
    max(stroke(dOuter, wMain), EDGE * 0.45 * halo(abs(dOuter), wMain * 3.2 + 0.016)),
    stroke(dOuter, wMainS),
    S
  );

  float depthFade = mix(mix(0.36, 0.92, front), 1.0, S);
  float aTot = clamp(aMain * depthFade * on * edgeFade, 0.0, 1.0);

  vec3 col = mix(c0, c1, front * 0.36 + 0.16 * ticks * front);
  col = mix(col, c2, 0.35 * glint * (0.35 + 0.65 * front));
  float dInk = abs(dOuter) - wMainS;
  float inkD = dInk * max(1.0, 0.09 / max(wMainS, 1e-4));
  return vec4(inked(col, inkD), aTot);
}`,
});

export const runeOrbitLinks = defineShape({
  name: 'rune-orbit-links',
  about:
    'Faint arcane chords connecting consecutive orbiting glyphs inside the tilted ring, with crisp anchor diamonds at each glyph.',
  params: {
    ...ORBIT_PARAMS,
    /** Half-width of the connecting lines in quad uv units; 0 draws nothing. */
    width: 0.009,
  },
  glsl: `${ORBIT_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeFade = 1.0 - smoothstep(0.90, 0.98, max(abs(uv.x), abs(uv.y)));
  float onAll = step(0.03, p_ringR) * step(1e-5, p_width);
  float cnt = clamp(floor(p_glyphs + 0.5), 4.0, 8.0);
  int iCnt = int(cnt + 0.5);

  vec2 angs = orbitAngles();
  float rl = angs.x;
  float tl = angs.y;

  float dChord = 10.0;
  float chordFront = 0.5;
  float dNode = 10.0;
  float nodeFront = 0.5;

  for (int i = 0; i < 8; i++) {
    float activeMask = step(float(i) + 0.5, cnt);
    int nxt = (i + 1 < iCnt) ? (i + 1) : 0;
    vec3 ga = orbitPoint(i, cnt, rl, tl);
    vec3 gb = orbitPoint(nxt, cnt, rl, tl);
    // Pull chord endpoints slightly inward so the faceted polygon separates cleanly from the outer ring.
    vec2 pa = ga.xy * 0.93;
    vec2 pb = gb.xy * 0.93;

    float ds = runeSeg(uv, pa, pb) + (1.0 - activeMask) * 10.0;
    float sf = 0.5 + 0.25 * (ga.z + gb.z);
    if (ds < dChord) {
      dChord = ds;
      chordFront = sf;
    }

    vec2 dq = abs(uv - pa);
    float dn = (dq.x + dq.y) * 0.7071 + (1.0 - activeMask) * 10.0;
    float nf = 0.5 + 0.5 * ga.z;
    if (dn < dNode) {
      dNode = dn;
      nodeFront = nf;
    }
  }

  float wLine = p_width * mix(0.75, 1.05, chordFront);
  float wLineS = length(vec2(wLine, max(0.55 * px, 0.65 * PIXEL)));
  float aLine = mix(
    max(stroke(dChord, wLine), EDGE * 0.42 * halo(dChord, wLine * 3.0 + 0.012)) * mix(0.35, 0.78, chordFront),
    stroke(dChord, wLineS),
    S
  );

  float rNode = p_width * 2.4 * mix(0.72, 1.1, nodeFront);
  float rNodeS = length(vec2(rNode, max(0.8 * px, 0.92 * PIXEL)));
  float dNodeB = dNode - mix(rNode, rNodeS, S);
  float aNode = mix(
    max(fillw(dNodeB, rNode * 2.0), EDGE * 0.55 * halo(max(dNodeB, 0.0), rNode * 2.0)) * mix(0.45, 0.9, nodeFront),
    fillw(dNodeB, rNodeS * 2.0),
    S
  );

  vec3 lineRgb = mix(c0, c1, 0.16 + 0.30 * chordFront);
  vec3 nodeRgb = mix(c1, c2, 0.50 * nodeFront);
  vec4 outCol = runeOver(vec4(nodeRgb, aNode), vec4(lineRgb, aLine));
  outCol.a *= onAll * edgeFade;
  return outCol;
}`,
});

export const runeOrbitGlyphs = defineShape({
  name: 'rune-orbit-glyphs',
  about:
    'Four to eight readable glowing arcane glyphs riding a tilted wobbling ring, turning to face the viewer and dimming as they pass behind.',
  params: {
    ...ORBIT_PARAMS,
    /** Half-size of each glyph in quad uv units. */
    glyphR: 0.165,
    /** Stroke half-thickness as a share of glyphR. */
    stroke: 0.145,
    /** 1 normal colours, 2 white-hot c1 flare as the glyphs snap into the target. */
    flare: 1,
  },
  glsl: `${ORBIT_GLSL}${GLYPH_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float edgeFade = 1.0 - smoothstep(0.92, 0.99, max(abs(uv.x), abs(uv.y)));
  float cnt = clamp(floor(p_glyphs + 0.5), 4.0, 8.0);
  float seedShift = floor(p_phase * 8.0);

  vec2 angs = orbitAngles();
  float rl = angs.x;
  float tl = angs.y;

  vec4 backAcc = vec4(c0 * 0.0, 0.0);
  vec4 frontAcc = vec4(c0 * 0.0, 0.0);

  for (int i = 0; i < 8; i++) {
    float onGlyph = step(float(i) + 0.5, cnt);
    vec3 gp = orbitPoint(i, cnt, rl, tl);
    float depth = gp.z;
    float front = 0.5 + 0.5 * depth;

    float gRad = p_glyphR * orbitGrow() * mix(0.68, 1.10, front);
    float sizeOn = onGlyph * step(0.003, gRad);

    // Upright facing the viewer with a gentle levitation bob and subtle perspective turn at the flanks.
    float bob = 0.016 * p_wobble * sin(RUNE_TAU * U + float(i) * 1.9);
    vec2 ctr = gp.xy + vec2(0.0, bob);
    float turnX = mix(0.84, 1.0, 0.5 + 0.5 * abs(depth));
    vec2 q = (uv - ctr) / max(gRad, 1e-4);
    q.x /= turnX;

    int gid = int(mod(float(i) + seedShift, 8.0));
    float dSym = runeSymbol(q, gid);
    float dUv = dSym * gRad;

    float sw = max(gRad * p_stroke, min(gRad * 0.4, max(0.63 * px, 0.72 * PIXEL)));
    float dBody = dUv - sw;

    // Crisp luminous rune stroke with restrained halo so every symbol stays razor-sharp in neon, toon and pixel.
    float aCore = fillw(dBody, max(gRad * 0.72, 0.025));
    float aHalo = (1.0 - S) * EDGE * 0.50 * halo(max(dBody, 0.0), gRad * 0.42) * (0.32 + 0.68 * front);
    float dimA = mix(mix(0.36, 1.0, smoothstep(0.0, 0.85, front)), 1.0, S);
    float aGlyph = clamp(max(aCore, aHalo) * dimA * sizeOn, 0.0, 1.0);

    // Alternate primary (c0) and accent (c2) around the ring so multi-colour styles shine across all themes.
    float isAlt = mod(float(i), 2.0);
    vec3 baseCol = mix(c0, c2, isAlt);
    float spine = 1.0 - smoothstep(0.0, sw * 0.78, dUv);
    // Flat themes dim back glyphs cleanly in brightness without translucent alpha ghosts.
    vec3 flatBase = baseCol * mix(0.62, 1.0, front);
    vec3 bodyCol = mix(baseCol, flatBase, S);
    bodyCol = mix(bodyCol, c1, spine * (0.24 + 0.56 * front) * mix(1.0, 0.62, S));
    bodyCol = mix(bodyCol, c1, clamp(p_flare - 1.0 + 0.6 * orbitStart() * orbitStart(), 0.0, 1.0));
    // Keep toon ink thin around the rune strokes so the bright glyph colour fills every stroke cleanly.
    float inkD = dBody * max(1.0, 0.075 / max(sw, 1e-4));
    vec3 finalCol = mix(baseCol, inked(bodyCol, inkD), clamp(aCore / max(aGlyph, 1e-4), 0.0, 1.0));

    vec4 gLayer = vec4(finalCol, aGlyph);
    float isFront = step(0.0, depth);
    frontAcc = runeOver(vec4(gLayer.rgb, gLayer.a * isFront), frontAcc);
    backAcc = runeOver(vec4(gLayer.rgb, gLayer.a * (1.0 - isFront)), backAcc);
  }

  vec4 res = runeOver(frontAcc, backAcc);
  res.a *= edgeFade;
  return res;
}`,
});
