import { defineShape } from '../core/define.ts';

export const dewGate = defineShape({
  name: 'dew-gate',
  about: 'Five bevelled iron pickets with spearheads, collars and two riveted straps.',
  params: { pitch: 0.35, gauge: 0.06, taper: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float column = clamp(floor(uv.x / p_pitch + 0.5), -2.0, 2.0);
    float x = uv.x - column * p_pitch;
    float y = uv.y;
    float w = p_gauge * p_taper;
    float top = 0.68 - 0.042 * abs(column);
    float shaft = max(abs(x) - w, max(y - top, -0.87 - y));
    float h = y - top;
    float spear = max(abs(x) - w * 1.68 * (1.0 - max((h-0.06)/0.19, -h/0.09)), -h - 0.02);
    float neck = max(abs(x) - w * 1.36, abs(h + 0.044) - 0.021 * p_taper);
    float iron = min(shaft, min(spear, neck));
    float bandY = abs(y + 0.065) - 0.477;
    float strap = max(abs(bandY) - w * 0.82, abs(uv.x) - (2.0*p_pitch + 0.16));
    float d = min(iron, strap);
    float face = x / max(w, 0.001);
    float ridge = smoothstep(-0.9,-0.66,face) * (1.0-smoothstep(-0.65,-0.42,face));
    float light = 0.2 + 0.2 * (1.0-smoothstep(-0.9,0.8,face)) + 0.41*ridge;
    if (spear < shaft) light = x < 0.0 ? 0.62 : 0.22;
    if (neck < shaft) light = h > -0.04 ? 0.7 : 0.28;
    vec3 metal = mix(c0, c1, 0.26 + 0.38*ridge) * (light + 0.2);
    if (strap < 0.0) {
      float v = bandY / max(w,0.001);
      metal = mix(c0,c2,0.78) * (0.51 + 0.32*smoothstep(-0.6,0.64,v));
      metal += c1 * 0.34 * fillw(abs(v - 0.53)-0.12, 0.02);
      float rivet = length(vec2(x,bandY)) - w*0.46;
      metal = mix(metal, mix(c0,c2,0.45) * (0.22 + 0.65*smoothstep(-0.02,0.02,bandY-x)), fillw(rivet,0.04));
    }
    return vec4(inked(metal, d*3.2),fillw(d,0.09));
  }`,
});

export const pinnedDew = defineShape({
  name: 'pinned-dew',
  about: 'A domed bead with a dark contact rim, an inverted reflection and a pair of sky highlights.',
  params: { gloss: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.85;
    q.x *= 1.0 + 0.105*q.y;
    float r = length(q);
    float d = (r-1.0)*0.85;
    float pool = 1.0-smoothstep(0.47,0.84,length(q-vec2(0.13,-0.44)));
    vec3 water = mix(c1*0.45,c0,0.17 + 0.83*pool);
    float arc = abs(length(q-vec2(-0.08,0.20))-0.92);
    water = mix(water,c2,0.88*fillw(arc-0.08,0.16)*smoothstep(0.07,0.54,-q.y));
    water = mix(water,c1*0.19,smoothstep(0.82,0.98,r));
    vec2 spot = (q-vec2(-0.31,0.39));
    float shine = length(vec2(spot.x+spot.y, (spot.y-spot.x)*1.48)) - 0.47*p_gloss;
    float small = length(q-vec2(0.12,0.56)) - 0.10*p_gloss;
    water = mix(water,c2,fillw(min(shine,small),0.24));
    return vec4(inked(water,d),fillw(d,0.5));
  }`,
});
