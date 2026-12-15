// A chain of knit stitches hanging from the top: each stitch is a V of yarn. It is born as a loose loop at the top, tightens
// into a V as it slides down, and the oldest unravels away at the bottom. The whole column is one shape: its pattern repeats
// every pitch, so a layer that scrolls by whole pitches a period loops with no join.
import { defineShape } from '../core/define.ts';

/**
 * A chain of V stitches. `top` is the y (in units, from the quad's middle) where the chain starts and `pitch` the height
 * of one stitch; `scroll` moves the chain down in stitches (a whole number per period to loop); `rows` stitches are drawn; `fade` 1 to 0 shrinks every stitch away (the quad itself must not shrink: its units are fixed).
 * `tension` is how fast a loose new loop tightens, `wid` the half-width of a stitch and `yarn` the half-thickness of the yarn,
 * both in units. c0 is the left leg, c1 the right leg and c2 the loose loop and the twist of the yarn.
 */
export const stitchChain = defineShape({
  name: 'stitch-chain',
  about: 'A hanging chain of knit V stitches scrolling down; new ones start as loose loops. c0 left leg, c1 right leg, c2 loose loop.',
  params: { top: 1.5, pitch: 0.68, rows: 6, scroll: 0, tension: 1, wid: 0.52, yarn: 0.1, twist: 1, fade: 1 },
  glsl: `float st_seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * SIZE;
  float pitch = max(p_pitch, 0.05);
  float sp = (p_top - q.y) / pitch - p_scroll;
  float r = floor(sp);
  float fy = sp - r;
  float age = r + 0.5 + p_scroll;
  vec2 l = vec2(q.x, (0.5 - fy) * pitch);
  float n = max(p_rows, 1.0);
  float s = smoothstep(0.0, 0.3, age) * (1.0 - smoothstep(n - 1.0, n - 0.1, age)) * clamp(p_fade, 0.0, 1.0);
  float tt = smoothstep(0.25, 1.3 - 0.4 * clamp(p_tension, 0.2, 2.0), age);
  float w = p_wid * s * mix(1.2, 0.85, tt);
  float h = pitch * 0.42 * s;
  float th = max(p_yarn * s, 0.75 * PIXEL * SIZE.y * step(0.01, s));
  float dL = st_seg(l, vec2(-w, h), vec2(0.0, -h));
  float dR = st_seg(l, vec2(w, h), vec2(0.0, -h));
  float dLegs = min(dL, dR) - th;
  float ringR = (1.0 - tt) * pitch * 0.42 * s;
  float dRing = abs(length(l - vec2(0.0, h * 0.55)) - ringR) - th * 0.9 * smoothstep(0.0, 0.25, 1.0 - tt);
  dRing = mix(1.0, dRing, step(th * 1.5, ringR));
  float d = min(dLegs, dRing);
  float cov = fillw(d / pitch, 0.5) * step(0.01, s);
  float ply = sin((l.y + abs(l.x) * 1.4) * 26.0 * p_twist / max(pitch * 2.0, 0.2));
  vec3 leg = mix(mix(c0, c1, step(0.0, l.x)) * (0.92 + 0.08 * ply), c2, 0.6 * smoothstep(0.5, 0.9, ply));
  vec3 rgb = mix(leg, c2, step(dRing, dLegs) * step(th * 1.5, ringR));
  float inkW = max(th / SIZE.y, 0.001);
  return vec4(inked(rgb, d / SIZE.y * max(1.0, 0.12 / inkW)), cov);
}`,
});
