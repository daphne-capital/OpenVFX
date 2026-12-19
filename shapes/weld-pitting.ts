import { defineShape } from '../core/define.ts';

/** The weld and the two damage passes share one coordinate system, even without the metal underneath. */
export const weldPitting = defineShape({
  name: 'weld-pitting',
  about: 'Overlapping weld ripples with creeping oxide and undercut pores along their crown.',
  params: { coat: 0, salt: 1, breadth: 0.15, ripples: 16, count: 9, bore: 0.052, scatter: 0.4,
    front: 0, open: 1, crust: 1.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.012 * sin(8.0*x + p_salt) - 0.005 * sin(19.0*x - p_salt);
  float w = p_breadth;
  float h = y / w;
  float noise = vnoise(vec2(x, y) * 45.0 + vec2(p_salt, 0.0));
  float grain = hash21(floor(vec2(x, y) * 120.0) + p_salt);
  float cap = length(vec2(max(0.0, abs(x) - 0.765), y));
  if (p_coat < 0.5) {
    // Each pool freezes on top of the previous one, leaving a curved line and a polished shoulder.
    float phase = (x + 0.86) * p_ripples / 1.72 + 0.76*h*h + 0.17*sin(17.0*x + p_salt);
    float ripple = 0.5 + 0.5*cos(6.283185*phase);
    float ridge = 0.5 + 0.5*sin(6.283185*phase);
    float edge = cap - w * p_open * (1.03 + 0.035*ripple + 0.1*noise);
    float crown = 1.0 - smoothstep(0.48, 0.94, cap/w);
    vec3 steel = mix(c1, c0, 0.17 + 0.66*crown);
    steel *= (0.52 + 0.23*ridge + 0.16*h + 0.1*grain);
    float shine = 1.0 - smoothstep(0.04, 0.29, abs(h - 0.48 + 0.16*ripple));
    steel = mix(steel, c2, 0.47*shine + 0.24*pow(ripple, 4.0)*crown);
    float toe = smoothstep(0.82,0.93,cap/w - 0.08*ripple);
    steel = mix(steel, c1*(0.22 + 0.32*noise), toe);
    return vec4(inked(steel, edge*3.5), fillw(edge, 0.09)*step(0.001,p_open));
  }
  // A cell contains one primary cavity and a smaller delayed pore on its flank.
  float pitch = 1.6 / p_count;
  float cell = clamp(floor((x + 0.8)/pitch), 0.0, p_count - 1.0);
  float a = hash21(vec2(cell, p_salt));
  float b = hash21(vec2(p_salt, cell + 17.0));
  float cx = -0.8 + (cell + 0.5 + 0.25*(b-0.5))*pitch;
  vec2 q = vec2(x - cx, y - (2.0*a - 1.0)*w*p_scatter*p_open);
  float boundary = cap - w*p_open;
  float age = p_front - (cell + 0.28*b)/max(1.0,p_count-1.0);
  float r = min(p_bore, min(0.32*pitch, w*0.53)) * (0.72 + 0.45*b);
  float wet = smoothstep(-0.10, 0.13, age) * p_open;
  float grow = smoothstep(0.0, 0.13, age) * p_open;
  float nick = (noise - 0.5)*0.35 + (grain - 0.5)*0.12;
  float d = length(q*vec2(1.0, 1.12)) - r*grow*(1.0 + nick);
  vec2 flank = q - vec2(0.76, sign(0.5-a)*1.42)*r;
  float pore = length(flank) - 0.36*r*smoothstep(0.06, 0.24, age)*p_open;
  if (p_coat < 1.5) {
    float spread = max(1.0, r*p_crust/(0.42*pitch));
    float stain = length(q*vec2(spread,0.82)) - r*wet*(p_crust + 1.8*nick);
    stain = min(stain, length(flank) - r*wet*(0.54 + 0.55*noise));
    stain = max(boundary, max(stain, abs(x + 0.8 - (cell + 0.5)*pitch) - 0.48*pitch));
    float scab = smoothstep(0.35,0.77,noise*0.68 + grain*0.32);
    vec3 oxide = mix(c1, c0, 0.18 + 0.74*scab)*(0.36 + 0.46*grain);
    oxide = mix(oxide, c2, 0.48*smoothstep(-0.018, 0.0, stain)*noise);
    return vec4(inked(oxide, stain*5.0), fillw(stain, 0.032)*step(0.001,wet));
  }
  // The upper wall is in shadow; only the bottom bevel catches light.
  float wall = min(d, pore);
  float lip = max(boundary, wall - 0.009*grow);
  float bevel = smoothstep(-0.012, 0.003, wall);
  float glint = smoothstep(-0.2, 0.8, -q.y/max(r,0.001));
  vec3 pit = mix(c1*0.055, mix(c0*0.28,c2,glint), bevel);
  return vec4(inked(pit, lip*8.0), fillw(lip,0.018)*step(0.001,grow));
}`,
});
