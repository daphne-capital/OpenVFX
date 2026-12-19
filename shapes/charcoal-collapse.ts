import { defineShape } from '../core/define.ts';

/** The opposing ends of a broken stick share a cut traced in stick-local coordinates. */
export const charcoal = defineShape({
  name: 'charcoal-splinter',
  about: 'A fluted length of charcoal with a jagged cross break and bright seams under its crust.',
  params: { side: 1, grain: 0, heat: 0.5, tint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = uv.y * p_side;
    float seed = p_grain;
    float cut = 0.12 * sin(6.0*x+seed) + 0.055 * sin(13.0*x-seed) - 0.07*x;
    float split = (y + 0.77 - p_side * cut);
    float tip = 0.80 - y - 0.08*x*sin(seed) + 0.05 * sin(7.0*x + seed) - 0.08*abs(x);
    float g = vnoise(vec2(x*9.0+seed, y*2.8+seed));
    float rim = abs(x + 0.07*(g-0.5)) - 0.78 + 0.065*sin(y*11.0+seed) + 0.06*g;
    float d = max(rim, -min(split,tip)*2.6);
    float groove = x + 0.075*sin(5.0*y + seed) + 0.09*(g-0.5);
    float vein = abs(fract(groove*2.25 + seed)-0.5);
    float fissure = (1.0-smoothstep(0.018,0.085,vein)) * smoothstep(0.38,0.68,g);
    float flecks = vnoise(vec2(x*13.0+seed, y*16.0));
    float plane = smoothstep(-0.52,-0.46,groove) - smoothstep(0.25,0.33,groove);
    vec3 bark = mix(c1, c0, 0.13 + 0.45*plane + 0.2*g);
    float grey = (bark.r + bark.g + bark.b) / 3.0;
    vec3 charred = mix(vec3(grey),bark,0.28 + p_tint*0.72);
    vec3 col = charred * (0.15 + 0.26*g + 0.14*plane + 0.13*flecks + 0.32*p_tint);
    float edge = 1.0-smoothstep(0.05,0.23,min(split,tip));
    float ridge = (1.0-smoothstep(0.02,0.12,abs(groove+0.52))) * (0.3+0.6*g);
    float curl = (1.0-smoothstep(0.035,0.17,abs(groove-0.32))) * (0.28+0.57*g);
    col = mix(col, c0, ridge);
    col = mix(col, c2, curl*(0.55+0.45*p_heat));
    col = mix(col, mix(c1,c2,0.55+0.45*flecks), edge*(0.32+0.68*p_heat));
    col = mix(col, c2, fissure * p_heat);
    return vec4(inked(col,d),fillw(d,0.35));
  }`,
});
