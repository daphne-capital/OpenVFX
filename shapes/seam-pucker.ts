import { defineShape } from '../core/define.ts';

// One material coordinate for the selvedge, creases and needle holes. The cloth
// contracts most at the stitch line, so the folds splay towards the free edges.
export const seamPucker = defineShape({
  name: 'seam-pucker',
  about: 'A running stitch gathering a piece of woven cloth into uneven folds.',
  params: { layer: 0, phase: 0, pull: 0, tension: 0.25, rows: 8, depth: 0.7, gauge: 0.038, bow: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float seam = p_bow * (0.35 - 1.65*x*x) + 0.025*sin(6.0*x+p_phase);
    float y = uv.y - seam;
    float h = abs(y);
    float tug = smoothstep(-0.38, 0.38, p_pull - x);
    float take = p_tension * tug;
    float span = 0.86 * (1.0 - take * (1.0 - 0.69 * smoothstep(0.0,0.7,h)));
    float along = x / span;
    float needle = (along + 1.0) * 0.5 * p_rows;
    float sway = sin(3.4*needle + p_phase) * 0.07 + sin(1.5*needle-p_phase) * 0.09;
    float cell = needle + sway + y * (0.36*sin(2.1*needle+p_phase) + 0.18);
    float wave = 6.2831853 * cell;
    float ridge = cos(wave);
    float edge = 0.64 + 0.055*sin(4.0*along+p_phase+y) + 0.032*sin(9.0*along-2.0*y)
               + tug * (0.037*cos(6.2831853*(needle + 0.12*y)) + 0.025*sin(3.2*needle+y)) + 0.005*sin(96.0*along);
    float across = h - edge;
    float end = abs(x) - span + 0.028*sin(8.0*y + p_phase) + 0.01*sin(43.0*y + along);
    float border = max(across,end);
    float stretch = 0.5 + 0.5*sin(2.7*needle+p_phase+2.0*y);
    float depth = p_depth * (0.62+0.38*stretch);
    float lift = (0.12 + 0.88*tug) * (1.0-smoothstep(0.0,depth,h));
    float flank = sin(wave + 0.7*ridge);
    float relief = flank*lift;
    if (p_layer < 0.5) {
      float warp = sin(154.0*along + 1.8*y);
      float weft = sin(106.0*y + 3.5*relief);
      float weave = 0.045*warp + 0.055*weft + 0.028*weft*warp;
      float shade = 0.31 + 0.11*y + weave + 0.13*sin(6.0*along+y+p_phase) - 0.25*relief;
      vec3 cloth = mix(c0,c1,clamp(shade,0.0,1.0));
      cloth *= 0.91 + 0.16*relief - 0.23*lift*(1.0-ridge);
      float selvedge = 1.0-smoothstep(0.012,0.026,abs(across+0.073));
      cloth = mix(cloth,c2,0.72*selvedge);
      cloth *= 0.68 + 0.32*smoothstep(0.0,0.05,abs(across+0.105));
      return vec4(inked(cloth,border), fillw(border,0.23));
    }
    if (p_layer < 1.5) {
      float cut = abs(fract(cell+0.5)-0.5);
      float crease = (cut - 0.38*lift)*1.65/p_rows;
      float d = max(max(crease,h-depth),border+0.023);
      vec3 fold = mix(c1*0.46,c0,smoothstep(-0.65,0.42,flank));
      fold = mix(fold,c2,smoothstep(0.52,1.0,flank)*0.85);
      return vec4(fold,fillw(d,0.055)*smoothstep(0.0,0.12,lift));
    }
    float pitch = 2.0*span / p_rows;
    float s = fract(needle)-0.5;
    float local = abs(s)*pitch;
    float thick = max(min(p_gauge,0.20*pitch),PIXEL*0.48);
    float line = y - (0.028+0.012*tug)*sin(3.14159*(s+0.5)) - 0.016*sin(4.0*needle+p_phase);
    vec2 tip = vec2(max(0.0,local-0.258*pitch),line*0.62);
    float thread = length(tip)-thick*0.62;
    float hole = length(vec2(local-0.265*pitch,line*0.60))-thick*0.92;
    float d = max(min(hole,thread-0.009),abs(x)-span+0.015);
    vec3 yarn = mix(c0,c2,0.72*smoothstep(-thick,thick,line));
    yarn = mix(c1*0.32,yarn,fillw(thread,0.03));
    return vec4(yarn,fillw(d,0.04));
  }`,
});
