import { defineShape } from '../core/index.ts';

export const teacup = defineShape({
  name: 'hex-teacup',
  about: 'Glazed bowl with a foot, a rolled lip and a pierced loop handle.',
  params: { depth: 0.55, tilt: 0.63, handle: 0.25 },
  glsl: `vec4 shape(vec2 uv) {
    float h = p_depth;
    vec2 q = vec2(uv.x, uv.y / p_tilt);
    float rim = length(q) - 0.67;
    vec2 grip = (uv - vec2(0.59, -0.115)) / vec2(p_handle, 0.205);
    grip.y -= 0.34 * grip.x;
    float ear = abs(length(grip) - 0.88) * 0.21 - 0.049;
    float t = clamp(-uv.y / h, 0.0, 1.0);
    float side = abs(uv.x) - (0.67 - 0.18 * t * t);
    float bottom = length(vec2(uv.x, min(0.0, uv.y + 0.62*h) / (0.67 * h))) - 0.50;
    float bowl = max(uv.y, mix(side, bottom, smoothstep(0.34, 0.85, t)));
    float foot = length(vec2(uv.x, (uv.y + 0.91*h) / 0.34)) - 0.345;
    float body = min(bowl, foot);
    float d = min(min(ear, body), rim);
    float key = 1.0 - smoothstep(-0.43, 0.54, uv.x + 0.28 * t);
    vec3 glaze = mix(c1, c0, 0.15 + 0.83 * key);
    float stripe = uv.y + 0.15*h + p_tilt * sqrt(max(0.0, 0.45 - uv.x*uv.x));
    glaze = mix(glaze, c2, stroke(stripe, 0.026) * 0.76);
    glaze = mix(glaze, c2, fillw(abs(uv.x + 0.42 - 0.14*t*t) - 0.035, 0.07) * 0.42);
    glaze *= 1.0 - 0.37 * smoothstep(0.75, 1.0, t);
    vec3 porcelain = mix(mix(c1, c0, smoothstep(-0.27, 0.02, uv.y)), glaze, fillw(body, 0.3));
    vec3 lip = mix(c0, c2, 0.58 + 0.41 * cos(3.0 * uv.x + 4.0 * uv.y));
    porcelain = mix(porcelain, lip, fillw(rim, 0.15));
    return vec4(inked(porcelain, d), fillw(d, 0.24));
  }`,
});

export const infusion = defineShape({
  name: 'hex-infusion',
  about: 'Dark tea with an elliptical meniscus and scallops of foam on one side.',
  params: { tilt: 0.63 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = vec2(uv.x, uv.y / p_tilt);
    float r = length(p);
    float d = r - 0.604;
    float light = smoothstep(-0.5, 0.68, -p.x - p.y);
    vec3 tea = mix(c0, c1, light * 0.46) * (0.42 + 0.34 * light);
    tea *= 1.0 - 0.47 * smoothstep(0.51, 0.602, r);
    float gleam = stroke(r - 0.564, 0.019) * smoothstep(0.16, 0.52, abs(p.x + 0.37*p.y));
    tea = mix(tea, c2, gleam * 0.85);
    float foam = 1.0;
    for (int i = 0; i < 7; i++) {
      float f = float(i);
      float a = 1.76 + 0.135*f + 0.32*PLAY;
      vec2 spot = (0.527 + 0.019*cos(4.0*f)) * vec2(cos(a),sin(a));
      foam = min(foam, length(p - spot) - (0.024 + 0.011*sin(2.4*f)));
    }
    return vec4(mix(tea, c2, fillw(foam, 0.065) * 0.76), fillw(d, 0.15));
  }`,
});

export const teaWave = defineShape({
  name: 'tea-hex-wave',
  about: 'Six reflecting facets with a dark trough just behind each advancing crest.',
  params: { tilt: 0.63, radius: 0.3, breadth: 0.028, angle: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = rot2(p_angle) * vec2(uv.x, uv.y / p_tilt);
    vec2 a = abs(p);
    float ridge = max(a.y, dot(a, vec2(0.8660254, 0.5)));
    float d = ridge - p_radius;
    float crest = fillw(abs(d) - max(0.52*PIXEL, 0.56*p_breadth), 0.055);
    float wake = stroke(d + 1.18*p_breadth, 1.42*p_breadth);
    float spec = smoothstep(-0.28, 0.35, p.y - p.x);
    float corner = smoothstep(1.05, 1.15, length(p) / max(0.018, ridge));
    float shine = max(spec, corner);
    vec3 top = mix(c0, c2, shine * smoothstep(0.38, 1.05, length(c2)));
    top *= 1.08 + 0.38 * shine;
    return vec4(mix(c1 * 0.27, top, crest), max(crest, wake));
  }`,
});

export const teaVapour = defineShape({
  name: 'tea-vapour',
  about: 'Tapered steam curls drifting above the back edge of the cup.',
  params: { height: 0.63, curl: 0.07, phase: 0.0, tilt: 0.63 },
  glsl: `vec4 shape(vec2 uv) {
    float d = 1.0;
    float y = uv.y - 0.33*p_tilt;
    for (int i = 0; i < 3; i++) {
      float f = float(i) - 1.0;
      float t = y / (p_height * (1.0 - 0.21*abs(f) + 0.05*f));
      float wave = sin(7.6*t - p_phase + f*1.8 + PLAY*5.0);
      float x = f*0.207 + p_curl * (wave + 0.43*sin(3.7*t + f)) * (0.46 + 0.68*t);
      float band = max(0.0, sin(3.14159*clamp(t,0.0,1.0)));
      float w = (0.036 + 0.012*wave) * band;
      d = min(d, max(abs(uv.x - x) - w, max(-t, t - 1.0)));
    }
    float shade = smoothstep(0.0, p_height, y);
    vec3 smoke = mix(c0, c1, shade);
    return vec4(smoke, fillw(d, 0.12));
  }`,
});
