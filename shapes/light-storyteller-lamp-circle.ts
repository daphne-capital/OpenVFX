// Custom shapes for light.storyteller-lamp-circle:
// 1. storytellerLampPool: warm courtyard light pool and radial ring of stitched felt cushions beneath the seated listeners.
// 2. storytellerListenerRing: ring of seated cloaked listeners whose faces brighten toward the central lamp while brow shadows deepen.
// 3. storytellerLowLamp: low central brass oil lamp with scalloped dish, lantern glass, and dancing teardrop flame.
import { defineShape } from '../core/define.ts';

/** Warm courtyard light pool and radial ring of felt cushions around the low central lamp. */
export const storytellerLampPool = defineShape({
  name: 'storyteller-lamp-pool',
  about:
    'A warm circular pool of lamplight across a courtyard mat ringed by plush felt cushions for seated listeners. ' +
    'c0 paints the warm light pool, c1 the felt cushions & outer woven mat rim, c2 the stitched cushion trim & inner warm rays.',
  params: {
    /** Number of felt cushions around the ring, 6..14. */
    faces: 10,
    /** Warmth & light-pool expansion factor, 0.35..1.85. */
    warmth: 1,
    /** Softness & radial spread of the outer lamplight rim, 0.30..1.85. */
    rimSoft: 1,
    /** Breathing pause swell 0..1 (brightens during the teller pause). */
    pause: 0.5,
    /** 1 for flat themes (toon/pixel), 0 for soft themes. */
    solid: 0,
    /** Line/chunk scale. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdPillPool(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  if (r > 0.96) return vec4(0.0);

  float faces = clamp(floor(p_faces + 0.5), 6.0, 14.0);
  float warmth = clamp(p_warmth, 0.35, 1.85);
  float rimSoft = clamp(p_rimSoft, 0.30, 1.85);
  float pause = clamp(p_pause, 0.0, 1.0);

  // Polar sector for each felt cushion seated around the ring at radius 0.67.
  float tau = 6.2831853;
  float sector = tau / faces;
  float ang = atan(uv.y, uv.x) + PLAY * 0.62;
  float idx = floor((ang + 3.14159265) / sector);
  float localAng = mod(ang + 3.14159265, sector) - sector * 0.5;

  // Cushion local coordinates: plush rounded felt floor cushions tucked at seatR = 0.72 beneath each seated listener.
  float seatR = 0.72;
  vec2 cp = vec2(r - seatR, localAng * r);
  float arcHalf = min(sector * seatR * 0.40, 0.195);
  float radHalf = 0.138;
  float dCushion = sdPillPool(cp, vec2(radHalf, arcHalf), min(radHalf, arcHalf) * 0.86);

  // Stitched inner cushion trim ring (c2 accent) catching warm lamplight on the inward side.
  float dTrim = abs(dCushion + 0.032) - max(0.014 * p_line, PIXEL * 0.72);

  // Central woven courtyard mat / warm light pool spanning inside the cushion circle.
  float poolR = clamp(0.56 + 0.08 * rimSoft + 0.05 * pause * warmth, 0.48, 0.78);
  float dPool = r - poolR;

  // Two concentric warm hearth rings around the low lamp so flat themes have rich woven carpet depth too.
  float innerR = 0.28 + 0.035 * pause;
  float midR = 0.46 + 0.035 * rimSoft;
  float dInnerRing = abs(r - innerR) - max(0.022 * p_line * (0.75 + 0.25 * rimSoft), PIXEL * 0.85);
  float dMidRing = abs(r - midR) - max(0.016 * p_line, PIXEL * 0.72);
  float dRings = min(dInnerRing, dMidRing);

  // Subtle radial warm light spokes pointing toward each seated listener.
  float spokeAng = abs(localAng) * r;
  float spokeW = max(0.020 * (0.7 + 0.3 * rimSoft) * p_line, PIXEL * 0.72);
  float dSpoke = max(spokeAng - spokeW, max(0.14 - r, r - (seatR - 0.10)));

  float mPool = fillw(dPool, 0.16);
  float mInnerRing = fillw(dRings, 0.07) * mPool;
  float mSpoke = fillw(dSpoke, 0.08) * mPool;
  float mCushion = fillw(dCushion, 0.11);
  float mTrim = fillw(dTrim, 0.065) * mCushion;

  // Soft radial light pool gradient (vivid solid warmth in flat themes, silky feathered falloff in soft themes).
  float softFalloff = 1.0 - smoothstep(0.18, poolR + 0.14 * rimSoft, r);
  vec3 col = c0;
  float alpha = 0.0;

  if (S > 0.5) {
    if (mPool > 0.001) {
      vec3 poolCol = mix(c0, c2, 0.22 * pause + 0.35 * mInnerRing + 0.30 * mSpoke);
      col = poolCol;
      alpha = max(alpha, mPool);
    }
  } else {
    float poolA = softFalloff * clamp(0.46 + 0.22 * warmth + 0.16 * pause, 0.28, 0.84);
    if (poolA > 0.001) {
      vec3 poolCol = mix(c0, c2, clamp(0.22 + 0.40 * (1.0 - r / max(poolR, 0.2)) + 0.28 * mSpoke, 0.0, 0.85));
      col = poolCol;
      alpha = max(alpha, poolA);
    }
    if (mInnerRing > 0.001) {
      col = mix(col, c2, mInnerRing * 0.72);
      alpha = max(alpha, mInnerRing * 0.75);
    }
  }

  // Felt cushions in c1 (secondary), brightened along their inward edge facing the lamp with c2 stitched trim.
  if (mCushion > 0.001) {
    float facing = clamp(0.5 - cp.x / max(radHalf * 1.4, 0.05), 0.0, 1.0);
    vec3 cushCol = mix(c1, c0, facing * (0.28 + 0.24 * pause * warmth));
    cushCol = mix(cushCol, c2, 0.88 * mTrim);
    col = mix(col, cushCol, mCushion);
    alpha = max(alpha, mCushion);
  }

  // Ink outline on felt cushions and flat-theme pool edge (never drowning thin details).
  float inkD = S > 0.5 ? min(dCushion, dPool * 1.3) : dCushion;
  col = inked(col, inkD);

  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Ring of seated cloaked listeners whose faces brighten toward the lamp while brow shadows slowly deepen. */
export const storytellerListenerRing = defineShape({
  name: 'storyteller-listener-ring',
  about:
    'A circle of seated listeners leaning toward the central storyteller lamp: rounded cloaked shoulders, warm lamp-lit faces ' +
    'and deepening brow shadows during each storytelling pause. c0 warm lit face & rim, c1 shaded cloak & brow shadow, c2 cheek & brow highlight.',
  params: {
    /** Number of seated listeners around the ring, 6..14. */
    faces: 10,
    /** Warmth brightness on faces and shoulder rims, 0.35..1.85. */
    warmth: 1,
    /** Breadth and feathering of the warm face/shoulder rim light, 0.30..1.85. */
    rimSoft: 1,
    /** Pause cycle 0..1: as the teller pauses, faces brighten and brow shadows deepen. */
    pause: 0.5,
    /** Pause depth amplitude, 0.20..1.50. */
    pauseAmp: 0.75,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line/chunk multiplier. */
    line: 1,
  },
  thin: '',
  glsl: `
float sdPillFace(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float r = length(uv);
  if (r < 0.36 || r > 0.96) return vec4(0.0);

  float faces = clamp(floor(p_faces + 0.5), 6.0, 14.0);
  float warmth = clamp(p_warmth, 0.35, 1.85);
  float rimSoft = clamp(p_rimSoft, 0.30, 1.85);
  float pause = clamp(p_pause, 0.0, 1.0);
  float pauseAmp = clamp(p_pauseAmp, 0.20, 1.50);

  float tau = 6.2831853;
  float sector = tau / faces;
  float ang = atan(uv.y, uv.x) + PLAY * 0.62;
  float idx = floor((ang + 3.14159265) / sector);
  float localAng = mod(ang + 3.14159265, sector) - sector * 0.5;

  // Subtle individual head tilt and lean-in per listener using bounded hash.
  float h = hash21(vec2(idx + 2.3, floor(PLAY * 43.0) + 5.1));
  float leanIn = (pause * pauseAmp) * (0.022 + 0.014 * h);
  float seatR = 0.67 - leanIn;

  // Local listener frame: x = outward away from lamp (-x faces the central lamp!), y = left/right across shoulders.
  vec2 lp = vec2(r - seatR, localAng * r);
  float sizeScale = clamp(10.0 / faces, 0.72, 1.18);

  // Rounded cloaked shoulders curving organically behind each seated listener (+x side).
  float shW = 0.076 * sizeScale;
  float shH = min(sector * seatR * 0.37, 0.165 * sizeScale);
  float dShoulders = sdPillFace(lp - vec2(0.058 * sizeScale, 0.0), vec2(shW, shH), shW * 0.92);

  // Sculpted head / face oval leaning inward toward the warm lamp.
  float headR = 0.105 * sizeScale;
  vec2 headP = lp - vec2(-0.020 * sizeScale, (h - 0.5) * 0.015);
  float dHead = length(headP) - headR;

  // Inward-facing warm lamp-lit face crescent resting on the lamp-facing front half of each head (-x side).
  vec2 faceP = headP - vec2(-0.028 * sizeScale, 0.0);
  float dFace = length(faceP / vec2(0.78, 1.0)) * 0.84 - headR * 0.80;
  dFace = max(dFace, dHead + 0.008);

  // Twin deepening brow-shadow hollows nestled symmetrically under the brow ridge!
  // Deepen visibly as pause rises (pause * pauseAmp), framing the warm glowing cheeks/nose below them.
  float browDepth = clamp(0.30 + 0.58 * pause * pauseAmp, 0.18, 0.96);
  vec2 browP = vec2(headP.x + 0.010 * sizeScale, abs(headP.y) - headR * 0.30);
  float browR = (0.019 + 0.016 * browDepth) * sizeScale;
  float dBrow = max(length(browP / vec2(0.75, 1.25)) * 0.92 - browR, dHead + 0.012);

  // Warm rim light wrapping along the lamp-facing shoulder edge and hood!
  float rimW = max((0.026 + 0.034 * rimSoft) * sizeScale, PIXEL * 0.85);
  float dShoulderRim = max(abs(dShoulders) - rimW, lp.x - 0.042 * sizeScale);
  dShoulderRim = max(dShoulderRim, dShoulders);

  float dAll = min(dShoulders, dHead);
  float mShoulders = fillw(dShoulders, 0.10);
  float mHead = fillw(dHead, 0.10);
  float mFace = fillw(dFace, 0.09 + 0.05 * (1.0 - S) * rimSoft) * mHead;
  float mBrow = fillw(dBrow, 0.075) * mHead;
  float mRim = fillw(dShoulderRim, 0.075) * mShoulders;

  float brighten = clamp(0.45 + 0.35 * warmth + 0.32 * pause * pauseAmp, 0.25, 1.0);
  vec3 cloakDark = c1 * (S > 0.5 ? 0.68 : 0.62);
  vec3 browShadowCol = c1 * (S > 0.5 ? 0.36 : 0.30);

  vec3 col = cloakDark;
  float alpha = 0.0;

  if (mShoulders > 0.001) {
    col = cloakDark;
    alpha = max(alpha, mShoulders);
  }
  if (mRim > 0.001) {
    col = mix(col, mix(c0, c2, 0.42 * brighten), mRim * (S > 0.5 ? 1.0 : 0.90));
    alpha = max(alpha, mRim);
  }
  if (mHead > 0.001) {
    col = mix(col, mix(cloakDark, c1, 0.35), mHead);
    alpha = max(alpha, mHead);
  }
  if (mFace > 0.001) {
    // Lamp-facing cheek & nose glow brightly in c0 -> c2 as the teller pauses!
    float cheekLit = clamp(0.55 - faceP.x / max(headR * 1.4, 0.03), 0.0, 1.0);
    vec3 faceCol = mix(c0, c2, clamp(cheekLit * (0.45 + 0.45 * brighten), 0.0, 0.95));
    col = mix(col, faceCol, mFace);
    alpha = max(alpha, mFace);
  }
  if (mBrow > 0.001) {
    // Shadows under the brows slowly deepen during the teller pause.
    col = mix(col, browShadowCol, mBrow * (0.45 + 0.48 * browDepth));
    alpha = max(alpha, mBrow);
  }

  // Soft warm rim halo hugging the lamp-facing front of each listener in soft themes.
  float rimHalo = (1.0 - S) * EDGE * clamp(0.28 * warmth * (0.55 + 0.45 * rimSoft), 0.10, 0.60) * halo(max(dFace, 0.0), 0.055 + 0.05 * rimSoft);
  if (rimHalo > alpha) {
    col = mix(c0, c2, 0.38);
    alpha = rimHalo;
  }

  col = inked(col, dAll * max(1.0, 0.08 / max(headR, 0.02)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});

/** Low central brass storyteller lamp with hammered dish, glowing glass lantern, and dancing flame. */
export const storytellerLowLamp = defineShape({
  name: 'storyteller-low-lamp',
  about:
    'A low brass oil lamp resting at the centre of the seated circle: scalloped metal dish, glowing oil chamber, ' +
    'and warm dancing flame that swells gently during each pause. c0 lantern glow & flame, c1 brass dish, c2 hot inner wick core.',
  params: {
    /** Warmth brightness & flame size, 0.35..1.85. */
    warmth: 1,
    /** Pause swell 0..1 matching the seated circle. */
    pause: 0.5,
    /** Periodic flicker phase in radians (0..2*PI over loop period). */
    flicker: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
    /** Line/chunk scale. */
    line: 1,
  },
  thin: '',
  glsl: `
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float warmth = clamp(p_warmth, 0.35, 1.85);
  float pause = clamp(p_pause, 0.0, 1.0);
  float r = length(uv);
  if (r > 0.94) return vec4(0.0);

  // Scalloped octagonal brass base dish (c1 secondary).
  float ang = atan(uv.y, uv.x);
  float scallop = 0.024 * cos(ang * 8.0);
  float dishR = 0.52 + scallop;
  float dDish = r - dishR;

  // Inner brass rim groove around the lantern glass.
  float dRim = abs(r - 0.38) - max(0.036 * p_line, PIXEL * 0.95);

  // Warm glowing oil glass globe (c0 primary).
  float globeR = 0.33 + 0.03 * pause;
  float dGlobe = r - globeR;

  // Dancing central teardrop/oval flame pulsing cleanly with the periodic flicker phase.
  float swayX = 0.032 * sin(p_flicker * 2.0 + PLAY * 6.2831853);
  float swayY = 0.024 * cos(p_flicker * 3.0);
  float flameR = clamp((0.16 + 0.045 * warmth + 0.035 * pause), 0.14, 0.27);
  float dFlame = length(uv - vec2(swayX, swayY + 0.03)) - flameR;
  float dCore = length(uv - vec2(swayX * 0.6, swayY + 0.02)) - flameR * 0.54;

  float mDish = fillw(dDish, 0.14);
  float mRim = fillw(dRim, 0.08) * mDish;
  float mGlobe = fillw(dGlobe, 0.12) * mDish;
  float mFlame = fillw(dFlame, 0.10);
  float mCore = fillw(dCore, 0.08);

  vec3 col = c1;
  float alpha = 0.0;

  if (mDish > 0.001) {
    col = c1;
    alpha = max(alpha, mDish);
  }
  if (mRim > 0.001) {
    col = mix(col, mix(c1, c0, 0.55), mRim);
    alpha = max(alpha, mRim);
  }
  if (mGlobe > 0.001) {
    col = mix(col, c0, mGlobe);
    alpha = max(alpha, mGlobe);
  }
  if (mFlame > 0.001) {
    col = mix(col, mix(c0, c2, 0.52), mFlame);
    alpha = max(alpha, mFlame);
  }
  if (mCore > 0.001) {
    col = mix(col, c2, mCore);
    alpha = max(alpha, mCore);
  }

  float lampHalo = (1.0 - S) * EDGE * clamp(0.45 * warmth * (0.7 + 0.3 * pause), 0.20, 0.85) * halo(max(dGlobe, 0.0), 0.34);
  if (lampHalo > alpha) {
    col = mix(c0, c2, 0.35);
    alpha = lampHalo;
  }

  col = inked(col, min(dDish, max(dDish, dGlobe * 1.4)));
  return vec4(col, clamp(alpha, 0.0, 1.0));
}
`,
});
