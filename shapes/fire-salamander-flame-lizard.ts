// Custom shapes for fire.salamander-flame-lizard: banked glowing coal bed and basking spinefire salamander.
import { defineShape } from '../core/define.ts';

/**
 * Banked hearth bed of seamless faceted coals and glowing heat fissures that breathes warmly each period.
 * Uses c0 (hot fissure glow), c1 (charred coal crust chunks) and c2 (brightest core ember cracks & hot rim).
 */
export const coalBed = defineShape({
  name: 'coal-bed',
  about: 'Banked bed of faceted glowing coals and magma fissures that breathes gently with furnace heat.',
  thin: '',
  params: {
    radius: 0.84,
    glow: 1.0,
    rate: 2.0,
    bloom: 0.72,
  },
  glsl: `vec4 shape(vec2 uv) {
  float rate = max(floor(p_rate + 0.5), 1.0);
  float breath = 0.5 + 0.5 * sin(U * 6.2831853 * rate);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Gently lumpy coal mound perimeter so the hearth bed reads as stacked lumps rather than a flat disc.
  float edgeLump = 0.045 * sin(ang * 5.0 + PLAY * 6.283) + 0.03 * cos(ang * 8.0 - 1.2);
  float bedR = p_radius + edgeLump;
  float dBed = r - bedR;

  // Seamless 2x2 nearest-quadrant cellular Voronoi coal chunks (4 steps, zero grid boundary seams).
  vec2 g = uv * 3.1;
  vec2 cell = floor(g);
  vec2 f = fract(g);
  vec2 near = step(0.5, f) - 1.0;
  float minD1 = 8.0;
  float minD2 = 8.0;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 off = near + vec2(float(i), float(j));
      vec2 id = mod(cell + off + 16.0, 32.0);
      vec2 pt = off + 0.5 + 0.34 * (vec2(hash21(id + 1.3), hash21(id + 7.9)) - 0.5) - f;
      float d = length(pt);
      if (d < minD1) {
        minD2 = minD1;
        minD1 = d;
      } else if (d < minD2) {
        minD2 = d;
      }
    }
  }
  float crack = clamp(minD2 - minD1, 0.0, 1.0);
  float heatBias = (0.14 + 0.14 * p_glow) * (0.75 + 0.25 * breath) * (1.0 - 0.42 * clamp(r / max(bedR, 0.01), 0.0, 1.0));
  float isCrack = 1.0 - smoothstep(heatBias * 0.42, heatBias * 1.4, crack);
  float isHotCore = 1.0 - smoothstep(heatBias * 0.12, heatBias * 0.62, crack);

  // Coal chunk surface shading: c1 charred coal crust, c0 fiery fissure veins, c2 hot centre cracks.
  float centerWarm = 1.0 - smoothstep(0.0, bedR, r);
  vec3 chunkCol = mix(c1, c0, 0.15 + 0.3 * centerWarm * (0.65 + 0.35 * breath));
  vec3 fissureCol = mix(c0, c2, clamp(isHotCore * (0.65 + 0.35 * p_glow), 0.0, 1.0));
  vec3 bedCol = mix(chunkCol, fissureCol, isCrack);

  float body = fillw(dBed, 0.55);
  vec3 inkedCol = inked(bedCol, dBed);

  // Soft hearth glow outside the mound in soft themes only; zero in flat themes so no ghost or dither appears.
  float outerGlow = EDGE * p_bloom * (0.32 + 0.25 * p_glow) * (0.8 + 0.2 * breath) * halo(max(dBed, 0.0), 0.15) * (1.0 - smoothstep(0.92, 1.0, r));
  float alpha = max(body, outerGlow);
  vec3 glowCol = mix(c0, c2, 0.35 * breath);
  vec3 finalCol = mix(glowCol, inkedCol, clamp(body / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(finalCol, alpha);
}`,
});

/**
 * Sprawled fire salamander basking flat on the coals with a proud arched head, sweeping S-tail,
 * splayed legs, glowing eye, and a rippling row of tall flickering dorsal spine flames along its back.
 * Uses c0 (dorsal flames & hot belly glow), c1 (bold contrasting salamander body) and c2 (hot flame tips & eye).
 */
export const spinefireCrest = defineShape({
  name: 'spinefire-crest',
  about: 'Sprawled fire salamander basking on coals with a rippling row of dorsal spine flames.',
  thin: '',
  params: {
    spines: 5.0,
    flameH: 1.0,
    rate: 2.0,
    wobble: 1.0,
    bloom: 0.72,
  },
  glsl: `float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

// Smooth union for organic reptile neck, torso, tail and limb joints.
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Tapered flame tongue pointing upward with gentle sway.
float sdFlame(vec2 p, float h, float w, float lean) {
  float t = clamp(p.y / max(h, 0.01), 0.0, 1.0);
  vec2 q = vec2(p.x - lean * t * t, p.y);
  float halfW = w * sin(pow(t, 0.6) * 3.1415926) * (1.0 - 0.2 * t);
  float dy = max(-q.y, q.y - h);
  float dx = abs(q.x) - max(halfW, 0.005);
  return max(dx, dy);
}

vec4 shape(vec2 uv) {
  float rate = max(floor(p_rate + 0.5), 1.0);
  float phase = U * 6.2831853 * rate;
  float breath = sin(phase);
  // Scale uv inward so snout, curled tail, tallest flames and soft halo stay well inside the quad borders.
  vec2 p = uv * 1.26 + vec2(0.0, 0.24 + 0.024 * breath * p_wobble);

  // 1. Sculpted basking salamander silhouette: raised proud head right (+x), arched torso, sweeping S-tail left (-x).
  float dTorso = sdSegment(p, vec2(-0.34, -0.06), vec2(0.24, -0.02)) - (0.148 - 0.012 * breath * p_wobble);
  float dNeck = sdSegment(p, vec2(0.22, -0.01), vec2(0.46, 0.14)) - 0.105;
  float dSnout = sdSegment(p, vec2(0.44, 0.15), vec2(0.76, 0.09)) - 0.088;
  float dHorn = sdSegment(p, vec2(0.45, 0.2), vec2(0.32, 0.34)) - 0.036;
  // Sweeping S-curved tail curling gracefully upward past the left rim of the coal bed.
  float tailFlick = 0.055 * sin(phase + 0.9) * p_wobble;
  float dTail1 = sdSegment(p, vec2(-0.34, -0.06), vec2(-0.66, -0.14)) - 0.088;
  float dTail2 = sdSegment(p, vec2(-0.66, -0.14), vec2(-0.88, 0.08 + tailFlick)) - 0.052;
  float dTail3 = sdSegment(p, vec2(-0.88, 0.08 + tailFlick), vec2(-0.78, 0.3 + tailFlick)) - 0.032;
  // Splayed basking front and hind legs gripping the hot coals.
  float dLegF = sdSegment(p, vec2(0.2, -0.09), vec2(0.42, -0.28)) - 0.054;
  float dLegB = sdSegment(p, vec2(-0.24, -0.1), vec2(-0.4, -0.28)) - 0.056;

  float dHead = smin(dSnout, dHorn, 0.04);
  float dCoreBody = smin(dTorso, smin(dNeck, dHead, 0.055), 0.06);
  float dTail = smin(dTail1, smin(dTail2, dTail3, 0.045), 0.05);
  float dBody = smin(smin(dCoreBody, dTail, 0.06), min(dLegF, dLegB), 0.04);

  // 2. Rippling row of tall flickering dorsal spine flames from neck crest back to the curled tail.
  float count = clamp(floor(p_spines + 0.5), 3.0, 7.0);
  float dFlames = 10.0;
  float flameHeat = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float isLit = step(fi + 0.5, count);
    float frac = fi / max(count - 1.0, 1.0);
    float sx = mix(0.32, -0.74, frac);
    float sy = mix(0.14, 0.06, frac) + 0.045 * sin(frac * 3.14159);
    float ripple = 0.5 + 0.5 * sin(phase - fi * 0.95);
    float hScale = (0.42 + 0.25 * sin(frac * 3.14159 + 0.35)) * (0.72 + 0.38 * ripple) * p_flameH;
    float wScale = (0.1 + 0.04 * (1.0 - frac)) * (0.85 + 0.2 * p_flameH);
    float lean = (0.09 * sin(phase + fi * 1.25) - 0.06 * frac) * p_wobble;
    float df = sdFlame(p - vec2(sx, sy), hScale, wScale, lean);
    float maskedDf = mix(10.0, df, isLit);
    if (maskedDf < dFlames) {
      dFlames = maskedDf;
      flameHeat = clamp((p.y - sy) / max(hScale, 0.02), 0.0, 1.0);
    }
  }

  // 3. Bright glowing eye & ember flank spots.
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float eyeR = max(0.044, px * 1.2);
  float dEye = length(p - vec2(0.56, 0.16)) - eyeR;
  float spotA = length(p - vec2(0.12, -0.01)) - 0.044;
  float spotB = length(p - vec2(-0.08, -0.03)) - 0.048;
  float spotC = length(p - vec2(-0.28, -0.05)) - 0.04;
  float dSpots = min(spotA, min(spotB, spotC));

  float flameFill = fillw(dFlames, 0.28);
  float bodyFill = fillw(dBody, 0.32);
  float eyeFill = fillw(dEye, eyeR * 2.5);
  float spotFill = fillw(dSpots, 0.1);

  // Dorsal flames transition from c0 at the spine base to blazing c2 at the tips.
  vec3 flameCol = inked(mix(c0, c2, smoothstep(0.15, 0.85, flameHeat)), dFlames * 1.25);

  // Salamander body uses bold c1 (contrasting cleanly over the coal bed) with glowing c0 belly & c2 eye/spots.
  float bellyWarm = 1.0 - smoothstep(-0.22, 0.04, p.y);
  vec3 bodyBase = mix(c1, c0, bellyWarm * 0.36);
  bodyBase = mix(bodyBase, c2, spotFill * 0.85);
  vec3 bodyCol = inked(bodyBase, dBody);
  bodyCol = mix(bodyCol, inked(c2, dEye * 1.4), eyeFill);

  float solidAlpha = max(flameFill, bodyFill);
  vec3 solidCol = mix(flameCol, bodyCol, clamp(bodyFill / max(solidAlpha, 0.0001), 0.0, 1.0));
  float tipMask = flameFill * (1.0 - bodyFill * 0.9);
  solidCol = mix(solidCol, flameCol, tipMask);

  // Soft flame halo in soft themes only; taper cleanly before the quad edge so it never clips.
  float dGlow = min(dFlames, dBody);
  float borderFade = 1.0 - smoothstep(0.82, 0.96, max(abs(uv.x), abs(uv.y)));
  float glowAlpha = EDGE * p_bloom * 0.4 * halo(max(dGlow, 0.0), 0.13) * borderFade;
  float alpha = max(solidAlpha, glowAlpha);
  vec3 glowCol = mix(c0, c2, 0.45);
  vec3 finalCol = mix(glowCol, solidCol, clamp(solidAlpha / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(finalCol, alpha);
}`,
});
