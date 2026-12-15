// Shapes for ice.sled-hockey-blade-rush: a workshop tubing-bending jig with sled runner blades and a seat-rail join flash.
import { defineShape } from '../core/define.ts';

/**
 * A workshop bending jig die and twin sled runner blades: circular nose-forming die with clamping hub, two rear
 * alignment pins and parallel honed runner bars appearing underneath as the sled frame locks together.
 * c0 is the steel jig die and blade housings (secondary), c1 the active pressure collar and blade edge trim (accent),
 * c2 the machined centre hub glint (core).
 */
export const formingJig = defineShape({
  name: 'forming-jig',
  about: 'A circular metal-bending jig die, alignment pins and twin sled runner bars.',
  params: { open: 1, rad: 0.34, join: 0, sheen: 1 },
  thin: '',
  glsl: `float boxD(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv;
  float px = max(PIXEL, 0.004);
  float rDie = clamp(p_rad, 0.14, 0.44);

  // Circular nose-forming jig die centered on the right half (+x = 0.26).
  vec2 dieC = vec2(0.26, 0.0);
  float rDist = length(p - dieC);
  float dDie = rDist - rDie;
  float dCollar = abs(rDist - rDie * 0.84) - max(0.036, 1.2 * px);
  float dHub = rDist - max(rDie * 0.3, 0.06);

  // Rear seat-rail clamping bracket & twin alignment pins at x = -0.44.
  float pinY = max(rDie * 0.85, 0.22);
  vec2 pinP = vec2(p.x + 0.44, abs(p.y) - pinY);
  float dPins = length(pinP) - max(0.068, 1.4 * px);
  float dSeatBar = p_join > 0.05
    ? boxD(p - vec2(-0.44, 0.0), vec2(0.055 * p_join, pinY * p_join)) - 0.018
    : 10.0;

  // Twin parallel skate-blade runner streaks locking in beneath the frame once joined.
  float dBlades = p_join > 0.08
    ? boxD(vec2(p.x + 0.08, abs(p.y) - rDie * 0.48), vec2(0.52 * p_join, max(0.026, 1.0 * px))) - 0.01
    : 10.0;

  float dSteel = min(min(dDie, dPins), dSeatBar);
  float dAccent = min(dCollar, dBlades);
  float dAll = min(dSteel, dAccent);

  float edgeFade = 1.0 - smoothstep(0.8, 0.96, max(abs(uv.x), abs(uv.y)));
  float covSteel = fillw(dSteel, 0.12) * edgeFade;
  float covAccent = fillw(dAccent, 0.1) * edgeFade;
  float covHub = fillw(dHub, 0.1) * edgeFade;
  float solidCov = max(max(covSteel, covAccent), covHub);

  float sheenK = clamp(p_sheen, 0.3, 2.0);
  float bloom = EDGE * (0.45 + 0.25 * p_join) * sheenK * halo(max(dAll, 0.0), 0.14) * edgeFade;
  float alpha = max(solidCov, bloom);

  // Steel die in c0 (secondary), pressure collar & locked runner blades in c1 (accent), hub glint in c2 (core).
  float radialShine = 0.5 + 0.5 * cos(atan(p.y, p.x - dieC.x) * 2.0 - U * 6.2831853);
  vec3 steelRgb = mix(c0, c2, clamp(radialShine * 0.22 * sheenK, 0.0, 0.4));
  vec3 accentRgb = mix(c1, c2, clamp(0.18 * sheenK + 0.25 * p_join, 0.0, 0.55));
  vec3 rgb = mix(steelRgb, accentRgb, clamp(covAccent, 0.0, 1.0));
  rgb = mix(rgb, c2, clamp(covHub * 0.82, 0.0, 0.82));

  vec3 inkedRgb = inked(rgb, dAll * 1.2);
  vec3 outRgb = mix(mix(c0, c1, 0.5), inkedRgb, clamp(solidCov / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});

/**
 * Seat-rail join lock glint: a crisp four-point metallic gleam star and bolt-lock diamond flashing at the seat rail
 * when the two bent frame halves unite.
 * c0 is the bright lock star (accent), c1 the inner bar gleam (primary), c2 the hot join flash core (core).
 */
export const seatRailWeld = defineShape({
  name: 'seat-rail-weld',
  about: 'A four-point metallic join-lock star and diamond gleam flashing where the sled frame halves unite.',
  params: { open: 1, flash: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv / max(p_open, 0.02);
  float px = max(PIXEL / max(p_open, 0.25), 0.004);
  vec2 ap = abs(p);

  // Crisp four-point metallic star gleam.
  float armH = length(vec2(ap.x - clamp(ap.x, 0.0, 0.64), ap.y)) - max(0.055 * (1.0 - clamp(ap.x / 0.64, 0.0, 1.0)), 1.0 * px);
  float armV = length(vec2(ap.x, ap.y - clamp(ap.y, 0.0, 0.64))) - max(0.055 * (1.0 - clamp(ap.y / 0.64, 0.0, 1.0)), 1.0 * px);
  float dDia = (ap.x + ap.y) * 0.7071 - 0.24;
  float dStar = min(min(armH, armV), dDia);

  float edgeFade = 1.0 - smoothstep(0.76, 0.96, length(uv));
  float covStar = fillw(dStar, 0.12) * edgeFade;
  float covCore = fillw(dDia + 0.07, 0.1) * edgeFade;
  float bloom = EDGE * (0.65 + 0.35 * p_flash) * halo(max(dStar, 0.0), 0.22) * edgeFade;
  float alpha = max(covStar, bloom);

  vec3 rgb = mix(c0, c1, clamp(covCore * 0.55, 0.0, 0.55));
  rgb = mix(rgb, c2, clamp(covCore * (0.45 + 0.4 * p_flash), 0.0, 0.9));
  vec3 inkedRgb = inked(rgb, dStar * 1.25);
  vec3 outRgb = mix(c0, inkedRgb, clamp(covStar / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});
