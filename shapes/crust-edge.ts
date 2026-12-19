import { defineShape } from '../core/define.ts';

// The pastry, singed lip and fire all use the same curved, pinched seam.
export const crustEdge = defineShape({
  name: 'crust-edge',
  about: 'Lattice pie wedge with a scalloped rim and a travelling front of small curling flames.',
  params: { layer: 0, seed: 0, arch: 0.2, thickness: 0.22, height: 0.4, count: 7,
    front: 0, retreat: 0, flutter: 0, char: 0.65, bath: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float a = abs(x);
  float cap = 0.83 - 0.5*p_thickness;
  float endX = clamp(x,-cap,cap);
  float scallop = cos(38.0*endX + p_seed*0.5);
  float lip = 0.025 - p_arch*endX*endX + 0.021*scallop + 0.009*sin(17.0*endX+p_seed);
  float h = uv.y - lip;
  float phase = (x+0.79)/1.58;
  float heat = (1.0-smoothstep(p_front-0.15,p_front+0.055,phase)) * smoothstep(p_retreat-0.06,p_retreat+0.19,phase);
  float reach = 0.80-a;
  float grain = vnoise(uv*31.0+vec2(p_seed,0.0));
  float ridge = h+p_thickness*0.5;
  float rim = length(vec2(x-endX,ridge))-p_thickness*0.5;
  if (p_layer < 0.5) {
    // A triangular cut face below the dome, with a thin bottom crust and a jam layer.
    float tip = abs(x+0.11*uv.y);
    float cut = -0.72 + 0.54*tip;
    float top = uv.y - cut;
    float face = max(max(-top-0.105,h+0.082),a-0.77-0.30*ridge);
    float d = min(rim,face);
    float gold = 0.70 + 0.23*grain;
    vec3 baked = c0*gold;
    vec3 filling = mix(c1,c2,0.16+0.28*grain);
    vec3 base = mix(filling*0.40,baked*0.65,1.0-smoothstep(-0.079,-0.063,top));
    vec2 weave = vec2(x*0.86+uv.y,x*0.86-uv.y)*4.2 + 0.045*sin(12.0*uv.yx+p_seed);
    vec2 bars = abs(fract(weave+0.5)-0.5);
    vec2 tile = floor(weave+0.5);
    float over = mod(tile.x+tile.y,2.0);
    float upper = mix(bars.x,bars.y,over);
    float lower = mix(bars.y,bars.x,over);
    float shade = smoothstep(0.15,0.30,upper);
    vec3 glaze = mix(filling*(0.45+0.48*grain),baked*(0.80-1.8*lower),1.0-smoothstep(0.14,0.18,lower));
    glaze = mix(baked*(1.23-2.65*upper),glaze*(0.55+0.45*shade),smoothstep(0.14,0.18,upper));
    base = mix(base,glaze,smoothstep(-0.009,0.009,top));
    float fold = clamp(0.5+ridge/p_thickness,0.0,1.0);
    float score = smoothstep(0.58,0.99,cos(38.0*x+0.5*p_seed+4.0*fold))*sin(3.14159*fold);
    float toasted = smoothstep(0.56,0.78,grain+0.10*scallop);
    vec3 puff = baked*(0.38+0.72*sin(2.51*fold)-0.32*score-0.25*toasted);
    puff += c0*0.25*smoothstep(0.90,1.0,sin(2.45*fold))*(1.0-score);
    float burn = p_char*smoothstep(0.30,0.86,fold+grain*0.32)*(1.0-smoothstep(p_front-0.18,p_front+0.03,phase));
    puff *= 1.0-burn;
    base = mix(base,puff,1.0-smoothstep(-0.01,0.0,rim));
    return vec4(inked(base,d*1.8),fillw(d,0.25));
  }
  if (p_layer < 1.5) {
    float line = max(abs(h+0.034+0.017*grain)-0.055*heat, -reach);
    vec3 coal = mix(c1,c0,grain);
    coal = mix(coal,c2,smoothstep(0.63,0.83,grain)*heat);
    return vec4(coal,fillw(line,0.09)*smoothstep(0.02,0.18,heat));
  }
  // Warp the cells more at their tips than at their roots. Neighbouring cells share a hot foot.
  float y = max(0.0,h)/p_height;
  float clock = p_flutter;
  float bend = y*(0.30*sin(6.0*y-1.3*clock+4.0*x)+0.22*sin(9.0*x+clock)-0.24);
  float cell = phase*p_count + bend + p_seed;
  float index = floor(cell);
  float r = hash21(vec2(index,p_seed));
  float fl = 0.68+0.18*sin(clock+index*4.0)+0.24*r;
  float crown = 1.0-abs(2.0*fract(cell)-1.0);
  float tongue = 0.17+fl*pow(crown,1.35);
  float rise = p_height*heat*smoothstep(0.0,0.10,reach)*tongue;
  float edge = max(max(h-rise,-h-0.036*heat),-reach);
  float inner = 1.0-smoothstep(0.36,0.54,(h+0.042)/(rise+0.061));
  vec3 fire = mix(c1,c0,inner);
  fire = mix(fire,c2,smoothstep(0.6,1.0,y+0.18*(1.0-crown)));
  float cover = fillw(edge,0.11);
  cover = max(cover,p_bath*heat*halo(max(edge,0.0),0.115));
  return vec4(inked(fire,edge*3.0),cover*smoothstep(0.02,0.14,heat));
}`,
});
