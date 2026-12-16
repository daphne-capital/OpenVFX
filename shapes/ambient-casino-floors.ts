// Casino shapes: a spinning wheel seen from above, drawn in two layers so a game can treat the wheel and the light
// that runs round its brass rim as separate parts. The wheel is turned by `angle` (radians) and smeared by `smear`
// (the angle it turns through while one picture is exposed): the faster it turns, the more its pockets, spokes and
// rim studs blur into one another, and the slower, the more each stud is a flash of its own.
import { defineShape } from '../core/define.ts';

/** How lit a rim stud is at wheel angle `psi`: its coverage over an exposure that sweeps `len` radians. */
const STUD = `
float studI(float psi, float sp, float w, float len) {
  float x = mod(psi, sp);
  float ws = w * sp;
  float lm = max(len, 0.01 * sp);
  float o0 = max(0.0, min(x + lm, ws) - x);
  float o1 = max(0.0, min(x + lm, sp + ws) - max(x, sp));
  float o2 = max(0.0, min(x + lm, 2.0 * sp + ws) - max(x, 2.0 * sp));
  float ie = (o0 + o1 + o2) / lm;
  return mix(ie, ws / sp, smoothstep(0.7 * sp, 1.3 * sp, len));
}
`;

export const rouletteWheel = defineShape({
  name: 'roulette-wheel',
  about: 'A wheel seen from above with a brass rim, pockets and a spindle (mode 0), or just the light on its rim studs (mode 1); angle turns it and smear blurs it.',
  params: { mode: 0, angle: 0, smear: 0, r: 0.78, rim: 0.16, segs: 24, studs: 24, hub: 0.14, light: 2.2, gl: 1, tight: 5, stud: 0.34 },
  glsl: `${STUD}
vec4 over(vec4 base, vec3 rgb, float cov) {
  float a = cov + base.a * (1.0 - cov);
  vec3 c = (rgb * cov + base.rgb * base.a * (1.0 - cov)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float phi = atan(uv.y, uv.x);
  float psi = phi - p_angle;
  float R = p_r;
  float rimW = p_rim * R;
  float studs = max(6.0, floor(p_studs + 0.5));
  if (p_mode > 0.5) {
    // The light on the rim: each stud flashes as it crosses the lamp, and at speed the flashes run into one bright arc.
    float sp = 6.2831853 / studs;
    float i = studI(psi, sp, p_stud, p_smear);
    float lampA = pow(max(0.0, 0.5 + 0.5 * cos(phi - p_light)), p_tight);
    float lampB = pow(max(0.0, 0.5 + 0.5 * cos(phi - p_light - 3.1415927)), p_tight);
    float sheen = 0.30 * lampA * (0.5 + 0.5 * p_gl);
    float g = (i * 1.35 * max(lampA, 0.34 * lampB) * (0.45 + 0.75 * p_gl)) + sheen;
    float dRad = abs(r - (R - 0.5 * rimW)) - rimW * 0.38;
    float lit = clamp(g, 0.0, 1.0);
    float band = fillw(dRad, 0.14);
    float bloom = EDGE * 0.5 * halo(max(dRad, 0.0), 0.07) * lit * max(lampA, 0.3 * lampB);
    float a = EDGE > 0.2 ? max(band * lit, bloom) : band * step(0.22, g);
    return vec4(mix(c1, c0, smoothstep(0.2, 0.9, lit)), a);
  }
  vec4 o = vec4(0.0);
  // The brass rim, the whole disc under everything else.
  float dOuter = r - R;
  o = over(o, inked(c2, dOuter), fillw(dOuter, 0.24));
  // Subtle dark groove separating the brass rim from the pockets.
  float rPockOut = R - rimW;
  float rPockIn = 0.5 * R;
  float dGroove = abs(r - rPockOut) - 0.012;
  o = over(o, c1 * 0.45, fillw(dGroove, 0.06) * fillw(dOuter, 0.2));
  // The ring of pockets, alternating colours, partially streaking when the wheel spins fast.
  float segs = max(6.0, floor(p_segs + 0.5));
  float segw = 6.2831853 / segs;
  float run = smoothstep(0.55 * segw, 1.5 * segw, p_smear) * 0.72;
  float k = floor(psi / segw);
  vec3 pocket = mod(k, 2.0) < 1.0 ? c0 : c1;
  float streak = 0.5 + 0.5 * cos(psi * 4.0);
  vec3 blurred = mix(c0, c1, 0.35 + 0.3 * streak);
  pocket = mix(pocket, blurred, run);
  float dPock = max(r - rPockOut, rPockIn - r);
  float mPock = fillw(dPock, 0.12);
  o = over(o, pocket, mPock);
  float fret = (0.5 - abs(fract(psi / segw) - 0.5)) * segw * r;
  o = over(o, c2, fillw(fret - 0.012, 0.04) * mPock * (1.0 - run));
  // The bowl inside the pockets, darker, with four spokes to the spindle.
  float dBowl = r - rPockIn;
  o = over(o, mix(c2, c1, 0.55) * 0.52, fillw(dBowl, 0.12));
  float dInnerRing = abs(r - rPockIn) - 0.014;
  o = over(o, c2, fillw(dInnerRing, 0.06));
  float ar = mod(psi + 0.7853982, 1.5707963) - 0.7853982;
  float spokeBlur = smoothstep(0.35, 1.2, p_smear);
  float spokeW = mix(0.032, 0.075, spokeBlur);
  float dSpoke = max(r * abs(sin(ar)) - spokeW, max(p_hub - r, r - rPockIn));
  o = over(o, inked(c2, dSpoke), fillw(dSpoke, 0.07) * (1.0 - 0.55 * spokeBlur));
  float dHub = r - p_hub;
  o = over(o, inked(c2, dHub), fillw(dHub, 0.1));
  float dKnob = r - 0.42 * p_hub;
  o = over(o, c1, fillw(dKnob, 0.06));
  return o;
}`,
});
