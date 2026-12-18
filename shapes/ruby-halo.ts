import { defineShape } from '../core/index.ts';

export const rubyCut = defineShape({
  name: 'ruby-cut',
  about: 'An elongated step cut with split kite facets and a travelling reflection in the table.',
  params: { table: 0.58, slim: 0.78, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = vec2(uv.x / p_slim, uv.y);
    vec2 a = abs(v);
    float r = max(max(a.x, a.y), (a.x + a.y) * 0.707107) / 0.89;
    float d = (r - 1.0) * p_slim;
    float angle = atan(v.y, v.x + 0.00001);
    float side = floor(angle * 1.27324 + 0.5) * 0.785398;
    float local = abs(dot(v, vec2(-sin(side), cos(side)))) / max(0.001, 0.3687 * r);
    float bevel = (r - p_table) / (1.0 - p_table);
    float kite = step(local, 1.0 - abs(2.0 * bevel - 1.0));
    float lightDir = cos(side - 2.2 + p_phase * 0.42);
    float shine = pow(max(0.0, cos(side - p_phase)), 6.0);
    float shade = 0.57 + 0.23 * lightDir + 0.12 * cos(3.0 * side);
    vec3 crown = mix(c0, c1, 0.44 * (1.0 - kite)) * mix(shade, 1.0 - 0.55 * shade, kite);
    crown = mix(crown, c2, shine * (0.15 + 0.58 * kite));
    vec3 table = c0 * (0.5 + 0.45 * r - 0.32 * v.y);
    table = mix(table, c1, 0.11 * (1.0 + sin(side * 3.0 + p_phase)));
    float glint = abs(v.x + 0.42 * v.y - 0.8 * cos(p_phase));
    table = mix(table, c2, 0.33 * (1.0 - smoothstep(0.02, 0.14, glint)));
    vec3 col = mix(table, crown, step(p_table, r));
    col = mix(col, c2, (0.14 + 0.35 * shine) * stroke(r - p_table, 0.026));
    col = mix(col, c0, 0.65 * step(0.94, r));
    return vec4(inked(col, d), fillw(d, 0.24));
  }`,
});

export const rubyCorona = defineShape({
  name: 'ruby-corona',
  about: 'A bright filament with a coloured rim, two running highlights and a soft penumbra.',
  params: { radius: 0.65, width: 0.06, phase: 0, bloom: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = abs(r - p_radius);
    float arc = dot(uv / max(0.001, r), vec2(cos(p_phase), sin(p_phase)));
    float focus = pow(min(1.0, abs(arc)), 12.0);
    float width = p_width * (0.82 + 0.32 * focus);
    float rim = stroke(d, width * 1.68);
    float hot = stroke(d, width * 0.74);
    vec3 edge = mix(c1, c0, 0.28 + 0.65 * focus);
    vec3 body = mix(edge, c2, hot);
    float mist = EDGE > 0.2 ? halo(d, p_bloom) * (0.43 + 0.46 * focus) : 0.0;
    vec3 aura = mix(c0, c1, smoothstep(0.0, p_bloom * 0.65, d));
    return vec4(mix(aura, body, rim), max(rim, mist));
  }`,
});

export const rubyFlares = defineShape({
  name: 'ruby-flares',
  about: 'Four-point glints carried along the edge of a halo.',
  params: { phase: 0, radius: 0.65, rays: 0.17, count: 4 },
  glsl: `vec4 shape(vec2 uv) {
    float dist = 2.0;
    for (int i = 0; i < 6; i++) {
      float n = float(i);
      if (n < p_count) {
        float t = p_phase + n * 6.283185 / p_count;
        vec2 off = uv - p_radius * vec2(cos(t), sin(t));
        vec2 a = abs(off);
        float reach = p_rays * (0.82 + 0.18 * cos(n * 2.4 + p_phase * 1.6));
        float crossDist = max(a.x, a.y) + 2.0 * min(a.x, a.y) - reach;
        dist = min(dist, crossDist);
      }
    }
    return vec4(mix(c0, c1, smoothstep(0.0, 0.075, -dist)), fillw(dist, 0.16));
  }`,
});
