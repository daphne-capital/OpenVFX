import { defineShape } from '../core/define.ts';

export const mossCarpet = defineShape({
  name: 'moss-carpet',
  about: 'A creeping bank of leafy cushions with a luminous growing margin and optional cut stone channels.',
  params: { front: 0.4, texture: 8, ragged: 0.2, cut: 0, band: 0.08, layer: 0, shine: 1, palette: 0 },
  glsl: `
float mossBar(vec2 v, vec2 span) {
  return length(max(abs(v) - span, vec2(0.0)));
}
float mossCarving(vec2 v) {
  if (p_cut < 1.5) {
    vec2 q = abs(v);
    float rings = abs(length(v) - 0.54);
    float diamond = abs(q.x + q.y - 0.34) * 0.707;
    return min(min(rings, diamond), mossBar(q - vec2(0.52, 0.0), vec2(0.25, 0.0)));
  }
  // Two stone numerals, 2 and 8. The horizontal strokes are shared.
  vec2 q = v - vec2(v.x < 0.0 ? -0.39 : 0.39, 0.0);
  float bars = mossBar(vec2(q.x, min(abs(q.y), abs(abs(q.y)-0.47))), vec2(0.22,0.0));
  float sides = mossBar(vec2(abs(q.x)-0.22, q.y), vec2(0.0, 0.47));
  if (v.x < 0.0) {
    sides = min(mossBar(q-vec2(0.22,0.235),vec2(0.0,0.235)),
                mossBar(q+vec2(0.22,0.235),vec2(0.0,0.235)));
  }
  return min(bars,sides);
}
vec4 shape(vec2 uv) {
  vec2 seed = vec2(13.4, 31.7) * PLAY;
  vec2 v = uv * vec2(1.0,1.15);
  float hill = vnoise(v*4.2 + seed);
  float grain = vnoise(v*32.0 - seed);
  float cut = mossCarving(uv);
  float rag = p_ragged*(hill-0.5) + 0.044*(grain-0.5);
  float reach = length(v) + rag;
  float edge = reach - min(0.74,p_front);
  if (p_cut > 0.5) {
    reach = 0.47 + uv.x*0.52 + uv.y*0.16 + rag*0.42;
    edge = max(reach-p_front,cut-0.084+0.028*(grain-0.5));
  }
  if (p_layer < 0.5) {
    float slab = edge - 0.034;
    if (p_cut > 0.5) {
      slab = mossBar(uv,vec2(0.76,0.60))-0.134 + 0.038*(grain-0.5);
    }
    vec3 stone = mix(c0,c1,hill*0.53) * (0.38+0.25*grain);
    if (p_cut > 0.5) {
      stone *= 1.0+0.7*fillw(cut-0.134,0.05)-1.35*fillw(cut-0.11,0.05);
    }
    return vec4(inked(stone,slab*2.0), fillw(slab,0.12));
  }
  if (p_layer > 1.5) {
    float rim = max(edge, abs(reach-p_front)-p_band);
    if (EDGE > 0.2) {
      float energy = halo(max(rim,0.0),0.132)*(0.38+0.62*grain);
      return vec4(mix(c0,c1,0.14),energy*p_shine);
    }
    return vec4(mix(c0,c1,0.42),fillw(rim+0.008,0.05));
  }
  // Stagger and warp the cushions slightly, keeping them rooted as the edge moves.
  vec2 grid = rot2(0.54)*v*p_texture + seed + vec2(hill,vnoise(v*4.5-seed))*1.25;
  grid.x += 0.5*mod(floor(grid.y),2.0);
  vec2 f = fract(grid)-0.5;
  float r = hash21(floor(grid));
  f += (vec2(r,fract(r*17.0))-0.5)*0.21;
  float tuft = length(f)-0.42-0.27*(r-0.5)+0.14*(grain-0.5);
  edge += clamp(tuft,-0.2,0.16)/p_texture;
  float top = fillw(tuft,0.11);
  float light = clamp(0.42+f.y*0.63+grain*0.52-r*0.24+hill*0.16,0.0,1.0);
  vec3 bed = mix(c0,c1,0.38)*(0.17+0.35*hill);
  vec3 leaf = mix(c0,c2,0.36*r)*(0.25+0.81*light);
  if (p_palette > 0.5) {
    bed = c1*(0.66+0.34*hill);
    leaf = mix(c0,c2,step(0.60,r))*(0.63+0.37*light);
  }
  vec3 rgb = mix(bed,leaf,top);
  vec2 sprig = rot2(r*6.28)*f;
  sprig.x = abs(sprig.x);
  float blade = length((sprig-vec2(0.19,0.0))*vec2(0.56,1.4))-0.094;
  rgb = mix(rgb,mix(c0,c2,0.41),fillw(blade,0.13)*step(0.36,r));
  return vec4(inked(rgb,edge*3.0),fillw(edge,0.12));
}`,
});
