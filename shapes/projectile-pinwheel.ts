// Shapes for a rotating volley of bullets: the whole field of bullets and tails in one quad, and the hub that fires them.
import { defineShape } from '../core/define.ts';

/**
 * A pinwheel volley: a ring of `arms` bullets leaves the hub every `gap` seconds and flies out on a curve (the ring
 * turns at `spin` radians a second as it flies, and each new ring is `twist` radians round from the last). Every
 * bullet leaves a curved tail along its own path. Every `every`-th bullet fired lags: it slows, shrinks and drops out,
 * leaving a clean hole in its arm. Everything is a pure function of the layer's clock `T`, so the bullets hold their
 * path whatever else the game does to the effect, and a looping layer joins up with no seam.
 *
 * Distances are in effect units (the quad's half-size is `SIZE.x` units). Draw it with `mode` 0 for the ordinary bullets
 * or 1 for the dropouts, and `draw` 1 for heads only, 2 for tails only, 3 for both. `live` falls to 0 to end it: the
 * bullets nearest the hub go first, as if it had stopped firing.
 */
export const pinwheelField = defineShape({
  name: 'pinwheel-field',
  about: 'A rotating ring of bullets with curved tails, flying out of the centre; every n-th bullet lags and drops out. c0 body, c1 hot centre.',
  params: {
    mode: 0, draw: 3, arms: 6, spin: 1.2, twist: 0.35, gap: 0.25, speed: 3.2, start: 0.75, reach: 4.5, head: 0.2, tail: 0.45,
    every: 4, lag: 0.7, live: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float R = SIZE.x;
  vec2 q = uv * R;
  float r = length(q);
  float th = atan(q.y, q.x);
  float arms = max(p_arms, 1.0);
  float cell = 6.2831853 / arms;
  float gap = max(p_gap, 0.02);
  float v0 = max(p_speed, 0.01);
  float amax = max((p_reach - p_start) / v0, 0.01);
  float lag = clamp(p_lag, 0.05, 0.95);
  bool dropout = p_mode > 0.5;
  bool heads = mod(p_draw, 2.0) > 0.5;
  bool tails = p_draw > 1.5;
  float pxu = PIXEL * R;
  float rin = (1.0 - p_live) * p_reach;
  float hr0 = max(p_head, 1.6 * pxu);
  float tailLen = clamp(p_tail, 0.02, 5.5 * gap);
  float life = dropout ? 0.9 : 1.0;

  // Where on its flight path the pixel's radius lies: a bullet at this radius has this age.
  float x = (r - p_start) / v0;
  float onPath = step(0.0, x);
  float age = x;
  float vr = v0;
  if (dropout) {
    float rest = 1.0 - 2.0 * lag * x / amax;
    onPath *= step(0.0, rest);
    age = amax / lag * (1.0 - sqrt(max(rest, 0.0)));
    vr = v0 * max(1.0 - lag * age / amax, 0.05);
  }
  float jc = (T - age) / gap;
  float jf = floor(jc);
  float edge = clamp((p_reach - r) / 0.9, 0.0, 1.0) * clamp((r - p_start) / 0.4, 0.0, 1.0) * clamp((r - rin) / 0.7, 0.0, 1.0);

  float cover = 0.0;
  vec3 rgb = c0;
  for (int i = 0; i < 8; i++) {
    float j = jf + 1.0 - float(i);
    float aj = T - j * gap;
    // A bullet that is not fired yet (or is already gone) draws nothing: its size is multiplied by 0, with no jump out of the loop.
    float here = step(0.0, j) * step(0.0, aj) * step(aj, life * amax);
    float phi = mod(p_twist * j, 6.2831853);

    {
      float ang = phi + p_spin * aj;
      float k = floor((th - ang) / cell + 0.5);
      float del = (th - ang) - k * cell;
      float idx = j * arms + mod(k, arms);
      bool isDrop = mod(idx, p_every) > p_every - 1.5;
      {
        float t = aj / amax;
        float rh = p_start + v0 * (dropout ? aj - lag * aj * aj / (2.0 * amax) : aj);
        float f = clamp((rh - p_start) / 0.4, 0.0, 1.0) * clamp((p_reach - rh) / 0.9, 0.0, 1.0) * clamp((rh - rin) / 0.7, 0.0, 1.0);
        if (dropout) f *= 1.0 - smoothstep(0.4, 0.9, t);
        float hr = hr0 * f * here * (heads ? 1.0 : 0.0) * (isDrop == dropout ? 1.0 : 0.0);
        float d = sqrt(max(r * r + rh * rh - 2.0 * r * rh * cos(del), 0.0)) - hr;
        float du = d / R;
        float hu = hr / R;
        float a = fillw(du, hu + 0.002) * step(0.001, hr);
        a = max(a, EDGE * 0.45 * halo(max(du, 0.0), hu * 1.4 + 0.004) * step(0.001, hr));
        float hot = 1.0 - smoothstep(0.25, 0.7, (d + hr) / max(hr, 0.001));
        vec3 col = inked(mix(c0, c1, hot), du * max(1.0, 0.14 / max(hu, 0.001)));
        if (a > cover) { cover = a; rgb = col; }
      }
    }

    {
      float ang = phi + p_spin * age;
      float k = floor((th - ang) / cell + 0.5);
      float del = (th - ang) - k * cell;
      float idx = j * arms + mod(k, arms);
      bool isDrop = mod(idx, p_every) > p_every - 1.5;
      {
        float on = here * (tails ? 1.0 : 0.0) * onPath * step(j, jc) * step(jc - j, tailLen / gap) * step(age, life * amax) * (isDrop == dropout ? 1.0 : 0.0);
        float s = 1.0 - (aj - age) / tailLen;
        float f = edge;
        if (dropout) f *= 1.0 - smoothstep(0.4, 0.9, age / amax);
        float w = hr0 * 0.9 * pow(clamp(s, 0.0, 1.0), 0.8) * f * on;
        float side = r * abs(del) * vr / sqrt(vr * vr + r * r * p_spin * p_spin);
        float du = (side - w) / R;
        float wu = w / R;
        float a = fillw(du, wu + 0.002) * step(0.001, w);
        a = max(a, EDGE * 0.4 * halo(max(du, 0.0), wu * 1.6 + 0.006) * step(0.001, w));
        a *= mix(1.0, clamp(s, 0.0, 1.0), EDGE * 0.5);
        vec3 col = inked(mix(c0, c1, smoothstep(0.55, 1.0, s)), du * max(1.0, 0.14 / max(wu, 0.001)));
        if (a > cover) { cover = a; rgb = col; }
      }
    }
  }
  return vec4(rgb, cover);
}`,
});

/**
 * The hub that fires a pinwheel: a round body with one barrel for each arm, turning as the bullets are born. c0 body,
 * c1 hot centre, c2 barrels. The barrels point where the bullets leave: with `rate` set to twist / gap, a bullet born at
 * the barrel's tip leaves along it.
 */
export const pinwheelHub = defineShape({
  name: 'pinwheel-hub',
  about: 'A round turret with a barrel for each arm, turning at a steady rate. c0 body, c1 hot centre, c2 barrels.',
  params: { arms: 6, rate: 1.4, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float th = atan(uv.y, uv.x);
  float cell = 6.2831853 / max(p_arms, 1.0);
  float ang = p_rate * T;
  float k = floor((th - ang) / cell + 0.5);
  float del = (th - ang) - k * cell;
  vec2 b = r * vec2(cos(del), sin(del));
  float nub = 0.16 + 0.06 * min(6.0 / max(p_arms, 1.0), 1.5);
  float dBarrel = max(abs(b.y) - nub, max(0.4 - b.x, b.x - 0.8));
  float dBody = r - 0.56;
  float d = min(dBody, dBarrel);
  float a = max(fill(d), EDGE * 0.4 * p_bloom * halo(max(d, 0.0), 0.16) * (1.0 - smoothstep(0.8, 0.98, r)));
  float inner = 1.0 - smoothstep(0.18, 0.3, r);
  vec3 body = mix(c0, c1, inner);
  vec3 col = mix(c2, body, 1.0 - step(0.0, dBody) * step(dBarrel, dBody));
  return vec4(inked(col, d), a);
}`,
});
