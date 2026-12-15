// Custom shapes for summon.manticore-tail-spike-volley: a coiled segmented scorpion tail charging from base to
// wire-hot stinger tip, and resonant harmonic hum rings pulsing inside the coil.
import { defineShape } from '../core/define.ts';

/**
 * A coiled, segmented manticore scorpion tail folding into a tight spiral over the shoulder, aiming its barbed
 * stinger forward along +x. Articulated chitin plates with crisp joint notches and dorsal ridges light up
 * sequentially from base to stinger, building to an incandescent wire-hot barb at the tip.
 * c0 is the deep carapace base, c1 the energised segment charge, c2 the white-hot stinger filament and charge crest.
 */
export const manticoreTail = defineShape({
  name: 'manticore-tail',
  about: 'A coiled segmented scorpion tail whose plates charge sequentially from base to a glowing barbed stinger.',
  params: { tight: 0.55, segments: 6, wave: 0.5, glow: 0.85, thick: 1, open: 1 },
  glsl: `vec2 tailPoint(float s, float tight) {
  float a1 = 1.62 - (tight - 0.55) * 0.55;
  float sweep = 2.75 + tight * 1.65;
  float a = a1 + (1.0 - s) * sweep;
  float r = mix(0.76, 0.3 - tight * 0.08, pow(s, 0.88));
  return vec2(cos(a) * r, sin(a) * r);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float scale = clamp(p_thick, 0.0, 2.0);
  if (scale <= 0.001 || p_open <= 0.001) return vec4(0.0);

  float tight = clamp(p_tight, 0.0, 1.0);
  float count = clamp(floor(p_segments + 0.5), 4.0, 7.0);
  float reach = clamp(p_open, 0.05, 1.0);
  float dMin = 9.0;
  float dJoint = 9.0;
  float segS = 0.0;
  float isTip = 0.0;
  float innerHot = 0.0;

  // Articulated armoured carapace segments along the spiral curve with distinct joint gaps and dorsal spines.
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < count) {
      float s0 = ((fi + 0.1) / count) * reach;
      float s1 = ((fi + 0.76) / count) * reach;
      float sm = 0.5 * (s0 + s1);
      vec2 p0 = tailPoint(s0, tight);
      vec2 p1 = tailPoint(s1, tight);
      vec2 pa = uv - p0;
      vec2 ba = p1 - p0;
      float segLen = max(length(ba), 1e-4);
      float h = clamp(dot(pa, ba) / (segLen * segLen), 0.0, 1.0);
      // Outward-and-backward tapered chitin spur along the dorsal crest of each carapace plate.
      vec2 dir = ba / segLen;
      vec2 outN = vec2(-dir.y, dir.x);
      vec2 spurBase = mix(p0, p1, 0.56) + outN * (mix(0.065, 0.04, sm) * scale);
      vec2 spurTip = spurBase + (outN * 0.075 - dir * 0.05) * scale;
      vec2 sba = spurTip - spurBase;
      float sh = clamp(dot(uv - spurBase, sba) / max(dot(sba, sba), 1e-4), 0.0, 1.0);
      float spurRad = mix(0.044, 0.012, sh) * mix(1.0, 0.65, sm) * scale;
      float dSpine = length(uv - spurBase - sba * sh) - max(spurRad, PIXEL > 0.0 ? PIXEL * 0.6 : 0.0);

      // Flared carapace plate: slightly fuller in the centre, pinched cleanly at each joint.
      float plateShape = 0.72 + 0.34 * sin(h * 3.14159265);
      float rad = mix(0.105, 0.064, sm) * scale * plateShape;
      rad = max(rad, PIXEL > 0.0 ? PIXEL * 1.0 : 0.0);
      float dPlate = min(length(pa - ba * h) - rad, dSpine);
      if (dPlate < dMin) {
        dMin = dPlate;
        segS = sm;
        isTip = 0.0;
        innerHot = smoothstep(rad, 0.0, length(pa - ba * h));
      }
      // Subtle connecting tendon core inside the joint gap so segments stay linked while reading cleanly apart.
      if (fi + 1.0 < count) {
        vec2 j0 = p1;
        vec2 j1 = tailPoint(((fi + 1.1) / count) * reach, tight);
        vec2 jpa = uv - j0;
        vec2 jba = j1 - j0;
        float jh = clamp(dot(jpa, jba) / max(dot(jba, jba), 1e-4), 0.0, 1.0);
        float dj = length(jpa - jba * jh) - mix(0.042, 0.026, sm) * scale;
        dJoint = min(dJoint, dj);
      }
    }
  }

  // Wicked curved scorpion stinger needle jutting forward along +x from the final segment.
  vec2 tipBase = tailPoint(0.92 * reach, tight);
  vec2 tipPrev = tailPoint(max(0.0, 0.8 * reach), tight);
  vec2 tanDir = normalize(tipBase - tipPrev + vec2(1e-4, 0.0));
  vec2 inN = vec2(tanDir.y, -tanDir.x);
  vec2 tipMid = tipBase + (tanDir * 0.16 + inN * 0.03) * reach;
  vec2 tipEnd = tipBase + (tanDir * 0.34 + inN * 0.12) * reach;

  // Bulbous venom ampulla + curved sharp barb tip.
  vec2 ba1 = tipMid - tipBase;
  float h1 = clamp(dot(uv - tipBase, ba1) / max(dot(ba1, ba1), 1e-4), 0.0, 1.0);
  float r1 = mix(0.088, 0.052, h1) * scale;
  float dBulb = length(uv - tipBase - ba1 * h1) - max(r1, PIXEL > 0.0 ? PIXEL * 0.9 : 0.0);

  vec2 ba2 = tipEnd - tipMid;
  float h2 = clamp(dot(uv - tipMid, ba2) / max(dot(ba2, ba2), 1e-4), 0.0, 1.0);
  float r2 = mix(0.052, 0.015, h2) * scale;
  float dNeedle = length(uv - tipMid - ba2 * h2) - max(r2, PIXEL > 0.0 ? PIXEL * 0.75 : 0.0);

  float dTip = min(dBulb, dNeedle);
  if (dTip < dMin) {
    dMin = dTip;
    segS = 1.0;
    isTip = 1.0;
    innerHot = smoothstep(max(r1, 0.035), 0.0, min(length(uv - tipBase - ba1 * h1), length(uv - tipMid - ba2 * h2)));
  }

  // Charge pulse sweeps smoothly from base (0) to stinger (1), with persistent wire-hot heat at the barb.
  float chargeBand = clamp(1.0 - abs(segS - p_wave * 1.15) * 2.5, 0.0, 1.0);
  float tipHeat = clamp((smoothstep(0.6, 1.0, segS) * 0.65 + isTip * 0.58) * p_glow, 0.0, 1.0);
  float lit = clamp(max(chargeBand * 0.9, tipHeat), 0.0, 1.0);

  float soft = step(0.2, EDGE);
  float bodyA = fill(dMin);
  float jointA = fill(dJoint) * (soft > 0.5 ? 0.85 : 1.0);
  float glowR = (0.09 + 0.14 * lit) * (0.65 + 0.35 * p_glow);
  float glowA = soft * EDGE * (0.42 + 0.44 * lit) * halo(max(dMin, 0.0), glowR);
  float minVis = soft > 0.5 ? 1.0 : step(0.75 * px, 0.055 * scale);
  float a = clamp(max(max(bodyA, jointA), glowA), 0.0, 1.0) * minVis;

  // Deep chitin (c0) -> charged segment glow (c1) -> incandescent wire-hot stinger & ridge (c2).
  // Joint crevices stay slightly deeper so every segment separates crisply even in flat themes.
  vec3 col = mix(c0, c1, clamp(lit * 1.18, 0.0, 1.0));
  float hotCore = clamp((chargeBand * 0.6 + tipHeat * 0.88) * (0.45 + 0.55 * innerHot), 0.0, 1.0);
  col = mix(col, c2, hotCore);
  if (jointA > bodyA) col = c0;

  float dEdge = min(dMin, dJoint);
  float inkD = dEdge * max(1.0, 0.12 / max(0.062 * scale, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});

/**
 * Low resonant hum waves pulsing inside the scorpion tail coil around the poised stinger. Concentric harmonic
 * rings breathe and vibrate with the coil's acoustic hum. c0 is the main resonance band, c1 the accent harmonic
 * wave, c2 the hot inner resonance core.
 */
export const coilHum = defineShape({
  name: 'coil-hum',
  about: 'Resonant concentric hum rings vibrating inside the coiled tail around the charging stinger.',
  params: { radius: 0.55, width: 0.075, depth: 0.7, rings: 2, wobble: 0.02, bloom: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = max(p_width, 0.0);
  if (w <= 0.0005) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Exact periodic harmonic hum vibration in both angle and U (seamless loop wrap).
  float phase = U * 6.2831853;
  float vib = p_wobble * (0.65 * sin(ang * 3.0 + phase + PLAY * 6.2831853) + 0.35 * cos(ang * 5.0 - phase));

  float r1 = p_radius + vib;
  float hw1 = w * 0.5;
  float d1 = abs(r - r1) - hw1;

  float r2 = max(0.08, p_radius * 0.58) - vib * 0.7;
  float hw2 = w * 0.38 * clamp(p_depth, 0.25, 1.2);
  float d2 = abs(r - r2) - hw2;
  float innerOn = step(1.5, p_rings) * smoothstep(0.14, 0.24, p_radius);

  float soft = step(0.2, EDGE);
  float a1 = soft > 0.5
    ? max(fill(d1), EDGE * 0.52 * p_bloom * halo(max(d1, 0.0), w * 1.6 + 0.02))
    : stroke(r - r1, max(hw1, 0.85 * PIXEL)) * step(0.75 * px, max(hw1, PIXEL > 0.0 ? PIXEL * 0.8 * step(0.03, w) : 0.0));
  float a2 = soft > 0.5
    ? innerOn * max(fill(d2), EDGE * 0.44 * p_bloom * halo(max(d2, 0.0), w * 1.2 + 0.015)) * 0.85
    : innerOn * stroke(r - r2, max(hw2, 0.85 * PIXEL)) * step(0.75 * px, max(hw2, PIXEL > 0.0 ? PIXEL * 0.8 * step(0.03, hw2 * 2.0) : 0.0));

  // Subtle soft resonant field glow inside the coil on soft themes only (0 on flat themes).
  float coreField = soft * p_bloom * 0.28 * clamp(p_depth, 0.0, 1.2) * (1.0 - smoothstep(0.0, max(p_radius, 0.2), r));
  float a = clamp(max(max(a1, a2), coreField), 0.0, 1.0);

  float edgeT = clamp((r - r1) / max(w, 0.001) + 0.5, 0.0, 1.0);
  vec3 col1 = mix(c2, c0, smoothstep(0.2, 0.75, edgeT));
  vec3 col = a2 > a1 * 0.9 ? c1 : col1;
  if (coreField > max(a1, a2)) col = mix(c1, c2, 0.45);

  float dMin = innerOn > 0.5 ? min(d1, d2) : d1;
  float inkD = dMin * max(1.0, 0.12 / max(w, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
