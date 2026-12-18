import { defineShape } from '../core/define.ts';

// Adjacent panels use one coordinate system, in fractions of the hull span and height.
const surface = `
  float x = uv.x;
  float t = p_phase;
  float ripple = 0.035*sin(13.0*x+t) + 0.018*sin(23.0*x-2.0*t+1.7);
  float y = h - p_swell*ripple;`;
const flank = `
  float deck = 0.51 + 0.19*x*x + 0.1*x;
  float bow = 0.61 + 0.48*h - 0.15*h*h;
  float stern = -0.67 - 0.16*h;
  float hull = max(max(stern-x,x-bow),max(h-deck,-y));`;
const columns = `
  float column = x*p_count + 0.19*sin(5.0*x+t) + 0.13*sin(13.0*abs(y)-2.0*t+8.0*x);
  float hue = smoothstep(0.22,0.79,0.5+0.5*sin(2.9*column));`;

export const skiffSide = defineShape({
  name: 'skiff-side',
  about: 'Raked bow, sheer stripe and a row of inset portholes.',
  params: { phase: 0, swell: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.36+uv.y*0.48;
  ${surface}
  ${flank}
  float rail = deck-h;
  vec3 paint = c0*(0.62+0.6*h);
  paint = mix(paint,c1,0.42*fillw(rail-0.14,0.1));
  paint = mix(paint,c2,fillw(rail-0.045,0.05));
  paint = mix(paint,c1,fillw(abs(rail-0.115)-0.013,0.03));
  vec2 glass = vec2((mod(x+0.57,0.21)-0.105)*ASPECT*0.48,rail-0.228);
  float port = max(length(glass)-0.068,abs(x+0.045)-0.52);
  paint = mix(paint,c2,fillw(port,0.06));
  paint = mix(paint,c0*0.24,fillw(port+0.018,0.04));
  paint = mix(paint,c1,fillw(max(port,length(glass-vec2(-0.014,0.019))-0.017),0.02));
  return vec4(inked(paint,hull*1.8),fillw(hull,0.16));
}`,
});

export const hullLight = defineShape({
  name: 'hull-light',
  about: 'Colored arches thrown onto the paint by the passing waves.',
  params: { phase: 0, count: 5, swell: 1, reach: 0.45, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = 0.18+uv.y*0.31;
  ${surface}
  ${flank}
  ${columns}
  float rise = y/p_reach;
  float fold = sin(column*6.2831853+t+7.0*y);
  float sheet = 0.69 + 0.2*sin(3.6*column-t) + 0.14*fold;
  float lace = abs(sin(5.3*rise+1.25*fold+sin(3.9*column-t))+0.48*fold);
  float ceiling = deck - 0.3 - 0.055*(1.0+sin(4.8*column+t+fold));
  float edge = max(max(hull+0.014,h-ceiling), (rise-sheet)*0.19);
  float band = lace - p_shine*(0.75-0.34*rise);
  float d = max(edge,min(band*0.055,(rise-0.46*sheet)*0.2));
  vec3 light = mix(c0,c1,hue);
  light = mix(light,c2,0.81*fillw(0.08*(lace-0.105*p_shine),0.014));
  float glow = EDGE*0.4*halo(max(d,0.0),0.055)*fillw(edge,0.03);
  return vec4(light,max(fillw(d,0.025),glow));
}`,
});

export const skiffWater = defineShape({
  name: 'skiff-water',
  about: 'Broken water reflections with glints along the wave crests.',
  params: { phase: 0, count: 5, swell: 1, spread: 1, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = -0.38+uv.y*0.53;
  ${surface}
  ${columns}
  float depth = -y/p_spread;
  float row = depth*8.0 + 0.22*sin(11.0*x+t+6.0*depth) + 0.15*sin(22.0*x-2.0*t+7.0*depth);
  float ridges = abs(fract(row+0.5)-0.5);
  float wobble = sin(17.0*x+2.7*floor(row+0.5)+t) + 0.48*cos(31.0*x-t+row);
  float shore = max(y-0.018,abs(x+0.025)-0.88+0.48*depth+0.05*wobble);
  float pool = max(shore,depth-0.61+0.085*wobble);
  float gap = ridges - (0.47-0.46*depth+0.16*wobble);
  float crest = max(abs(ridges-0.12)-0.095*p_shine,0.42-wobble);
  float rim = max(abs(y)-0.025*p_shine,abs(x+0.03)-0.75+0.08*wobble);
  float glint = min(rim,max(pool,crest*0.11));
  vec3 water = mix(c1,c0,0.24+0.5*hue);
  water = mix(water,c2,0.9*hue)*(0.92-0.57*depth+0.1*wobble);
  water = mix(water,c0*1.32,fillw(glint,0.019));
  return vec4(water,fillw(min(glint,max(pool,gap*0.11)),0.033));
}`,
});
