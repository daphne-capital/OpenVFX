import { defineShape } from '../core/define.ts';

// Both passes use the same grout coordinates. The light thins out in the joints
// and catches the bevel facing the lamp rather than crossing as a flat disc.
export const glazedTileLight = defineShape({
  name: 'glazed-tile-light',
  about: 'Glazed ceramic faces or the pool of light caught on their bevels.',
  params: { count: 6, joint: 0.032, shift: 0, power: 1, polish: 0.6, spill: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float pitch = 2.0 / p_count;
  vec2 grid = uv / pitch + vec2(0.5 + p_shift, 0.5);
  vec2 id = floor(grid);
  vec2 q = fract(grid) - 0.5;
  vec2 corner = abs(q) - vec2(0.445 - p_joint);
  float edge = length(max(corner, vec2(0.0))) + min(max(corner.x,corner.y),0.0) - 0.055;
  float face = fillw(edge * pitch, 0.05 * pitch);
  float bevel = smoothstep(-0.085, -0.01, edge);
  vec2 normal = normalize(sign(q) * smoothstep(vec2(0.34),vec2(0.48),abs(q)) + vec2(0.0001));
  float shine = max(0.0, dot(normal, normalize(-uv + vec2(0.001,0.01)))) * bevel;
  float tint = hash21(id + vec2(7.0,13.0));
  float r = length(uv * vec2(1.0,1.06));
  float nearLamp = exp(-4.2 * r * r / p_power);
  float rim = 1.0 - smoothstep(0.54,0.96,r);
  float tileRadius = length(id * pitch);
  float litTile = step(tileRadius,0.92 - 0.32 * pitch);
  if (p_spill < 0.5) {
    vec3 base = mix(c0,c1,0.14 + tint * 0.19 + nearLamp * 0.28);
    base *= 0.52 + 0.32 * nearLamp - 0.19 * bevel;
    vec3 tile = mix(base, c2, p_polish * shine * (0.35 + 0.52 * nearLamp));
    float cut = EDGE > 0.2 ? rim : litTile;
    return vec4(tile, face * cut);
  }
  float pool = nearLamp * p_power * rim;
  float gleam = exp(-28.0 * dot(uv,uv)) * p_power;
  vec3 colour = mix(c0,c1,smoothstep(0.07,0.84,pool));
  colour = mix(colour,c2,clamp(gleam + shine * p_polish * 0.62,0.0,1.0));
  float a = pool * (0.16 + 0.72 * face + p_polish * shine * 0.32);
  if (EDGE <= 0.2) {
    vec3 reflected = mix(c2,c0,0.14 + tint * 0.19 + nearLamp * 0.28);
    reflected *= 0.52 + 0.32 * nearLamp - 0.19 * bevel;
    reflected = mix(reflected,c1,p_polish * shine * (0.35 + 0.52 * nearLamp));
    colour = mix(reflected,mix(c0,c1,smoothstep(0.1,0.88,pool)),smoothstep(0.05,0.66,pool));
    a = face * litTile * step(tileRadius, 0.66);
  }
  return vec4(colour,clamp(a,0.0,1.0));
}`,
});

export const pendantBulb = defineShape({
  name: 'pendant-tile-bulb',
  about: 'A pearl glass bulb with a ribbed pendant socket and curved glass glint.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv * 2.0;
  float globe = length(v) - 0.86;
  float neck = max(abs(v.x) - 0.35 - 0.32 * (1.0-smoothstep(0.46,1.0,v.y)),abs(v.y-0.72)-0.43);
  float joint = max(0.18 - abs(globe-neck),0.0);
  float glass = min(globe,neck) - joint * joint / 0.72;
  float socket = max(abs(v.x)-0.41,abs(v.y-1.31)-0.29);
  float cap = max(abs(v.x)-0.27,abs(v.y-1.65)-0.1);
  float wire = max(abs(v.x)-0.067,abs(v.y-1.81)-0.16);
  float metal = min(min(socket,cap),wire);
  float d = min(glass,metal) * 0.5;
  float border = smoothstep(-0.21,0.0,glass);
  float glint = stroke((length(v)-0.69)*0.5,0.038) * smoothstep(0.44,0.65,-v.x) * smoothstep(-0.12,0.18,v.y);
  vec3 pearl = mix(c0,c1,clamp(0.32 + 0.48 * p_power - 0.42 * length(v) + 0.26 * border,0.0,1.0));
  pearl = mix(pearl,c1,glint);
  float rib = 0.5 + 0.5 * cos((v.y + 0.07 * v.x) * 40.0);
  vec3 brass = mix(c2,c0,(0.08 + 0.46 * rib) * (1.0 - smoothstep(0.04,0.44,abs(v.x+0.09))));
  vec3 col = mix(pearl,brass * 0.42,fillw(metal*0.5,0.06));
  col = mix(col, c2 * 0.48, 0.8 * smoothstep(-0.085,-0.01,glass) * step(glass,metal));
  return vec4(inked(col,d),fillw(d,0.13));
}`,
});

export const tileFilament = defineShape({
  name: 'tile-bulb-filament',
  about: 'A small scalloped incandescent wire with light diffusing through the glass.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float coil = max(abs(uv.y + 0.13 + 0.065 * cos(uv.x * 19.0)) - 0.044,x-0.48);
  float stem = max(abs(x - 0.44 + (uv.y + 0.14) * 0.38) - 0.031,abs(uv.y-0.18)-0.33);
  float d = min(coil,stem);
  float heat = halo(max(d,0.0),0.24*p_power);
  float line = fillw(d,0.07);
  float a = EDGE > 0.2 ? max(line,heat*0.72) : line;
  return vec4(mix(c0,c1,line),a);
}`,
});
