// Shapes for the battery post crust fizz effect: a machined metal terminal post with hex clamp collar,
// and an organic frosted corrosive crust bloom with uneven creeping fingers and chalky mineral nodules.
import { defineShape } from '../core/define.ts';

/** A machined battery terminal post: hex clamp collar (c0), cylindrical post cap (c1) and bright metal bevel/sheen (c2). */
export const terminalPost = defineShape({
  name: 'terminal-post',
  about: 'A top-down metal battery terminal post with a hex clamp collar, bevelled cap rim and metallic sheen.',
  params: {
    /** Outer hex clamp radius in uv units. */
    radius: 0.74,
    /** Inner cylindrical post cap radius in uv units. */
    cap: 0.49,
    /** Metallic bevel width in uv units. */
    bevel: 0.085,
    /** Clearing shine sweep progress 0..1; 0 holds a subtle steady bench-lamp reflection. */
    gleam: 0,
    /** Subtle ambient shimmer depth during the loop (0 for calm). */
    shimmer: 1,
    /** Per-play constant hex rotation in turns. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 ru = rot2(p_phase * 6.2831853) * uv;
  vec2 hq = abs(ru);
  // Rounded regular hexagon for the clamp collar around the lead post.
  float hexRaw = max(hq.x * 0.8660254 + hq.y * 0.5, hq.y);
  float corner = 0.06 * p_radius;
  float clampD = hexRaw - (p_radius - corner) - corner * 0.35;
  float postD = r - p_cap;
  float boreD = r - p_cap * 0.32;
  float bevelD = abs(r - p_cap * 0.83) - p_bevel * 0.5;
  // Subtle terminal clamp split-slot notch across the cap centre.
  float slotD = max(abs(ru.y) - p_cap * 0.075, abs(ru.x) - p_cap * 0.55);

  // Directional lamp lighting across the post and a sweeping bright reveal when p_gleam > 0.
  float diag = uv.x * 0.7071 + uv.y * 0.7071;
  float idleShift = 0.1 * p_shimmer * cos(6.2831853 * U);
  float sweepPos = mix(0.2 + idleShift, -0.95 + 1.9 * p_gleam, step(0.01, p_gleam));
  float sheenW = mix(0.26, 0.22, step(0.01, p_gleam));
  float sheenBand = 1.0 - smoothstep(0.03, sheenW, abs(diag - sweepPos));
  float lamp = 0.78 + 0.28 * smoothstep(-p_radius, p_radius, uv.y * 0.85 - uv.x * 0.35);

  // Colour layers: c0 hex clamp collar, c1 post cap body, c2 bevel ring and specular gleam.
  vec3 clampCol = c0 * lamp;
  vec3 capCol = mix(c0, c1, 0.64) * (0.88 + 0.22 * smoothstep(-p_cap, p_cap, uv.y - uv.x * 0.4));
  float inBore = fillw(boreD, p_cap * 0.32);
  float inSlot = fillw(slotD, p_cap * 0.14);
  capCol = mix(capCol, c0 * 0.72, clamp(inBore * 0.55 + inSlot * 0.45, 0.0, 1.0));

  float inCap = fillw(postD, p_cap);
  float onBevel = fillw(bevelD, max(p_bevel, 0.04));
  float seam = stroke(postD, max(0.024, PIXEL * 0.9));

  vec3 col = mix(clampCol, capCol, inCap);
  col = mix(col, c0 * 0.52, seam * 0.58);
  col = mix(col, c2, onBevel * 0.88);
  float sheenStrength = mix(0.36 + 0.14 * p_shimmer, 0.94, step(0.01, p_gleam));
  col = mix(col, c2, sheenBand * inCap * sheenStrength);

  float bodyA = fill(clampD);
  float haloA = smoothstep(0.15, 0.3, EDGE) * 0.3 * halo(max(clampD, 0.0), 0.14);
  float a = max(bodyA, haloA);
  vec3 outCol = mix(c1, inked(col, clampD), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});

/** Frosted corrosive crust blooming organically around a terminal post with uneven creeping fingers and chalky nodules. */
export const crustBloom = defineShape({
  name: 'crust-bloom',
  about: 'An organic ring of chalky corrosive crust with irregular frosted fingers (c0), reactive mineral nodules (c1) and crystalline crests (c2).',
  params: {
    /** Inner edge hugging the terminal post, in uv units. */
    inner: 0.22,
    /** Mean outer reach of the crust bloom, in uv units. */
    outer: 0.72,
    /** Thickness and lumpiness of the crust fingers and nodules. */
    thick: 1,
    /** Number of creeping frosted fingers; rounded to a whole number. */
    fingers: 7,
    /** Bloom growth 0..1: 0 collapsed at post collar, 1 full bloom. */
    grow: 1,
    /** Strength of seamless periodic fizz throb along the crust rim (0 for calm). */
    fizz: 1,
    /** Per-play constant angle offset in turns. */
    phase: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_phase * 6.2831853;
  vec2 dir = vec2(cos(ang), sin(ang));
  float nf = max(3.0, floor(p_fingers + 0.5));
  float grow = clamp(p_grow, 0.0, 1.0);

  // Wrap PLAY before hashing so coordinates stay small and precise across GPUs, giving each seed its own crust mound.
  vec2 seedOff = vec2(fract(PLAY * 17.3) * 6.0, fract(PLAY * 9.7) * 6.0);
  // Broad asymmetric corrosion mound bias so one side creeps farther than the other.
  float nMacro = fbm(dir * 1.45 + seedOff);
  float nAng = fbm(dir * 2.85 - seedOff * 0.8);
  float nTex = vnoise(uv * (5.2 + 2.0 * p_thick) + seedOff * 1.1);
  float nFine = vnoise(uv * 11.5 - seedOff * 0.65);

  // Irregular frosted fingers: warped angular phase and per-finger uneven length modulation.
  float angWarp = nf * ang + 1.65 * (nMacro - 0.5) + 0.75 * (nAng - 0.5);
  float primaryFinger = pow(0.5 + 0.5 * cos(angWarp), 1.45);
  float subFinger = 0.5 + 0.5 * cos((nf * 2.0 + 1.0) * ang + 2.8 * nAng);
  float fingerMod = 0.45 + 0.9 * nAng;
  // Seamless two-cycle fizz throb per period.
  float throb = 0.5 + 0.5 * cos(6.2831853 * U * 2.0 - angWarp * 0.5);

  float baseReach = mix(p_inner + 0.03, p_outer, grow);
  float fingerAmp = (0.12 + 0.11 * p_thick) * grow;
  float edgeR = baseReach * (0.64 + 0.42 * nMacro) + fingerAmp * fingerMod * (0.68 * primaryFinger + 0.32 * subFinger) + 0.025 * p_fizz * throb * grow;
  // Secondary chalky blisters protruding unevenly near the outer rim.
  edgeR += (0.045 + 0.04 * p_thick) * grow * smoothstep(0.55, 0.85, nTex);
  edgeR = min(edgeR, 0.94);
  float innerR = p_inner * (0.84 + 0.24 * nMacro);

  float dOuter = r - edgeR;
  float dInner = innerR - r;
  float dCrust = max(dOuter, dInner);

  // Band position across the crust from collar (0) to finger tip (1).
  float band = clamp((r - innerR) / max(edgeR - innerR, 0.06), 0.0, 1.0);
  float lumpField = nTex * 0.62 + nFine * 0.38 + 0.2 * p_thick * primaryFinger * fingerMod;
  float flatStep = step(EDGE, 0.2);
  float nodules = mix(smoothstep(0.4, 0.7, lumpField), step(0.54, lumpField), flatStep);
  float rimVeins = mix(smoothstep(0.38, 0.8, band), step(0.55, band), flatStep);
  float frostMask = mix(
    smoothstep(0.6, 0.86, lumpField * 0.72 + band * 0.36 + 0.14 * p_fizz * throb),
    step(0.74, lumpField * 0.72 + band * 0.36 + 0.12 * p_fizz * throb),
    flatStep
  );
  // Subtle chalky pitting texture inside the crust body.
  float pit = 0.82 + 0.28 * smoothstep(0.25, 0.8, nTex * 0.7 + nFine * 0.3);

  // Colour painting: strong c0 chalk body, substantial c1 reactive mineral rim/nodules, bright c2 crystalline crests.
  vec3 col = mix(c0, c1, clamp(nodules * 0.62 + rimVeins * 0.54, 0.0, 1.0));
  col *= pit;
  col = mix(col, c2, clamp(frostMask * 0.88, 0.0, 1.0));

  float alive = smoothstep(0.02, 0.09, grow);
  float bodyA = fill(dCrust) * alive;
  float haloA = smoothstep(0.15, 0.3, EDGE) * 0.42 * halo(max(dOuter, 0.0), 0.15) * alive;
  float a = max(bodyA, haloA);
  vec3 outCol = mix(c1, inked(col, dCrust), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(outCol, a);
}`,
});
