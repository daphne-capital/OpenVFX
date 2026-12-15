// Shapes for energy.sparring-mat-footfall-rings: a bare-heel print pressing into a rubber sparring mat,
// a spreading mat-flex ripple ring with leading crest and rebound trough, and curved rubber-sheen highlight arcs.
import { defineShape } from '../core/define.ts';

/**
 * A stylized bare-heel and footpad contact impression pressed into a rubber mat.
 * Uses smooth-minimum of a firm rounded heel pad, arched midfoot, and forefoot ball, with a compressed outer lip.
 * c0: primary print body, c1: hot heel-pressure core, c2: accent compressed rubber lip.
 */
export const footfallPrint = defineShape({
  name: 'footfall-print',
  about: 'A bare-heel contact print pressing into a rubber sparring mat with a compressed outer lip.',
  params: { scale: 0.78, rim: 0.13, press: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float s = max(p_scale, 1e-4);
  vec2 q = uv / s;

  // Firm bare heel pad (rear), narrower outer-edge arch, and wider forefoot ball (front).
  vec2 qHeel = (q - vec2(-0.36, -0.02)) * vec2(1.12, 1.48);
  float dHeel = (length(qHeel) - 0.36) / 1.48;

  vec2 qArch = (q - vec2(-0.04, -0.07)) * vec2(1.05, 2.05);
  float dArch = (length(qArch) - 0.29) / 2.05;

  vec2 qBall = (q - vec2(0.28, 0.05)) * vec2(0.96, 1.24);
  float dBall = (length(qBall) - 0.38) / 1.24;

  // Jump-free polynomial smooth-min joining heel -> arch -> forefoot ball.
  float k1 = 0.22;
  float h1 = clamp(0.5 + 0.5 * (dArch - dHeel) / k1, 0.0, 1.0);
  float dRear = mix(dArch, dHeel, h1) - k1 * h1 * (1.0 - h1);

  float k2 = 0.20;
  float h2 = clamp(0.5 + 0.5 * (dBall - dRear) / k2, 0.0, 1.0);
  float dFoot = (mix(dBall, dRear, h2) - k2 * h2 * (1.0 - h2)) * s;

  float rimW = p_rim * 0.5;
  float dLip = abs(dFoot - rimW * 1.15) - rimW * 0.68;
  float vis = step(max(1.55 * px, 1.45 * PIXEL), s * 0.26) * step(0.02, p_press);

  // Hot pressure focus under the bare heel strike, cooling across the sole toward the accent rubber lip.
  float heelHot = smoothstep(0.42 * s, 0.0, length(uv - vec2(-0.34, -0.02) * s));
  float ballHot = smoothstep(0.32 * s, 0.0, length(uv - vec2(0.26, 0.05) * s)) * 0.55;
  vec3 bodyCol = mix(c0, c1, clamp(0.68 * heelHot + ballHot, 0.0, 1.0));

  if (EDGE < 0.2) {
    float aBody = fill(dFoot);
    float aLip = stroke(dFoot - rimW * 1.22, max(rimW * 0.68, 0.75 * PIXEL)) * step(1.15 * px, rimW);
    float inkD = dFoot * max(1.0, 0.14 / max(s * 0.36, 1e-4));
    vec3 col = mix(c2, inked(bodyCol, inkD), aBody);
    float a = max(aBody, aLip) * vis;
    return vec4(col, a);
  }

  float aBody = fill(dFoot) * (0.55 + 0.42 * p_press);
  float aLip = max(fill(dLip), EDGE * 0.58 * halo(max(dLip, 0.0), rimW * 1.7 + 0.022));
  float glowOut = EDGE * 0.36 * halo(max(dFoot, 0.0), 0.15 * s + 0.022) * p_press;
  float a = clamp(max(max(aBody, aLip * 0.95), glowOut), 0.0, 1.0) * vis;
  vec3 col = mix(c2, bodyCol, clamp(aBody / max(a, 1e-4), 0.0, 1.0));
  col = mix(col, c1, 0.42 * heelHot * aBody);
  return vec4(col, a);
}`,
});

/**
 * A spreading rubber-mat footfall ripple ring: crisp leading crest (c0/c1) plus an inner rubber rebound trough (c2).
 * Thins cleanly to zero in flat themes (EDGE < 0.2) without lingering as a 1-pixel hairline or dotted ring.
 */
export const matRippleRing = defineShape({
  name: 'mat-ripple-ring',
  about: 'A spreading rubber-mat ripple ring with a bright leading crest and a subtle inner rebound trough.',
  params: { radius: 0.62, width: 0.15, trail: 0.48, wobble: 0.025, bloom: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rLen = length(uv);
  float ang = atan(uv.y, max(abs(uv.x), 1e-4)) * (uv.x < 0.0 ? -1.0 : 1.0);
  float flex = 1.0 + p_wobble * cos(ang * 2.0 + SEED * 6.2831853);
  float rad = p_radius * flex;

  float w = p_width * 0.5;
  float rDiff = rLen - rad;
  float dMain = abs(rDiff) - w;

  // Inner rebound trough trailing behind the main wave crest.
  float wTrail = w * 0.65 * p_trail;
  float rTrail = max(rad - w * 2.25, 0.04);
  float dTrail = abs(rLen - rTrail) - wTrail;

  if (EDGE < 0.2) {
    // Cut off cleanly before thinning into a broken 1-pixel hairline; match solidRing's pixel-safe threshold.
    float cut = max(0.85 * px, 0.72 * PIXEL);
    float aMain = stroke(rDiff, max(w, 0.75 * PIXEL)) * step(cut, w);
    float aTrail = stroke(rLen - rTrail, max(wTrail, 0.75 * PIXEL)) * step(cut, wTrail) * step(0.06, p_trail);
    float inkD = dMain * max(1.0, 0.13 / max(w, 1e-4));
    vec3 mainCol = inked(mix(c0, c1, step(0.0, rDiff)), inkD);
    vec3 col = mix(c2, mainCol, aMain);
    return vec4(col, max(aMain, aTrail));
  }

  float aMain = max(fill(dMain), EDGE * 0.62 * p_bloom * halo(max(dMain, 0.0), w * 2.0 + 0.024));
  float aTrail = max(fill(dTrail), EDGE * 0.56 * p_bloom * halo(max(dTrail, 0.0), wTrail * 2.1 + 0.022)) * p_trail * 0.96;
  float crest = smoothstep(-w, w * 0.55, rDiff);
  vec3 mainCol = mix(c0, c1, crest * 0.78);
  float a = clamp(max(aMain, aTrail), 0.0, 1.0);
  vec3 col = mix(c2, mainCol, clamp(aMain / max(aMain + aTrail * 1.15, 1e-4), 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * Twin opposing glossy sheen arcs riding the flexed outer crest of the rubber sparring mat.
 * Exact jump-free circular arc SDF with tapered ends; thins cleanly to zero in flat themes.
 */
export const matSheenArc = defineShape({
  name: 'mat-sheen-arc',
  about: 'Twin curved specular sheen arcs riding the flexing wave crest of a glossy rubber mat.',
  params: { radius: 0.68, width: 0.095, arc: 0.88, angle: 0.55, bloom: 0.9 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = rot2(-p_angle) * uv;
  vec2 p = abs(q);
  float ha = clamp(p_arc, 0.14, 1.32);
  vec2 sc = vec2(cos(ha), sin(ha));
  float dArc = (p.y * sc.x > p.x * sc.y) ? length(p - sc * p_radius) : abs(length(p) - p_radius);
  float along = clamp(atan(p.y, max(p.x, 1e-4)) / max(ha, 0.01), 0.0, 1.0);
  float taper = mix(1.0, 0.34, along * along);
  float w = p_width * 0.5 * taper;
  float d = dArc - w;

  vec3 col = mix(c1, c0, 0.3 + 0.7 * along);

  if (EDGE < 0.2) {
    float cut = max(0.85 * px, 0.72 * PIXEL);
    float a = stroke(dArc, max(w, 0.75 * PIXEL)) * step(cut, w);
    float inkD = d * max(1.0, 0.13 / max(w, 1e-4));
    return vec4(inked(col, inkD), a);
  }

  float a = max(fill(d), EDGE * 0.56 * p_bloom * halo(max(d, 0.0), w * 2.0 + 0.022));
  return vec4(col, a);
}`,
});
