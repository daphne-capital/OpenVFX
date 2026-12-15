// Shapes for light.pwm-dimming-shimmer: a small glass display-cabinet bulb with a breathing coiled filament and
// hidden PWM base controller, plus a soft breathing light halo with calm rolling PWM shimmer bands.
import { defineShape } from '../core/define.ts';

/**
 * A small glass display-cabinet lamp whose coiled filament swells and eases smoothly under PWM control while keeping
 * a warm glow between swells. All geometry stays inside [-0.72, 0.72] uv so outer glow never clips the quad border.
 * c0 is primary (warm filament & glass tint), c1 secondary (controller base & resting shade), c2 accent (incandescent heart & PWM bar).
 */
export const pwmLamp = defineShape({
  name: 'light-pwm-dimming-shimmer-lamp',
  about: 'A small glass cabinet bulb with a glowing coiled filament, specular glass curve and PWM controller base.',
  thin: '',
  params: {
    /** Whole breathing swells per loop period (1..3); rounded to a whole number for seamless wrapping. */
    cycles: 1,
    /** How deeply the lamp dims between swells (0.2 subtle .. 0.88 deep ember floor). */
    depth: 0.62,
    /** Warmth balance shifting filament heart and glass sheen (0.25..2). */
    warm: 1,
    /** Per-play phase offset in turns (0..1, fixed for the whole play via PLAY). */
    phase: 0,
    /** Set to 1 in reduced motion to hold the filament at a calm steady glow. */
    steady: 0,
  },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec4 shape(vec2 uv) {
  // Smooth PWM breath envelope in [floorLevel, 1.0] — never drops to black so the cabinet stays warmly lit.
  float cyc = max(1.0, floor(p_cycles + 0.5));
  float wave = 0.5 - 0.5 * cos((U * cyc + p_phase) * 6.2831853);
  float breath = mix(1.0 - clamp(p_depth, 0.1, 0.9) * (1.0 - wave), 0.82, p_steady);

  // ---- 1. Glass bulb silhouette: rounded pear globe (y in -0.22..0.56) smoothly meeting the neck.
  vec2 gCenter = vec2(0.0, 0.16);
  float dGlobe = length(uv - gCenter) - 0.38;
  float dNeck = sdRoundBox(uv - vec2(0.0, -0.17), vec2(0.18, 0.14), 0.06);
  // Smooth union of globe and neck.
  float kU = 0.12;
  float hU = clamp(0.5 + 0.5 * (dNeck - dGlobe) / kU, 0.0, 1.0);
  float dGlass = mix(dNeck, dGlobe, hU) - kU * hU * (1.0 - hU);
  float dGlassRim = abs(dGlass) - 0.028;

  // ---- 2. Controller base housing beneath the neck (y in -0.29..-0.58).
  float dBase = sdRoundBox(uv - vec2(0.0, -0.43), vec2(0.21, 0.14), 0.045);

  // ---- 3. Coiled tungsten filament & two slender support leads inside the glass bulb.
  float dLeadL = segDist(uv, vec2(-0.075, -0.24), vec2(-0.11, 0.17)) - 0.014;
  float dLeadR = segDist(uv, vec2(0.075, -0.24), vec2(0.11, 0.17)) - 0.014;
  // Wavy arched tungsten filament coil spanning between the two leads, swelling visibly on each breath.
  float fx = clamp(uv.x, -0.125, 0.125);
  float archY = 0.24 + 0.08 * cos(fx * 13.0) + 0.032 * sin(fx * 54.0);
  float dCoil = length(uv - vec2(fx, archY)) - (0.022 + 0.024 * breath);
  float dFil = min(dCoil, min(dLeadL, dLeadR));

  // Crisp inner breathing core disc inside the bulb on flat themes so the swell reads vividly in toon & pixel.
  float dInnerCore = length(uv - vec2(0.0, 0.20)) - (0.09 + 0.16 * breath);

  // ---- 4. Tiny horizontal PWM duty-cycle indicator bar on the controller base.
  float barHalfW = 0.032 + 0.125 * breath;
  float dPwmBar = sdRoundBox(uv - vec2(0.0, -0.44), vec2(barHalfW, 0.024), 0.012);

  // ---- 5. Curved specular glass reflection highlight on upper-left of the globe.
  float rSpec = length(uv - gCenter);
  float angSpec = atan(uv.y - gCenter.y, uv.x - gCenter.x);
  float inSpecArc = smoothstep(1.55, 1.85, angSpec) * (1.0 - smoothstep(2.45, 2.75, angSpec));
  float dSpec = abs(rSpec - 0.28) - 0.02;

  // Coverage calculations with generous margin inside quad.
  float glassFillA = fill(dGlass) * mix(0.92, 0.22 + 0.24 * breath, smoothstep(0.1, 0.4, EDGE));
  float glassRimA = fillw(dGlassRim, 0.12);
  float baseA = fill(dBase);
  float filA = fillw(dFil, 0.10);
  float pwmBarA = fillw(dPwmBar, 0.09);
  float specA = fillw(dSpec, 0.09) * inSpecArc * (0.45 + 0.45 * breath);

  // Warm inner filament halo inside & just around the glass on soft themes, fading before quad border.
  float edgeFade = 1.0 - smoothstep(0.76, 0.95, length(uv));
  float warmK = clamp(0.45 + 0.45 * p_warm, 0.35, 1.35);
  float filHalo = EDGE * (0.28 + 0.62 * breath) * halo(max(dCoil, 0.0), 0.18 + 0.12 * breath) * edgeFade;
  float bulbHalo = EDGE * (0.14 + 0.26 * breath) * halo(max(dGlass, 0.0), 0.14) * edgeFade;

  float solidParts = max(max(glassRimA, baseA), max(filA, pwmBarA));
  float a = max(max(solidParts, max(glassFillA, specA)), max(filHalo, bulbHalo));
  if (a <= 0.001) return vec4(0.0);

  // Colouring strictly from c0 (primary), c1 (secondary), c2 (accent).
  // Glass interior: warm glowing c0 tinted toward deeper c1 near the glass edge and warmer c2 near the coil.
  float bulbR = clamp(length(uv - gCenter) / 0.38, 0.0, 1.0);
  vec3 glassCol = mix(mix(c0, c2, 0.38 * breath * clamp(p_warm * 0.7, 0.2, 1.0)), c1, smoothstep(0.48, 1.0, bulbR) * 0.72);
  // Metallic controller base with subtle horizontal screw ribs in c1 (secondary) and c0 bevel.
  float ribs = 0.5 + 0.5 * sin(uv.y * 92.0);
  vec3 baseCol = mix(c1, c0, 0.22 + 0.18 * ribs * (1.0 - abs(uv.x) * 2.5));
  // Filament shifts from rich warm c0/c1 at low duty up to blazing c2 (accent) at peak breath.
  vec3 filCol = mix(mix(c1, c0, 0.65), c2, clamp(0.32 + 0.68 * breath * warmK, 0.0, 1.0));
  vec3 rimCol = mix(c1, c0, 0.45 + 0.35 * breath);

  // Composite from back to front cleanly.
  float flatCoreA = (1.0 - smoothstep(0.05, 0.3, EDGE)) * fillw(dInnerCore, 0.16) * fill(dGlass);
  vec3 col = mix(c0, glassCol, clamp(glassFillA / max(a, 0.0001), 0.0, 1.0));
  col = mix(col, mix(c0, c2, 0.65 * breath), flatCoreA * 0.72);
  col = mix(col, rimCol, glassRimA);
  col = mix(col, filCol, clamp(filA + filHalo * 0.75, 0.0, 1.0));
  col = mix(col, c2, clamp(specA * 0.85, 0.0, 1.0));
  col = mix(col, baseCol, baseA);
  col = mix(col, c2, pwmBarA);

  // Crisp toon outline around the bulb and base silhouettes (not over the tiny internal filament).
  float dOuter = min(dGlass, dBase);
  float inkCover = max(max(glassRimA, baseA), mix(glassFillA, 0.0, smoothstep(0.1, 0.35, EDGE)));
  vec3 inkedCol = mix(col, inked(col, dOuter), clamp(inkCover, 0.0, 1.0));
  return vec4(inkedCol, a);
}`,
});

/**
 * Calm breathing cabinet aura & gentle rolling PWM luminance bands radiating around the glass lamp.
 * c0 is primary (warm wash), c1 core (hot filament bloom), c2 secondary (outer cabinet tint & shimmer bands).
 */
export const pwmHalo = defineShape({
  name: 'light-pwm-dimming-shimmer-halo',
  about: 'A soft breathing cabinet light halo with gentle rolling PWM shimmer bands.',
  thin: '',
  params: {
    /** Whole breathing swells per loop period (1..3). */
    cycles: 1,
    /** How deeply the halo dims between swells (0.2..0.88). */
    depth: 0.62,
    /** Number of calm rolling PWM bands across the halo (1..6). */
    bands: 3,
    /** Warmth and glow bloom factor (0.25..2). */
    warm: 1,
    /** Per-play phase offset in turns (0..1). */
    phase: 0,
    /** Set to 1 in reduced motion to hold bands steady. */
    steady: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  if (r >= 0.96) return vec4(0.0);

  float cyc = max(1.0, floor(p_cycles + 0.5));
  float wave = 0.5 - 0.5 * cos((U * cyc + p_phase) * 6.2831853);
  float breath = mix(1.0 - clamp(p_depth, 0.1, 0.9) * (1.0 - wave), 0.82, p_steady);

  float bandCount = max(1.0, floor(p_bands + 0.5));
  // Calm rolling PWM horizontal bands rising gently across the glow (wraps cleanly every loop).
  float bandRoll = mix(U * 6.2831853, 0.0, p_steady);
  float bandWave = 0.5 + 0.5 * sin(uv.y * bandCount * 4.2 - bandRoll + p_phase * 6.2831853);

  // Soft-theme warm luminous cabinet pool with calm rolling PWM shimmer bands, fading cleanly before quad edge.
  float reach = 0.54 + 0.28 * breath;
  float falloff = pow(clamp(1.0 - r / max(reach, 0.2), 0.0, 1.0), 1.65);
  float edgeFade = 1.0 - smoothstep(0.75, 0.94, r);
  float softA = EDGE * falloff * edgeFade * (0.34 + 0.48 * breath) * (0.58 + 0.42 * bandWave) * clamp(0.65 + 0.35 * p_warm, 0.5, 1.25);

  // Flat-theme crisp stylized light-shimmer arcs breathing strongly in radius and width (zero smudge).
  float rRing1 = 0.39 + 0.18 * breath;
  float rRing2 = 0.52 + 0.20 * breath;
  float dRing1 = abs(r - rRing1) - (0.022 + 0.028 * breath);
  float dRing2 = abs(r - rRing2) - (0.016 + 0.022 * breath);
  // Segmented shimmer dashes modulated by bandCount so shimmerBands visibly reads in flat themes too.
  float ang = atan(uv.y, uv.x);
  float dash = step(-0.1, sin(ang * (bandCount + 2.0) + bandRoll));
  float flatA = (1.0 - smoothstep(0.05, 0.3, EDGE)) * max(fillw(dRing1, 0.12), fillw(dRing2, 0.10) * dash);

  float a = max(softA, flatA);
  if (a <= 0.001) return vec4(0.0);

  // Rich 3-role gradient: hot c1 (core) at heart, warm c0 (primary) mid wash, deep c2 (secondary) outer shimmer bands.
  vec3 softCol = mix(c2, c0, smoothstep(0.08, 0.65, falloff));
  softCol = mix(softCol, c1, smoothstep(0.48, 0.96, falloff) * (0.45 + 0.45 * breath));
  softCol = mix(softCol, c2, (1.0 - bandWave) * 0.42);

  vec3 flatCol = mix(c2, c0, smoothstep(0.0, 0.02, dRing2 - dRing1));
  flatCol = mix(flatCol, c1, 0.35 * breath);

  vec3 col = mix(flatCol, softCol, smoothstep(0.05, 0.3, EDGE));
  return vec4(col, a);
}`,
});
