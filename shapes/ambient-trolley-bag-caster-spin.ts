// Shape for ambient.trolley-bag-caster-spin: a chunky swivel trolley-bag caster seen in crisp graphic profile,
// with a pivoting kingpin fork, spoked rubber wheel rim spinning up, and ratchet tick hub flash.
import { defineShape } from '../core/define.ts';

export const casterWheel = defineShape({
  name: 'caster-wheel',
  about:
    'A bold swivel trolley caster wheel: kingpin pivot housing, angled fork bracket that swivels into +x travel, ' +
    'spoked rubber tire rotating by spin, and c2 bearing hub flash on ratchet tick.',
  params: {
    /** Swivel fork angle in radians (0 faces forward along +x, wheel trailing to -x). */
    swivel: 0,
    /** Wheel spoke rotation phase in radians as the wheel spins up. */
    spin: 0,
    /** Brief ratchet tick hub flash intensity (0..1.5) when the caster snaps into line. */
    tickFlash: 0,
  },
  thin: '',
  glsl: `float casterSeg(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec4 shape(vec2 uv) {
  // Rotate the entire caster assembly around its pivot by p_swivel, strictly inside [-0.74, 0.74].
  vec2 p = rot2(-p_swivel) * uv;

  // Offset trailing wheel centre behind the kingpin pivot (authentic caster trail geometry).
  vec2 wheelC = vec2(-0.2, 0.0);
  float tireR = 0.42;
  float hubR = 0.17;

  // Wheel tire & inner hub SDFs.
  vec2 wp = p - wheelC;
  float rW = length(wp);
  float dTire = rW - tireR;

  // Swivel fork bracket linking the kingpin pivot at (+0.3, 0) cleanly around the wheel axle.
  vec2 pinC = vec2(0.32, 0.0);
  float dPin = length(p - pinC) - 0.19;
  float dForkTop = casterSeg(p, pinC + vec2(-0.02, 0.11), wheelC + vec2(0.02, 0.1), 0.07);
  float dForkBot = casterSeg(p, pinC + vec2(-0.02, -0.11), wheelC + vec2(0.02, -0.1), 0.07);
  float dFork = min(dPin, min(dForkTop, dForkBot));

  float d = min(dTire, dFork);

  // Rotating 5-spoke pattern inside the rubber caster wheel driven by p_spin.
  float wAng = atan(wp.y, wp.x) + p_spin;
  float spokeWave = 0.5 + 0.5 * cos(wAng * 5.0);
  float inTread = smoothstep(tireR * 0.65, tireR * 0.76, rW);
  float inHub = 1.0 - smoothstep(hubR * 0.85, hubR * 1.08, rW);
  float isSpoke = smoothstep(0.42, 0.76, spokeWave) * (1.0 - inTread) * (1.0 - inHub);

  // Bold tread rib notches around the outer tire edge so fast spin-up reads vividly.
  float treadNotch = 0.5 + 0.5 * cos(wAng * 10.0);
  vec3 tireCol = mix(c1, c0, 0.42 + 0.38 * treadNotch);
  vec3 wheelInterior = mix(c1 * 0.62, c0, isSpoke * 0.94);
  vec3 wheelCol = mix(wheelInterior, tireCol, inTread);

  // Bright steel bearing hub & ratchet tick flash in c2.
  float flash = clamp(p_tickFlash, 0.0, 1.5);
  float bearingRing = fillw(abs(rW - hubR) - max(0.038, PIXEL * 1.0), 0.14);
  wheelCol = mix(wheelCol, c2, clamp(inHub * (0.76 + 0.24 * flash) + bearingRing * 0.88, 0.0, 1.0));

  // Fork bracket colour (c0 metallic casing with c2 kingpin rivet).
  float onFork = fillw(dFork, 0.14) * (1.0 - fillw(dTire + 0.03, 0.14));
  float onPin = fillw(length(p - pinC) - max(0.095, PIXEL * 1.05), 0.14);
  vec3 forkCol = mix(c0, c2, clamp(onPin * 0.92 + flash * 0.45, 0.0, 1.0));

  vec3 col = mix(wheelCol, forkCol, onFork);
  col = mix(col, c2, clamp(onPin * 0.96, 0.0, 1.0));

  float softGlow = smoothstep(0.18, 0.5, EDGE);
  float a = max(fill(d), softGlow * (0.34 + 0.3 * flash) * halo(max(d, 0.0), 0.1));

  float inkD = d * 1.35;
  return vec4(inked(col, inkD), a);
}
`,
});
