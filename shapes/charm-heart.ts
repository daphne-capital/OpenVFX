// Charmed status shapes: a plump glossy heart that can swell and burst into a crisp thinning heart outline,
// plus a rhythmic heartbeat glow around the character's head (warm radiant beat in glowing themes, crisp bold
// rhythmic heartbeat ring with pulse ticks in flat/pixel themes).
import { defineShape } from '../core/define.ts';

const HEART_SDF = `
// Smooth exact heart signed distance in uv units, centred on the origin.
// scale = 1.15 puts the heart edge near 0.70 inside [-1, 1], leaving room for ink outlines and soft bloom.
float charmHeartSdf(vec2 uv, float sc) {
  float s = max(sc, 0.05);
  vec2 p = uv / s;
  p.x = abs(p.x);
  p.y += 0.54;
  float d = 0.0;
  if (p.y + p.x > 1.0) {
    d = length(p - vec2(0.25, 0.75)) - 0.35355339;
  } else {
    vec2 a = p - vec2(0.0, 1.0);
    vec2 b = p - 0.5 * max(p.x + p.y, 0.0);
    d = sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
  }
  return d * s;
}`;

export const charmHeart = defineShape({
  name: 'charm-heart',
  about:
    'A plump sculpted heart with c0 body, c1 glossy upper-left highlight and c2 lower bevel shading. Raising pop ' +
    'from 0 to 1 opens it into an expanding heart-shaped pop ring that thins cleanly to zero.',
  params: {
    /** Heart scale inside the quad (-1..1). */
    scale: 1.16,
    /** Pop progress: 0 is a solid plump heart; 0..1 bursts it open into a thinning heart outline. */
    pop: 0,
    /** Extra inner highlight pulse boost (0..1) for the little throb before each heart fades. */
    throb: 0,
  },
  glsl: `${HEART_SDF}
vec4 shape(vec2 uv) {
  float len = length(uv);
  float sc = p_scale * (1.0 + 0.14 * p_pop);
  float d = charmHeartSdf(uv, sc);

  // Solid heart mode (p_pop <= 0.02) vs popping outline ring mode (p_pop > 0.02).
  float popMode = smoothstep(0.01, 0.06, p_pop);
  float solidA = fill(d) * (1.0 - popMode);

  // Plump glossy heart shading: vibrant c0 body, crisp c2 lower-right bevel, glossy c1 crescent on upper-left lobe.
  float rimCool = smoothstep(-sc * 0.24, -0.01, d) * smoothstep(-0.25, 0.55, uv.x - uv.y * 0.65);
  float hiLobe = 1.0 - smoothstep(0.0, sc * 0.30, length(uv - vec2(-0.22, 0.17) * sc));
  float innerGlow = 1.0 - smoothstep(-sc * 0.42, -0.02, d);
  vec3 body = mix(c0, c2, clamp(0.10 + 0.52 * rimCool, 0.0, 1.0));
  body = mix(body, c1, clamp(hiLobe * 0.88 + innerGlow * (0.18 + 0.36 * p_throb), 0.0, 1.0));
  body = inked(body, d);

  // Soft outer glow around the solid heart on glowing themes (tapers strictly to 0 before quad border).
  float rimFade = 1.0 - smoothstep(0.82, 0.98, len);
  float bodyGlow = EDGE * (0.56 + 0.26 * p_throb) * halo(max(d, 0.0), 0.22) * rimFade * (1.0 - popMode);

  // Popping outline mode: expands and thins cleanly to 0 so flat/pixel themes never ghost or dither.
  float ringW = mix(0.18, 0.0, p_pop);
  float pxMin = max(PIXEL * 0.8, 0.014);
  float dRing = abs(d) - ringW * 0.5;
  float ringSolid = stroke(d, max(ringW * 0.5, PIXEL * 0.65)) * step(pxMin, ringW) * popMode;
  float ringGlow = EDGE * 0.62 * (1.0 - p_pop) * halo(max(dRing, 0.0), 0.16) * rimFade * popMode;
  vec3 ringCol = mix(c0, c1, (1.0 - p_pop) * 0.65);
  ringCol = mix(ringCol, c2, smoothstep(0.0, ringW + 0.03, d) * 0.35);

  float solidOut = max(solidA, ringSolid);
  float a = clamp(max(solidOut, max(bodyGlow, ringGlow)), 0.0, 1.0);
  vec3 glowRgb = mix(c0, c1, 0.35 + 0.3 * p_throb);
  vec3 mainRgb = mix(body, ringCol, popMode);
  vec3 rgb = mix(glowRgb, mainRgb, clamp(solidOut / max(a, 0.001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

export const charmPulse = defineShape({
  name: 'charm-pulse',
  about:
    'A rhythmic heartbeat glow pulsing twice a second around a charmed character head: a warm soft aura on glowing ' +
    'themes and a crisp bold pulsing heartbeat halo ring with radiating beat ticks on flat and pixel themes.',
  params: {
    /** Base halo radius in quad half-size units. */
    radius: 0.62,
    /** Whole heartbeat cycles per loop period (4 = twice per second in a 2 s loop; 0 holds steady). */
    beats: 4,
    /** Pulse amplitude (0 holds calm for reduced motion; 1 pulses strongly). */
    amp: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float len = length(uv);
  float ang = atan(uv.y, uv.x);
  float beats = floor(p_beats + 0.5);
  // Smooth organic heartbeat wave (0..1): brisk systole rise, gentle diastole relax, strictly periodic in U.
  float phase = fract(U * beats);
  float beatWave = pow(sin(phase * 3.14159265), 1.5) * step(0.5, beats) * p_amp;

  float rNow = p_radius * (0.86 + 0.22 * beatWave);
  float rimFade = 1.0 - smoothstep(0.84, 0.99, len);

  // Soft themes (neon): warm dreamy glowing radial heartbeat halo + gentle outward pulse crest.
  float softCore = halo(len, rNow * 1.48) * (0.52 + 0.34 * beatWave) * rimFade;
  float waveR = rNow * (0.55 + 0.52 * phase);
  float softWave = halo(abs(len - waveR), 0.22) * (0.20 + 0.44 * beatWave) * (1.0 - 0.55 * phase) * rimFade;
  float softA = clamp(max(softCore, softWave), 0.0, 1.0);
  vec3 softRgb = mix(c1, c0, clamp(1.0 - len / max(rNow * 1.25, 0.1), 0.0, 1.0));
  softRgb = mix(softRgb, c2, clamp(softWave * 0.72 + 0.22 * beatWave * (1.0 - len), 0.0, 1.0));

  // Flat/pixel themes (EDGE < 0.2): crisp bold colourful heartbeat ring (wide enough to stay vibrant inside toon ink
  // and always at least 1.2 art pixels wide in pixel art) plus 4 short rhythmic pulse ticks that puff out on each beat.
  float ringW = max(0.11 + 0.055 * beatWave, PIXEL * 1.25);
  float dRing = abs(len - rNow) - ringW * 0.5;
  float flatRing = stroke(len - rNow, ringW * 0.5);

  // Four diagonal heartbeat beat-ticks that puff outward from the ring on the systole peak.
  float sector = abs(fract(ang / 1.5707963 + 0.125) - 0.5) * 1.5707963;
  float tickSpan = 0.06 + 0.13 * beatWave;
  float tickR0 = rNow + ringW * 0.48;
  float tickR1 = tickR0 + tickSpan;
  float tickD = max(max(tickR0 - len, len - tickR1), sector * max(len, 0.2) - 0.042);
  float flatTicks = fillw(tickD, 0.25) * step(0.16, beatWave);

  float flatA = max(flatRing, flatTicks);
  // Keep the ring vibrant c0/c1 (no complementary c0/c2 mud) and paint the 4 crisp beat ticks purely in accent (c2).
  float inkD = dRing * max(1.0, 0.14 / max(ringW * 0.5, 0.001));
  vec3 ringCol = mix(c0, c1, smoothstep(rNow - ringW * 0.35, rNow + ringW * 0.45, len) * (0.65 - 0.35 * beatWave));
  vec3 flatRgb = mix(inked(ringCol, inkD), c2, step(flatRing, flatTicks) * flatTicks);

  float isSoft = smoothstep(0.15, 0.35, EDGE);
  float a = mix(flatA, softA, isSoft);
  vec3 rgb = mix(flatRgb, softRgb, isSoft);
  return vec4(rgb, a);
}`,
});
