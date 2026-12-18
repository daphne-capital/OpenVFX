import { defineShape } from '../core/index.ts';

// All the fittings are in lamp coordinates, with the wick just below the origin.
export const lanternCase = defineShape({
  name: 'lantern-case',
  about: 'A vented metal lantern with a bail handle, curved guards and a footed oil tank.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x), y = uv.y;
    float loop = abs(length(vec2(x, y - 0.724)) - 0.218) - 0.022;
    float neck = max(x - 0.143, abs(y - 0.57) - 0.11);
    float cap = max(x - 0.188, abs(y - 0.664) - 0.03);
    float roof = max(x - 0.39 + 1.42 * (y - 0.396), abs(y - 0.467) - 0.071);
    float brim = max(x - 0.435, abs(y - 0.385) - 0.037);
    float rail = max(abs(x - 0.41 + 0.39*y*y) - 0.033, abs(y) - 0.48);
    float wire = max(abs(x - abs(y + 0.036)*0.81) - max(0.013, 0.42*PIXEL), abs(y + 0.036) - 0.39);
    float pan = max(x - 0.385, abs(y + 0.447) - 0.046);
    float tank = length(vec2(x, (y + 0.576)*2.25)) - 0.375;
    float foot = max(x - 0.405, abs(y + 0.721) - 0.04);
    float post = max(x - 0.093, abs(y + 0.332) - 0.09);
    float wick = max(x - 0.14, abs(y + 0.253) - 0.027);
    float shell = min(min(min(loop, neck), min(cap, roof)), min(min(brim, rail), min(pan, min(tank, foot))));
    float d = min(shell, min(wire, min(wick, post)));
    float edge = min(min(abs(y - 0.403), abs(y + 0.43)), min(abs(y + 0.702), abs(y - 0.673)));
    float trim = fillw(edge - 0.01, 0.03);
    float bevel = 1.0 - smoothstep(0.0, 0.057, abs(uv.x + 0.128 + 0.07*y));
    float rim = 1.0 - smoothstep(0.0, 0.024, abs(x - 0.393 + 0.39*y*y));
    vec3 metal = mix(c1, c0, 0.22 + 0.18*p_heat) * (0.34 + 0.35*bevel);
    metal = mix(metal, c2 * 0.78, 0.5*bevel + 0.32*rim);
    metal = mix(metal, c0, trim * (0.48 + 0.42*p_heat));
    float vents = max(min(x, abs(x - 0.087)) - 0.017, abs(y - 0.589) - 0.031);
    metal = mix(metal, c0 * (0.3 + 0.7*p_heat), fillw(vents, 0.05));
    metal = mix(metal, c0 * 0.19, fillw(wire, 0.035));
    return vec4(inked(metal, d*2.8), fillw(d, 0.09));
  }`,
});

export const lanternGlass = defineShape({
  name: 'lantern-glass',
  about: 'Gold spreading up a curved glass chimney from a hot wick.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y + 0.023;
    float w = 0.324 - 0.41*y*y;
    float d = max(abs(uv.x) - w, abs(y) - 0.405);
    float hot = smoothstep(0.0, 0.6, p_heat - 0.45*y);
    float lens = 1.0 - smoothstep(0.0, 0.4, length(vec2(uv.x, (y + 0.11)*0.64)));
    float shine = fillw(abs(uv.x + w*0.76) - 0.014, 0.045) * smoothstep(-0.24, 0.22, y);
    vec3 glass = mix(c1 * 0.36, c0, hot * (0.57 + 0.43*lens));
    glass = mix(glass, c2, hot*lens*0.68 + 0.38*shine);
    return vec4(inked(glass, d), fillw(d, 0.3));
  }`,
});

export const lanternFire = defineShape({
  name: 'lantern-fire',
  about: 'A tapered tongue of fire with a hot inner teardrop.',
  params: { height: 0.5, bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = (uv.y + 0.245) / max(0.001, p_height);
    float x = uv.x - p_bend*h*h;
    float bulb = sqrt(max(0.0, h*(1.0-h)));
    float d = max(abs(x) - 0.72*p_height*bulb*(1.0-h), max(-h, h-1.0)*p_height);
    float heart = length(vec2(x, (h-0.22)*p_height*0.53)) - 0.085*p_height;
    vec3 fire = mix(c0, c1, fillw(heart, 0.06));
    return vec4(mix(fire, c2*0.62, smoothstep(-0.029, -0.007, d)), fillw(d, 0.09));
  }`,
});

export const lanternCast = defineShape({
  name: 'lantern-cast',
  about: 'Round cast of light with a soft aureole and a scalloped fringe of rays.',
  params: { border: 0.02, rays: 12, turn: 0, heat: 1, tint: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + p_turn;
    float lobe = pow(0.5 + 0.5*cos(a*p_rays), 5.0);
    float circle = smoothstep(0.03, 0.13, p_border);
    float edge = 0.79 + 0.125*lobe*(1.0 - circle);
    float band = stroke(r-0.762, 0.46*p_border) * circle;
    float falloff = 1.0 - smoothstep(0.13, edge, r);
    float pool = 1.0 - smoothstep(0.65, 0.78, r);
    float light = mix(falloff, pool, p_border*6.0);
    float feather = EDGE < 0.2 ? 0.008 : 0.113;
    vec3 spectrum = mix(c0, c2, smoothstep(0.31-feather, 0.31+feather, r));
    spectrum = mix(spectrum, c1, smoothstep(0.49-feather, 0.49+feather, r));
    vec3 tint = mix(c0, spectrum, p_tint);
    float alpha = (0.45 + 0.55*p_heat)*max(light, band*min(1.0, 10.0*p_border));
    if (EDGE < 0.2) {
      float fan = fillw(r - (0.66 + 0.045*lobe*(1.0-circle)), 0.24);
      tint *= 0.84 + 0.16*fillw(r-0.53, 0.25);
      tint = mix(tint, c0, band);
      alpha = max(fan, band);
    }
    return vec4(tint, alpha);
  }`,
});
