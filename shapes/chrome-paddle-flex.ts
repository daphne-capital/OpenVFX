import { defineShape } from '../core/index.ts';

// Both bats share a distance field. Reflect the board before undoing the hinge turn,
// then bend the centre line between its fixed axle and its round striking tip.
export const paddlePair = defineShape({
  name: 'chrome-paddle-pair',
  about: 'Two sprung, tapered chrome bats with polished hubs and a luminous rubber edge.',
  params: { layer: 0, span: 0.52, gap: 0.16, gauge: 0.15, turn: 0, bow: 0, sweep: 0, charge: 1, bloom: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
    float side = sign(uv.x);
    vec2 arm = vec2(p_gap + p_span - abs(uv.x), uv.y);
    float a = p_turn + side * 0.035 * sin(PLAY * 6.283 + p_sweep * 3.0);
    vec2 q = vec2(dot(arm, vec2(cos(a), sin(a))), dot(arm, vec2(-sin(a), cos(a))));
    float s = clamp(q.x / p_span, 0.0, 1.0);
    float arc = 4.0*s*(1.0-s);
    float slope = 4.0 * p_bow * (1.0 - 2.0*s) * (0.5 + arc) / p_span;
    float h = q.y - p_bow*arc*(0.5 + 0.5*arc);
    float radius = p_gauge * (1.0 - 0.47*s);
    float bendWeight = smoothstep(0.0, 0.24, min(s, 1.0-s));
    vec2 local = vec2(q.x - s*p_span, h * inversesqrt(1.0 + slope*slope*bendWeight));
    float d = length(local) - radius;
    float v = local.y / radius;
    float rim = -d / p_gauge;
    float hot = exp(-65.0 * pow(abs(s - p_sweep + 0.095*v), 2.0));
    if (p_layer < 0.5) {
      float spread = p_bloom * (0.6 + 0.4*p_charge);
      float aura = halo(max(d, 0.0), spread) * (0.38 + 0.54*p_charge);
      if (EDGE < 0.2) aura = fill(d - spread*0.47);
      return vec4(mix(c0, c1, hot*0.7), aura);
    }
    if (p_layer < 1.5) {
      // A hard horizon line between two broad reflected bands, cut by a moving softbox.
      float t = v + 0.11*sin(5.0*s + p_turn*3.0) + 0.07*side;
      float sky = smoothstep(0.02, 0.09, t) * (1.0 - smoothstep(0.14, 0.87, t));
      float floorBand = smoothstep(0.12, 0.44, -t);
      vec3 steel = mix(c0*0.26, c0, 0.18 + 0.62*sky);
      steel = mix(steel, c1, floorBand);
      vec3 silver = mix(c2, 1.75*c0, 1.0 - smoothstep(0.24, 0.58, max(c2.r, max(c2.g,c2.b))));
      steel = mix(steel, silver, clamp(0.94*sky + hot*0.88, 0.0, 1.0));
      vec3 bevel = mix(c1*0.35, silver, smoothstep(-0.6, 0.65, v));
      steel = mix(bevel, steel, smoothstep(0.12, 0.17, rim));
      float reflection = stroke((t-0.18)*radius, 0.018) * smoothstep(0.23, 0.46, s);
      steel = mix(steel, silver + c0*1.65, reflection * (0.35 + 0.65*hot));
      float hub = length(q) / p_gauge;
      vec3 bolt = mix(c1*0.28, silver, smoothstep(-0.6, 0.6, (q.y - q.x*0.44)/p_gauge));
      bolt = mix(bolt, c1*0.19, stroke((hub-0.48)*p_gauge, 0.024));
      bolt = mix(bolt, c0, fillw((hub-0.26)*p_gauge, 0.04));
      steel = mix(steel, bolt, fillw((hub-0.66)*p_gauge, 0.1));
      return vec4(inked(steel,d), fillw(d,0.24));
    }
    float rail = stroke(d + 0.09*p_gauge, 0.115*p_gauge) * smoothstep(0.07, 0.25, s);
    float pin = stroke(length(q)-p_gauge*0.47, 0.095*p_gauge);
    return vec4(mix(c0, c1, hot*0.85 + 0.12*p_charge), max(pin,rail));
  }`,
});
