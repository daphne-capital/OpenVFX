// Shapes for height records and gauges.
import { defineShape } from '../core/define.ts';

/**
 * A doorframe height record in three switchable layers, so a game can recolour or remove each: the wooden post (`body`),
 * the pencil marks left on it (`marks`) and the level marker that sinks down it (`hd`). Every length is a share of the
 * quad's half-height and x runs along the width, so the quad's aspect is kept and the whole record scales with the quad.
 * `px` is the post's centre, `yt` the first mark's height, `sp` the gap between marks and `seen` how many marks the level
 * has reached (a number with a fraction: the last one is still fading in). c0 is the wood, c1 its edge and grain (and the
 * lit part of the marker), c2 the hot centre of the newest mark and of the marker.
 */
export const heightRecord = defineShape({
  name: 'height-record',
  about: 'A doorframe with pencil height marks that appear as a level marker sinks past them.',
  params: {
    px: -0.5, fw: 0.14, yt: 0.7, sp: 0.3, notches: 5, ml: 0.5, level: 0.7, seen: 1, hs: 0.3, line: 0.02,
    body: 1, marks: 0, tone: 0.65,
  },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(SIZE.x / max(SIZE.y, 0.001), 1.0);
  float px = PIXEL;
  float lw = max(p_line, px);
  vec3 rgb = c0;
  float a = 0.0;
  float yb = p_yt - (p_notches - 1.0) * p_sp - 0.22;
  float yTop = p_yt + 0.18;

  if (p_body > 0.5) {
    vec2 c = vec2(q.x - p_px, q.y - 0.5 * (yb + yTop));
    vec2 b = abs(c) - vec2(p_fw, 0.5 * (yTop - yb)) + 0.03;
    float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.03;
    float rim = abs(d + lw * 0.6) - lw * 0.6;
    float grain = abs(abs(c.x) - p_fw * 0.5) - max(lw * 0.5, px);
    grain = max(grain, abs(c.y) - 0.5 * (yTop - yb) * 0.86);
    rgb = inked(c0 * p_tone, d);
    rgb = mix(rgb, c1, fillw(rim, lw * 1.5));
    rgb = mix(rgb, c1, fillw(grain, lw * 2.0) * step(d, -lw * 2.0));
    return vec4(rgb, fillw(d, p_fw * 2.0));
  }

  if (p_marks > 0.5) {
    float bloom = 0.0;
    for (int i = 0; i < 8; i++) {
      float on = step(float(i) + 0.5, p_notches);
      float y = p_yt - float(i) * p_sp;
      float vis = smoothstep(float(i) - 0.5, float(i), p_seen) * on;
      float fresh = 1.0 - smoothstep(float(i), float(i) + 1.0, p_seen);
      float len = p_ml * (0.75 + 0.25 * hash21(vec2(float(i), 3.0)));
      float x0 = p_px - p_fw * 0.4;
      float x1 = p_px + p_fw + len;
      vec2 c = vec2(q.x - 0.5 * (x0 + x1), q.y - y);
      vec2 b = abs(c) - vec2(0.5 * (x1 - x0), max(lw * 1.5, px));
      float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0);
      float cov = fillw(d, lw * 2.0) * vis;
      rgb = mix(rgb, mix(c1, c2, fresh), step(0.001, cov));
      a = max(a, cov);
      bloom = max(bloom, vis * fresh * EDGE * 0.6 * halo(max(d, 0.0), 0.12));
    }
    bloom *= 1.0 - smoothstep(0.8, 1.0, max(abs(uv.x), abs(uv.y)));
    return vec4(rgb, max(a, bloom));
  }

  float bw = p_fw + p_hs * 0.5 + 0.04;
  float bx = p_px - p_hs * 0.5 + 0.04;
  vec2 c = vec2(q.x - bx, q.y - p_level);
  vec2 b = abs(c) - vec2(bw, max(lw * 2.2, px)) + lw;
  float dBar = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - lw;
  float dCap = length(vec2(q.x - (bx - bw), q.y - p_level)) - (lw * 4.0 + 0.03);
  float d = min(dBar, dCap);
  vec3 col = dCap < dBar ? c2 : c0;
  float cover = max(fillw(d, lw * 4.0), EDGE * 0.5 * halo(max(d, 0.0), 0.1) * (1.0 - smoothstep(0.8, 1.0, max(abs(uv.x), abs(uv.y)))));
  return vec4(inked(col, d), cover);
}`,
});
