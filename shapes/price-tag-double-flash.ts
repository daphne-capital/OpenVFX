import { defineShape } from '../core/define.ts';

export const shopBadge = defineShape({
  name: 'shop-alert-badge',
  about: 'A punched price label with a folded end, or a domed notification bell with a rolled lip.',
  params: { bell: 0, lit: 0, trim: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y;
    vec2 box = abs(uv) - vec2(0.72, 0.36);
    float d = max(length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.075,
                  (abs(y) - x - 0.88) * 0.707);
    float eye = length(uv + vec2(0.505, 0.0)) - 0.072;
    d = max(d, -eye);
    float edge = min(-d, eye);
    float shine = fillw(abs(edge - p_trim) - 0.012, 0.04);
    float seam = fillw(abs(x - 0.51) - 0.012, 0.035) * step(0.043, mod(y + 0.028, 0.12));
    float panel = smoothstep(0.495, 0.52, x);
    if (p_bell > 0.5) {
      float dome = length(vec2(x, max(y - 0.08, 0.0))) - 0.42;
      dome -= 0.115 * pow(clamp((0.08 - y) / 0.48, 0.0, 1.0), 3.0);
      float lip = length(vec2(max(abs(x) - 0.51, 0.0), y + 0.395)) - 0.075;
      float knob = length(uv - vec2(0.0, 0.49)) - 0.102;
      float clapper = length(uv + vec2(0.0, 0.462)) - 0.153;
      d = min(min(max(dome, -0.39 - y), lip), min(knob, clapper));
      shine = fillw(abs(-d - p_trim) - 0.014, 0.05);
      seam = fillw(abs(y + 0.317) - 0.014, 0.045);
      panel = step(y, -0.324);
    }
    vec3 face = mix(c0 * 0.58, c1, p_lit);
    face *= 0.76 + 0.22 * smoothstep(-0.48, 0.48, y) + 0.08 * (1.0 - panel);
    face = mix(face, c2, panel * (0.55 - 0.29 * p_lit));
    face = mix(face, c2, shine * 0.64);
    face *= 1.0 - 0.65 * seam;
    return vec4(inked(face, d), fillw(d, 0.26));
  }`,
});

export const shopStamp = defineShape({
  name: 'shop-alert-stamp',
  about: 'A struck dollar sign and eyelet, or a curved reflection on a bell.',
  params: { bell: 0, weight: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.095, 0.0);
    vec2 s = q.y > 0.0 ? q : -q;
    vec2 a = s - vec2(0.0, 0.118);
    float curve = abs(length(a * vec2(0.755, 1.0)) - 0.118);
    if (a.x > 0.0 && a.y < 0.052) {
      curve = min(length(s), length(a - vec2(0.14, 0.052)));
    }
    float stem = max(abs(q.x) - p_weight * 0.56, abs(q.y) - 0.327);
    float signD = min(stem, curve - p_weight);
    float ringD = abs(length(uv + vec2(0.505, 0.0)) - 0.123) - 0.026;
    float d = min(signD, ringD);
    if (p_bell > 0.5) {
      vec2 g = uv - vec2(0.0, 0.075);
      d = max(abs(length(g) - 0.295) - p_weight, max(g.x + 0.108, -g.y));
      d = min(d, length(uv + vec2(0.296, 0.055)) - p_weight);
    }
    return vec4(mix(c1 * 0.32, c0, fillw(d, 0.05)), fillw(d - 0.026, 0.06));
  }`,
});

export const shopHalo = defineShape({
  name: 'shop-alert-halo',
  about: 'A full band of light with a soft fringe outside its edge.',
  params: { band: 0.06, strength: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = abs(length(uv) - 0.76);
    float d = r - p_band * 0.5 * p_strength;
    float light = fillw(d, 0.1);
    if (EDGE <= 0.2) light = step(0.12, p_strength) * stroke(r, 0.5 * p_band * p_strength);
    if (EDGE > 0.2) light = max(light, halo(r, 0.205) * 0.59 * p_strength);
    return vec4(mix(c0, c1, 0.22 * fillw(r - p_band * 0.13, 0.03)), light);
  }`,
});
