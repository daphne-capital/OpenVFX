// Shapes for the transformation-belt effect: a coin, a belt with its buckle, and a stack of armour plates that slide
// over the body. Colours come only from c0, c1 and c2 (the layer's colour roles); nothing is written into a shader.
import { defineShape } from '../core/define.ts';

/**
 * A coin seen face on: a bright rim, a pressed ring and a small diamond. The layer's size, wider than tall, turns it
 * edge on as it flips: squash its width by the cosine of its spin.
 */
export const henshinCoin = defineShape({
  name: 'henshin-coin',
  about: 'A flat coin: c0 face and rim, c1 highlight, c2 the pressed ring and diamond. Squash its width to flip it.',
  params: { radius: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float rimLine = abs(r - p_radius * 0.72) - 0.045;
  vec2 q = abs(uv);
  float dia = (q.x + q.y - p_radius * 0.3) * 0.7071;
  float shine = clamp(0.5 - 0.6 * (uv.x - uv.y) / p_radius, 0.0, 1.0);
  vec3 face = mix(c0, c1, shine * 0.65 * smoothstep(p_radius * 0.55, p_radius, r));
  vec3 mark = mix(face, c2, max(fillw(rimLine, 0.06), fillw(dia, 0.1)));
  return vec4(inked(mark, d), fill(d));
}`,
});

/**
 * The belt buckle: a ring, a face and a diamond. lit goes from a dark waiting buckle (0) to one that burns in
 * c1 (1), and lights a glow round it.
 */
export const henshinBuckle = defineShape({
  name: 'henshin-buckle',
  about: 'A round belt buckle: c0 ring, c2 face, c1 diamond. lit 0 is dark and waiting, 1 is burning with a halo.',
  params: { radius: 0.5, ring: 0.14, emblem: 0.26, lit: 0, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dDisc = r - (p_radius + p_ring * 0.5);
  float onRing = 1.0 - smoothstep(-0.01, 0.01, abs(r - p_radius) - p_ring * 0.5);
  vec2 q = abs(uv);
  float dDia = (q.x + q.y - p_emblem) * 0.7071;
  float dHole = (q.x + q.y - p_emblem * 0.45) * 0.7071;
  float dia = max(dDia, -dHole);
  float onDia = 1.0 - smoothstep(-0.01, 0.01, dia);
  float onCore = 1.0 - smoothstep(-0.01, 0.01, dHole);
  float lit = clamp(p_lit, 0.0, 1.0);
  vec3 face = mix(c2 * 0.4, c2, lit);
  vec3 col = mix(face, c0, onRing);
  col = mix(col, mix(c0, c1, lit), onDia);
  col = mix(col, c1, onCore * lit);
  float halo1 = EDGE * 0.7 * p_bloom * lit * halo(max(dDisc, 0.0), 0.3);
  float a = max(fill(dDisc), halo1);
  vec3 body = inked(col, dDisc);
  return vec4(mix(c1, body, step(dDisc, 0.0)), a);
}`,
});

/**
 * The belt: a band of segments through the centre that grows out from the buckle to reach (a share of the quad's half
 * width), with a bright line down its middle that burns hotter as lit rises.
 */
export const henshinBelt = defineShape({
  name: 'henshin-belt',
  about: 'A belt band through the middle: c0 body, c2 dark segments, c1 the bright line. reach is how far it has grown from the middle, lit its heat.',
  params: { reach: 1, width: 0.34, segments: 7, lit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  vec2 q = vec2(max(x - p_reach, 0.0), uv.y);
  float d = length(q) - p_width;
  float seg = step(0.5, fract(x * p_segments * 0.5));
  float core = 1.0 - smoothstep(0.0, p_width * 0.55, abs(uv.y));
  float tip = 1.0 - smoothstep(0.0, 0.2, p_reach - x);
  vec3 col = mix(c0, c2, seg * 0.85);
  col = mix(col, c1, clamp(core * (0.35 + 0.65 * p_lit) + tip * p_lit * 0.7, 0.0, 1.0));
  float a = max(fill(d), EDGE * 0.5 * p_lit * halo(max(d, 0.0), p_width * 1.2 + 0.05));
  return vec4(inked(col, d), a);
}`,
});

/**
 * A stack of armour plates over the chest. Every band is two plates, left and right, that slide in toward the middle
 * from behind the edge of the body; slide runs 0 to 1 and sets the bands off one after another from the bottom up.
 * gleam sends a bright diagonal sweep across them once they are in place.
 */
export const henshinPlates = defineShape({
  name: 'henshin-plates',
  about: 'A stack of chest plates: c0 body, c1 bright edges, inlaid line and gleam, c2 the shaded lower half of each plate. slide 0 to 1 brings them in from the sides, bottom first.',
  params: { count: 4, slide: 0, gleam: 0, gap: 0.04, waist: 0.58, shoulder: 0.9, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float ax = abs(uv.x);
  float n = max(p_count, 1.0);
  float bandH = 1.7 / n;
  float dBest = 9.0;
  vec3 colBest = c0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi < n) {
      float yc = -0.85 + (fi + 0.5) * bandH;
      float t01 = (fi + 0.5) / n;
      float w = mix(p_waist, p_shoulder, clamp((uv.y + 0.85) / 1.7, 0.0, 1.0));
      float hh = bandH * 0.5 - 0.03;
      float t = clamp((p_slide - fi * 0.45 / n) / (1.0 - 0.45 * (n - 1.0) / n), 0.0, 1.0);
      float e = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
      float off = (1.0 - e) * (p_shoulder - p_gap + 0.05);
      float dx = max(p_gap + off - ax, ax - w);
      float dy = abs(uv.y - yc) - hh;
      float rr = 0.035;
      vec2 qq = vec2(dx, dy) + rr;
      float d = min(max(qq.x, qq.y), 0.0) + length(max(qq, 0.0)) - rr;
      float vy = (uv.y - yc) / max(hh, 0.001);
      vec3 col = mix(c2, c0, smoothstep(-0.5, 0.7, vy));
      col = mix(col, c1, 0.55 * smoothstep(0.62, 1.0, vy));
      float inlay = (1.0 - smoothstep(0.0, 0.05, abs(uv.y - yc + hh * 0.1))) * step(p_gap + off + 0.07, ax) * step(ax, w - 0.07);
      col = mix(col, c1, inlay * 0.8);
      float lead = 1.0 - smoothstep(0.0, 0.09, ax - (p_gap + off));
      col = mix(col, c1, lead * (0.35 + 0.65 * (1.0 - e)));
      float g = 1.0 - smoothstep(0.0, 0.17, abs(uv.y * 0.8 + ax * 0.5 - mix(-1.6, 1.7, p_gleam)));
      col = mix(col, c1, g * 0.85 * step(0.001, p_gleam));
      col = mix(col, c1, p_lit * 0.4);
      if (d < dBest) {
        dBest = d;
        colBest = col;
      }
    }
  }
  return vec4(inked(colBest, dBest), fillw(dBest, 0.12));
}`,
});
