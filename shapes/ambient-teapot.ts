// A porcelain teapot seen from the side, and its lid. The two are drawn apart so the lid can lift and rattle.
import { defineShape } from '../core/define.ts';

const HELP = `
// Distance to a tapered capsule from a to b, radius ra at a and rb at b.
float tpSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
// Distance to an ellipse, near its edge.
float tpEll(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
`;

/** The body of a teapot with its spout and handle. */
export const teapot = defineShape({
  name: 'teapot',
  about:
    'A teapot, spout to the right and handle to the left, its top open for a lid that sits on it: c0 the porcelain, c1 the ' +
    'painted band and flowers, c2 the shaded side. Its foot is at the bottom of the quad.',
  params: { band: 1, shade: 1 },
  thin: '',
  glsl: `${HELP}
vec4 shape(vec2 uv) {
  vec2 bc = vec2(0.0, -0.14);
  float body = max(tpEll(uv - bc, vec2(0.64, 0.5)), uv.y - 0.27);
  float foot = length(max(abs(uv - vec2(0.0, -0.64)) - vec2(0.26, 0.04), 0.0)) - 0.04;
  float spout = tpSeg(uv, vec2(0.46, -0.12), vec2(0.84, 0.26), 0.16, 0.075);
  float hand = abs(tpEll(uv - vec2(-0.64, -0.1), vec2(0.21, 0.33))) - 0.075;
  float d = min(min(body, foot), min(spout, hand));
  vec3 rgb = c0;
  // The shaded side, low and to the right.
  float sh = smoothstep(0.35, 0.95, dot(normalize(uv - bc + vec2(0.0001)), vec2(0.62, -0.78)) + 0.35 * length(uv - bc));
  rgb = mix(rgb, c2, sh * 0.8 * p_shade * step(body, 0.02));
  // A painted band round the belly and three flowers above it.
  float bandD = abs(uv.y + 0.14) - 0.055;
  float inBody = step(body, 0.0);
  rgb = mix(rgb, c1, fillw(bandD, 0.08) * inBody * p_band);
  vec2 q = vec2(abs(uv.x) - 0.27, uv.y - 0.1);
  float f1 = length(uv - vec2(0.0, 0.1)) - 0.065;
  float f2 = length(q) - 0.055;
  rgb = mix(rgb, c1, fillw(min(f1, f2), 0.06) * inBody * p_band);
  // Dark foot.
  rgb = mix(rgb, c2, step(foot, 0.0) * step(0.0, body));
  return vec4(inked(rgb, d), max(fillw(min(body, foot), 0.6), fillw(min(spout, hand), 0.15)));
}`,
});

/** The lid, drawn in a quad of its own: a dome on a rim with a knob. */
export const teapotLid = defineShape({
  name: 'teapot-lid',
  about: 'The lid of a teapot, rim at the lower middle of its quad: c0 the porcelain, c1 the knob and rim line, c2 the shaded side.',
  params: { shade: 1 },
  thin: '',
  glsl: `${HELP}
vec4 shape(vec2 uv) {
  vec2 dc = vec2(0.0, -0.42);
  float dome = max(tpEll(uv - dc, vec2(0.84, 0.6)), dc.y - uv.y);
  float rim = length(max(abs(uv - dc) - vec2(0.86, 0.04), 0.0)) - 0.05;
  float stem = tpSeg(uv, vec2(0.0, 0.1), vec2(0.0, 0.2), 0.07, 0.07);
  float knob = length(uv - vec2(0.0, 0.34)) - 0.2;
  float d = min(min(dome, rim), min(stem, knob));
  vec3 rgb = c0;
  float sh = smoothstep(0.1, 0.8, uv.x - 0.5 * (uv.y + 0.4) + 0.2);
  rgb = mix(rgb, c2, sh * 0.75 * p_shade * step(dome, 0.0));
  rgb = mix(rgb, c1, step(knob, 0.0) + fillw(abs(uv.y + 0.4) - 0.04, 0.1) * step(rim, 0.0));
  return vec4(inked(rgb, d), fill(d));
}`,
});
