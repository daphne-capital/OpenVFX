// A lightning bolt: one jagged channel with short forks, drawn by a single fragment program so every part shares
// one random shape (each shape layer gets its own SEED, so a second layer could not line up with this one).
import { defineShape } from '../core/define.ts';

/**
 * A jagged lightning channel from (0, 0) up to about (lean, len) in effect units, with up to three forks.
 * Place the quad at [0, mid] with size [hw, hh] and pass the same hw, hh, mid and len as parameters; leave about
 * `halo` units of quad below the strike point so the glow there is not cut off.
 * Big kinks are fixed for the play (SEED); fine kinks are re-randomised `crackle` times a second until `settle`
 * seconds, then hold. `reach` 0..1 lights the channel from the top down (the leader). `grow` 0..1 extends the
 * forks and `fade` 0..1 dims them. c0 is the hot core, c1 the body and near glow, c2 the rim, the outer glow and the
 * cooled afterglow (`cool` 0..1).
 */
export const bolt = defineShape({
  name: 'bolt',
  about: 'A jagged lightning channel climbing from the bottom centre of its quad, with forks, crackle, a top-down leader and cooling.',
  params: {
    hw: 3, hh: 3.25, mid: 2.15, len: 5, width: 0.11, jag: 0.34, lean: 0.3, crackle: 22, settle: 0.3,
    reach: 1, halo: 0.8, glow: 1, forks: 2, grow: 1, fade: 1, cool: 0,
  },
  glsl: `// Straight lines between random values in -1..1, so the channel kinks instead of curving.
float boltKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(i, s)), hash21(vec2(i + 1.0, s)), x - i) * 2.0 - 1.0;
}
// Sideways offset of a channel at t (0 where it starts, 1 at its far end). Big kinks every 1/6, fine kinks every
// 1/18, pinned to 0 at the start: all its corners sit on multiples of 1/18.
float boltPath(float t, float jag, float lean, float s1, float s2) {
  return min(1.0, t * 18.0) * jag * (boltKink(t * 6.0, s1) + 0.38 * boltKink(t * 18.0, s2)) + lean * t;
}
float boltSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
// Distance from p to a channel leaving the origin along +y for len units; t is where along it p is.
// x: to the straight pieces around p's height, exact near the line, for the body. y: to the whole outline of its big
// kinks, all six pieces, for the soft glow: a glow reaches further than one band of height, so a distance found in
// a window of bands would jump from band to band and cut the glow into bars.
vec2 boltDist(vec2 p, float len, float jag, float lean, float s1, float s2, out float t) {
  t = clamp(p.y / len, 0.0, 1.0);
  float fine = floor(t * 18.0);
  vec2 d = vec2(1e3);
  vec2 fa = vec2(0.0);
  for (int j = -1; j <= 2; j++) {
    float tf = clamp((fine + float(j)) / 18.0, 0.0, 1.0);
    vec2 fb = vec2(boltPath(tf, jag, lean, s1, s2), tf * len);
    if (j > -1) d.x = min(d.x, boltSeg(p, fa, fb));
    fa = fb;
  }
  vec2 ba = vec2(0.0);
  for (int k = 1; k <= 6; k++) {
    float tb = float(k) / 6.0;
    vec2 bb = vec2(jag * boltKink(tb * 6.0, s1) + lean * tb, tb * len);
    d.y = min(d.y, boltSeg(p, ba, bb));
    ba = bb;
  }
  return d;
}
// Distance from p to a channel's fine path, measured over the fine pieces of the two big pieces nearest p (two
// loops of six, under the cap of eight). The fine path only wanders a little from the big one, so near the channel
// this is the exact distance, and a glow measured by it hugs the channel instead of breaking into bands of height.
float boltFull(vec2 p, float len, float jag, float lean, float s1, float s2) {
  float n1 = 1e3;
  float n2 = 1e3;
  float k1 = 0.0;
  float k2 = 0.0;
  vec2 ba = vec2(0.0);
  for (int k = 0; k < 6; k++) {
    float tb = float(k + 1) / 6.0;
    vec2 bb = vec2(jag * boltKink(tb * 6.0, s1) + lean * tb, tb * len);
    float e = boltSeg(p, ba, bb);
    float kf = float(k);
    if (e < n1) {
      n2 = n1;
      k2 = k1;
      n1 = e;
      k1 = kf;
    } else if (e < n2) {
      n2 = e;
      k2 = kf;
    }
    ba = bb;
  }
  float d = 1e3;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float j = fi < 3.0 ? k1 * 3.0 + fi : k2 * 3.0 + fi - 3.0;
    float ta = j / 18.0;
    float tc = (j + 1.0) / 18.0;
    d = min(d, boltSeg(p, vec2(boltPath(ta, jag, lean, s1, s2), ta * len), vec2(boltPath(tc, jag, lean, s1, s2), tc * len)));
  }
  return d;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * p_hw, uv.y * p_hh + p_mid);
  // Seeds stay small: hash21 multiplies by hundreds, and large floats would lose the fraction it relies on.
  float s1 = 3.0 + SEED * 97.0;
  float s2 = s1 + 17.0 + 5.0 * floor(min(T, p_settle) * p_crackle);
  // Sharpen the theme's edge softness so a line this thin keeps a body.
  const float K = 4.0;
  // Hard-edged themes draw no see-through paint (a pixel theme would dither it, a flat one show it as a pale patch,
  // or as a flat square cut where a channel ends): there whatever fades below thins to nothing at full strength
  // instead, and is left out once it is a sliver.
  float hard = 1.0 - smoothstep(0.1, 0.3, EDGE);
  float gone = mix(0.02, 0.3, hard);
  // The band round the channel in hard-edged themes, as wide as the glow is strong.
  float bandW = p_width * 0.45 * p_glow;

  // The main channel. The leader lights it from the top down; the top end fades into the sky.
  float t = clamp(p.y / p_len, 0.0, 1.0);
  float d = boltFull(p, p_len, p_jag, p_lean, s1, s2);
  float lit = p_reach >= 1.0 ? 1.0 : smoothstep(0.96 - p_reach, 1.01 - p_reach, t);
  float shade = lit * (1.0 - smoothstep(0.88, 1.0, t));
  float thin = mix(1.0, shade, hard);
  float keep = mix(shade, step(gone, shade), hard);
  float w = p_width * mix(1.0, 0.5, t) * thin;
  float body = fill((d - w) * K) * keep;
  float inner = fill((d - w * 0.7) * K) * keep;
  float core = fill((d - w * 0.35) * K) * keep;
  float cut = (1.0 - step(gone, shade)) * 9.0;
  float rim = d - w + cut;
  // The width of the channel nearest, main or fork, for its ink outline.
  float wr = w;
  float bandD = d - w - bandW * thin + cut;
  // The glow reaches p_halo units to the sides, so its top fades over at least 0.6 of that: on a short bolt the
  // channel's own fade (the top 12%) would end the wide glow in a flat horizontal edge. It is measured to the
  // channel's own fine path, all of it, so it is centred on the channel and has no breaks.
  float glowTop = max(0.12, 0.6 * p_halo / max(p_len, 1e-3));
  float glowA = halo(max(d - w, 0.0), p_halo) * lit * (1.0 - smoothstep(1.0 - glowTop, 1.0, t));

  // Forks leave the main channel at staggered heights, angling down and away on alternate sides.
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    // Forks past p_forks are switched off by a 0 or 1 factor, never by leaving the loop early: on Direct3D a loop
    // that is cut short loses its screen-space derivatives, and with them every soft edge drawn inside it.
    float live = fk < p_forks ? 1.0 : 0.0;
    float h0 = hash21(vec2(s1 + 3.0, fk * 7.0 + 1.0));
    float h1 = hash21(vec2(s1 + 11.0, fk * 7.0 + 2.0));
    float tb = 0.3 + 0.17 * fk + 0.12 * h0;
    vec2 root = vec2(boltPath(tb, p_jag, p_lean, s1, s2), tb * p_len);
    float side = mod(fk + floor(SEED * 2.0), 2.0) < 0.5 ? 1.0 : -1.0;
    float ang = side * (0.55 + 0.4 * h1);
    vec2 dir = vec2(sin(ang), -cos(ang));
    vec2 q = p - root;
    vec2 lq = vec2(dot(q, vec2(-dir.y, dir.x)), dot(q, dir));
    float flen = max(p_len * (0.2 + 0.12 * h1) * p_grow, 0.15);
    float tf;
    vec2 ddf = boltDist(lq, flen, p_jag * 0.4, 0.0, s1 + 40.0 + fk, s2 + 40.0 + fk, tf);
    float df = ddf.x;
    float sf = live * smoothstep(0.0, 0.25, p_grow) * p_fade * clamp((p_reach - (1.0 - tb)) * 12.0, 0.0, 1.0)
      * (1.0 - 0.7 * smoothstep(0.7, 1.0, tf));
    float thinf = mix(1.0, sf, hard);
    float keepf = mix(sf, step(gone, sf), hard);
    float wf = p_width * 0.8 * (1.0 - 0.6 * tf) * thinf;
    float cutf = (1.0 - step(gone, sf)) * 9.0;
    body = max(body, fill((df - wf) * K) * keepf);
    inner = max(inner, fill((df - wf * 0.7) * K) * keepf);
    core = max(core, fill((df - wf * 0.35) * K) * keepf);
    float rf = df - wf + cutf;
    wr = rf < rim ? wf : wr;
    rim = min(rim, rf);
    bandD = min(bandD, df - wf - bandW * thinf * (1.0 - 0.6 * tf) + cutf);
    glowA = max(glowA, halo(max(ddf.y - wf, 0.0), p_halo * 0.7) * sf * 0.8);
  }

  // Body: white-hot core, c1 around it and a c2 rim, with the theme's ink outline; cooling turns it to c2.
  float b = max(body, 1e-4);
  vec3 hot = mix(c2, mix(c1, c0, clamp(core / b, 0.0, 1.0)), clamp(inner / b, 0.0, 1.0));
  hot = mix(hot, mix(c2, c1, 0.35), p_cool);
  // The ink outline is held to a share of the nearest channel's width, so a channel thinning away (the cooling end,
  // the top, a fork fading or its tip) never leaves only its outline, as a dark crack.
  hot = inked(hot, rim * max(0.6, 0.08 / max(wr, 1e-3)));
  // Around it: soft light in glowing themes; in hard-edged ones the solid band, which tapers with the channel.
  float soft = EDGE * glowA * p_glow;
  float band = (1.0 - EDGE) * mix(0.45 * p_glow * fill((rim - p_width * 1.1) * K), fill(bandD * K), hard);
  float outA = max(soft, band);
  vec3 outRgb = mix(c2, c1, clamp(glowA * 1.4 - p_cool, 0.0, 1.0));
  float a = body + outA * (1.0 - body);
  vec3 rgb = (hot * body + outRgb * outA * (1.0 - body)) / max(a, 1e-4);
  return vec4(rgb, a);
}`,
});
