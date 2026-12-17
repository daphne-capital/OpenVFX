import { defineShape } from '../core/index.ts';

export const mossSlate = defineShape({
  name: 'moss-slate',
  about: 'Broken flagstone with a chipped arris, strata and a sunlit bevel.',
  params: { grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0.0, 0.055);
    vec2 p = q + vec2(PLAY * 4.0, 0.0);
    float grain = vnoise(p*32.0);
    float band = vnoise(p*vec2(4.0,14.0) + q.x*3.0);
    float chip = 0.074*(vnoise(p*11.0)-0.5) + 0.042*(grain-0.5);
    float d = max(max(abs(q.x+q.y*0.08)-0.88,abs(q.y-q.x*0.09)-0.57),
                  max(abs(q.x*0.63+q.y*0.81)-0.796,abs(q.x*0.74-q.y*0.68)-0.848)) + chip;
    float bevel = d + 0.077 - 0.055*q.y + 0.016*band;
    float shine = 0.54 + 0.22*q.y + 0.14*(band-0.5) + 0.13*step(0.66,grain);
    vec3 mineral = mix(c0,c1,shine*(0.38+0.62*p_grain));
    float grey = (mineral.r + mineral.g + mineral.b) / 3.0;
    mineral = mix(mineral,vec3(grey),p_grain);
    float facet = 0.61 + 0.12*step(0.5,band) + 0.16*step(0.71,band) + 0.08*grain;
    vec3 rock = mineral * mix(q.y>0.0 ? 1.04 : 0.35, facet, fillw(bevel,0.08));
    rock *= 1.0-0.23*step(0.82,vnoise(p*64.0));
    return vec4(inked(rock,d),fillw(d,0.18));
  }`,
});

// Both sides of a break follow the same bed, even when a game hides the rock.
const seams = `float bed(float x) {
    return 0.19*x + 0.054*sin(11.0*x) + 0.027*sin(24.0*x+0.8) - 0.035;
  }
  float joint(vec2 q) {
    float cut = max(abs(q.y-bed(q.x))*0.8, abs(q.x)-0.821);
    float upper = abs(q.x+0.29+0.61*(q.y-bed(-0.29))+0.037*sin(q.y*29.0));
    float lower = abs(q.x-0.28+0.52*(q.y-bed(0.28))+0.043*sin(q.y*25.0));
    float fork = min(max(upper,max(bed(-0.29)-q.y,q.y-0.372)),
                     max(lower,max(q.y-bed(0.28),-q.y-0.467)));
    return min(cut, fork*0.94);
  }`;

export const slateFracture = defineShape({
  name: 'slate-fracture',
  about: 'A jagged seam runs through two cross joints, catching light on the lower lip.',
  params: { reach: 1, gap: 0.03 },
  glsl: `${seams}
  vec4 shape(vec2 uv) {
    vec2 q = uv + (vnoise(uv*46.0+PLAY)-0.5)*0.022;
    float width = p_gap*(1.0-0.65*length(q))*(0.7+0.62*vnoise(q*18.0));
    float face = joint(q)-width;
    float lip = joint(q+vec2(0.009,0.015))-width-0.006;
    float d = max(min(lip,face),length(q*vec2(1.0,1.17))-p_reach);
    return vec4(mix(c1*0.83,c0*0.16,fillw(face,0.04)),fillw(d,0.04));
  }`,
});

export const mossBanks = defineShape({
  name: 'moss-banks',
  about: 'Seeded velvety cushions part along the break or run together to knit it shut.',
  params: { reach: 1, cushion: 0.16, opening: 0.04, tuft: 26, split: 1 },
  glsl: `${seams}
  vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(2.7*PLAY,0.0);
    float clump = vnoise(q*8.0);
    float fuzz = vnoise(q*p_tuft);
    float tip = vnoise(q*p_tuft*2.7);
    float profile = p_cushion*(0.59+0.62*clump+0.28*(fuzz-0.5));
    float ridge = joint(uv);
    float rim = max(ridge-profile,max(length(uv*vec2(1.0,1.22))-p_reach,
                    max(abs(uv.x)-0.782,abs(uv.y+0.045)-0.451)));
    float tear = min(p_opening-ridge, p_split-length(uv*vec2(1.0,1.17)));
    float d = max(rim,tear) + (0.5-fuzz)*0.049 + (0.5-tip)*0.021;
    float lightness = smoothstep(0.0,0.086,-d) * 0.55 + 0.26*clump + 0.23*fuzz;
    vec3 moss = mix(c0*0.31,c0,lightness);
    moss = mix(moss,c1,0.74*smoothstep(0.32,0.69,fuzz)*lightness);
    moss = mix(moss,c2,step(0.76,tip)*0.52*lightness);
    return vec4(inked(moss,d*3.8),fillw(d,0.047));
  }`,
});

export const mossScroll = defineShape({
  name: 'moss-scroll',
  about: 'An unfurling strip of moss with a toothed edge and a narrow bright fold.',
  params: { baseX: 0, baseY: 0, radius: 0.16, hand: 1, roll: 1, turn: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 root = vec2(p_baseX,p_baseY);
    vec2 v = (uv-root)*vec2(p_hand,p_turn)/p_radius;
    v.y -= 1.0;
    float a = atan(v.x,-v.y) + 0.12;
    float r = length(v);
    float d = 4.0;
    float face = 0.0;
    for(int i=0; i<3; i++) {
      float t = a + float(i)*6.2831853;
      float mid = 1.0-0.093*t;
      float offset = r-mid;
      float w = 0.28-0.014*t+0.039*sin(19.0*t);
      float strip = max(abs(offset)-w,max(-t,(t-p_roll*8.8)*max(mid,0.21)));
      if(strip<d) { d=strip; face=offset; }
    }
    vec3 leaf = mix(c0*0.16,c0*1.24,smoothstep(-0.08,0.07,face));
    leaf = mix(leaf,c1,0.68*smoothstep(0.08,0.23,face));
    leaf = mix(leaf,c2,0.52*fillw(abs(face-0.07)-0.035,0.06));
    float shade = fillw(d*p_radius,0.033);
    return vec4(mix(c0*0.14,inked(leaf,d*0.75),shade),fillw((d-0.058)*p_radius,0.03));
  }`,
});
