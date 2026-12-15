// The pataka blade's shapes (holy.indian-classical-arts): an upright flat hand, and the clean edge of light it sends
// across the stage floor with the shadows of the pillars it passes. Both read U (layer time 0..1) for everything that
// moves and repeat a whole number of times per period, so a sustained effect shows no seam.
import { defineShape } from '../core/define.ts';

/**
 * The upright hand: a palm and four fingers standing on the wrist, which is the middle of the quad. `h` is its full
 * height in units; `spread` fans the fingers apart (radians between neighbours), 0 leaving one flat blade. Paint it
 * with color 'primary', color2 'core', color3 'accent': c0 is the palm and the body of the fingers, c1 the fingertips
 * and a clean light along the edge facing the way it points (+x), c2 a band at the wrist.
 */
export const patakaHand = defineShape({
  name: 'pataka-hand',
  about: 'A flat hand held upright, drawn as a palm and four fingers standing on the middle of the quad: c0 body, c1 light along the leading edge and at the fingertips, c2 a band at the wrist. spread fans the fingers; 0 is one flat blade.',
  params: { h: 1.4, spread: 0, shine: 1 },
  glsl: `// Distance from p to the capsule from a to b, of half-width r.
float handCap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * t) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = uv * SIZE;
  float H = p_h;
  float fw = 0.05 * H;
  float palmTop = 0.36 * H;
  // The palm.
  float d = max(abs(p.x) - 4.0 * fw, max(-p.y, p.y - palmTop - 0.001));
  float lit = 0.0;
  // Four fingers rooted along the top of the palm, the middle two longest; spread fans them about the root's centre.
  for (int k = 0; k < 4; k++) {
    float kk = float(k) - 1.5;
    float ang = kk * p_spread;
    float len = H * (0.64 - 0.05 * abs(kk));
    vec2 root = vec2(kk * 2.0 * fw * 0.98, palmTop * 0.92);
    vec2 tip = root + vec2(sin(ang), cos(ang)) * len;
    float dk = handCap(p, root, tip, fw);
    d = min(d, dk);
    lit = max(lit, step(dk, 0.0) * smoothstep(0.55, 1.0, (p.y - palmTop) / (0.64 * H)));
  }
  float body = fillw(d / SIZE.x, 0.12);
  // Light: the leading edge (the +x side of the outer finger and of the palm), and the tips.
  float lead = smoothstep(2.0 * fw, 4.5 * fw, p.x) * step(d, 0.0);
  vec3 col = mix(c0, c1, max(lit, lead) * p_shine);
  col = mix(col, c2, step(p.y, 0.07 * H) * step(d, 0.0));
  return vec4(col, body);
}`,
});

/**
 * The beam on the stage floor: a narrow wedge of light fanning out from the hand along +x, swinging to and fro with the
 * wrist, with a clean bright line down each edge, fading toward its far end. Pillars stand on the floor and each throws
 * a shadow straight out behind it, a notch cut from the beam, so as the beam swings the shadow slides from one pillar
 * to the next. Lay it flat (`space: 'ground'`) in a quad of half-size `reach` centred on the hand. Paint it with color
 * 'primary', color2 'core', color3 'secondary': c0 the light, c1 the edge lines, c2 the far end.
 *
 * `turns` swings (whole number) per period; `wrist` is the swing in radians each way; `fan` the wedge's half-angle;
 * `pillars` 2 to 5 stand on an arc at angles from -span to +span, at radii that alternate, and `shadow` is how much of the
 * light a pillar's shadow takes (0 none, 1 all). The effect lays the pillars' bases at the same places.
 */
export const patakaBeam = defineShape({
  name: 'pataka-beam',
  about: 'A wedge of light across the floor from the centre along +x, swinging with the wrist, with bright edge lines (c1), a far end of c2, and pillar shadows cut out behind pillars standing on an arc.',
  params: { fan: 0.22, wrist: 0.5, turns: 1, pillars: 3, span: 0.7, shadow: 0.85, line: 0.035, px: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE.x;
  float R = SIZE.x;
  float r = length(q);
  float ang = atan(q.y, q.x);
  float a0 = p_wrist * sin(6.2831853 * floor(p_turns + 0.5) * U);
  float da = ang - a0;
  // Lateral distance from the wedge's edge, in units (negative inside).
  float dlat = (abs(da) - p_fan) * r;
  float inside = fillw(dlat / R, 0.4);
  // Light grows out of the hand and fades toward the far end.
  float along = smoothstep(0.1, 0.5, r) * (1.0 - smoothstep(0.55 * R, 0.98 * R, r));
  // Flat themes have no see-through paint: the far end ends in a clean cut, not a dithered fade.
  float cel = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  along = mix(along, step(0.1, r) * (1.0 - step(0.85 * R, r)), cel);
  float n = floor(p_pillars + 0.5);
  float dark = 0.0;
  for (int k = 0; k < 5; k++) {
    float kf = float(k);
    if (kf < n) {
      float ak = p_span * (2.0 * kf / max(n - 1.0, 1.0) - 1.0);
      float rk = R * (0.5 + 0.12 * mod(kf * 2.0, 3.0));
      float sw = 0.26 / rk;
      float dsh = (abs(ang - ak) - sw) * r;
      dark = max(dark, fillw(dsh / R, 0.3) * smoothstep(rk - 0.05, rk + 0.12, r));
    }
  }
  float edge = stroke(abs(dlat) / R, p_line / R) * smoothstep(0.1, 0.5, r);
  float lineOn = max(step(0.5, p_px), 1.0 - smoothstep(0.1, 0.4, EDGE));
  float body = inside * along * mix(0.85, 1.0, cel);
  // Soft themes cut the shadow out of the light; flat ones have no see-through paint, so there it darkens toward the ink.
  body *= mix(1.0 - p_shadow * dark, 1.0, cel);
  float ln = edge * mix(1.0 - smoothstep(0.7 * R, R, r), 1.0 - step(0.85 * R, r), cel) * (1.0 - 0.75 * p_shadow * dark);
  vec3 col = mix(c0, c2, smoothstep(0.35 * R, 0.95 * R, r));
  col = mix(col, c1, ln);
  col = mix(col, INK, cel * 0.85 * p_shadow * dark * (1.0 - ln));
  return vec4(col, max(body, ln * 0.95));
}`,
});
