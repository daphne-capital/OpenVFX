// A celestial star-map halo for constellations: an outer astrolabe ring, subtle outer degree ticks and four cardinal
// compass diamonds framing the constellation without cluttering its interior. In soft themes it carries a gentle
// nebula bloom that tapers cleanly to zero before the quad border; in flat themes every piece stays solid and snaps
// cleanly off before thinning to hairlines or dither.
import { defineShape } from '../core/define.ts';

export const constellationSeal = defineShape({
  name: 'constellation-seal',
  about: 'A celestial astrolabe ring with outer degree ticks, four cardinal diamond markers and a soft completion bloom.',
  params: {
    radius: 0.66,
    width: 0.044,
    tick: 0.088,
    pulse: 0,
    rot: 0,
    soft: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_rot) * uv;
  float r = length(q);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float hw = p_width * 0.5;
  float isSoft = clamp(p_soft, 0.0, 1.0);
  // Guarantee zero brightness on the quad border so the soft halo never clips into flat edges.
  float borderFade = 1.0 - smoothstep(0.84, 0.96, r);

  // Outer celestial ring: c0 (secondary) framing the constellation cleanly from outside.
  float rDiff = r - p_radius;
  float dRing = abs(rDiff) - hw;
  float crispRing = stroke(rDiff, max(hw, 0.8 * PIXEL)) * step(0.65 * px, hw);
  float softRing = max(
    fill(dRing),
    EDGE * (0.42 + 0.4 * p_pulse) * halo(max(dRing, 0.0), p_width * 2.1 + 0.036)
  ) * borderFade;
  float ringA = mix(crispRing, softRing, isSoft);

  // Subtle radial astrolabe degree notches along the outer ring (12 divisions), in c2 (primary).
  float ang = atan(q.y, q.x);
  float seg = 6.2831853 / 12.0;
  float aCell = abs(fract(ang / seg + 0.5) - 0.5) * seg;
  float notchW = hw * 0.65;
  float notchL = p_tick * 0.55;
  float dNotch = max(abs(r - (p_radius + notchL * 0.55)) - notchL * 0.55, aCell * p_radius - notchW);
  float crispNotch = fillw(dNotch, max(notchW * 2.0, PIXEL * 2.0)) * step(0.75 * px, notchW);
  float softNotch = fillw(dNotch, max(notchW * 2.0, 0.02)) * (0.7 + 0.3 * p_pulse) * borderFade;
  float notchA = mix(crispNotch, softNotch, isSoft);

  // Four cardinal diamond compass markers sitting on the outer ring, in c1 (accent).
  vec2 qAbs = abs(q);
  vec2 pAxis = qAbs.x > qAbs.y ? qAbs : qAbs.yx;
  vec2 tc = pAxis - vec2(p_radius, 0.0);
  float ts = p_tick;
  float dTick = (abs(tc.x) / max(ts * 1.05, 1e-4) + abs(tc.y) / max(ts * 0.52, 1e-4) - 1.0) * ts * 0.52;
  float crispTick = fillw(dTick, max(ts, PIXEL * 2.0)) * step(0.95 * px, ts);
  float softTick = max(
    fillw(dTick, max(ts, 0.03)),
    EDGE * (0.52 + 0.35 * p_pulse) * halo(max(dTick, 0.0), ts * 1.1 + 0.025)
  ) * borderFade;
  float tickA = mix(crispTick, softTick, isSoft);

  // Soft cosmic glow inside the constellation: soft themes only so flat themes stay crisp.
  float nebR = clamp(1.0 - r / max(p_radius * 1.25, 0.01), 0.0, 1.0);
  float nebA = isSoft * (0.15 + 0.36 * p_pulse) * pow(nebR, 1.9) * borderFade;
  vec3 nebRgb = mix(c0, mix(c2, c1, 0.4 * p_pulse), nebR * 0.72);

  // Keep toon ink thin on slender rings and notches.
  float inkD = dRing * max(1.0, 0.13 / max(hw, 1e-4));
  vec3 ringRgb = inked(mix(c0, c2, 0.35 + 0.3 * p_pulse), inkD);
  vec3 notchRgb = inked(c2, dNotch * max(1.0, 0.15 / max(notchW, 1e-4)));
  vec3 tickRgb = inked(c1, dTick);

  // Composite nebula -> notches -> outer ring -> cardinal diamonds.
  vec4 col = vec4(nebRgb, nebA);
  float a1 = notchA + col.a * (1.0 - notchA);
  col = vec4((notchRgb * notchA + col.rgb * col.a * (1.0 - notchA)) / max(a1, 1e-4), a1);
  float a2 = ringA + col.a * (1.0 - ringA);
  col = vec4((ringRgb * ringA + col.rgb * col.a * (1.0 - ringA)) / max(a2, 1e-4), a2);
  float a3 = tickA + col.a * (1.0 - tickA);
  col = vec4((tickRgb * tickA + col.rgb * col.a * (1.0 - tickA)) / max(a3, 1e-4), a3);

  return col;
}`,
});
