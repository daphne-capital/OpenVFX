import { defineShape } from '../core/define.ts';

// Work backwards from the blowing silhouette to the cloth's unstretched coordinates.
// The seam, cut and hanging warp threads then all travel with the same fold.
export const tornHem = defineShape({
  name: 'wind-torn-hem',
  about: 'A bound edge with split gussets, loose warp yarns and travelling folds.',
  params: { time: 0, seed: 0, cuts: 6, rip: 0.55, gust: 0.15, folds: 2.2, yarn: 0.16, trim: 0.1, part: 0, motion: 1 },
  glsl: `float fibreNoise(float n) {
  return hash21(vec2(n, p_seed));
}
float tornDepth(float x) {
  float cell = x*p_cuts;
  float i = floor(cell);
  float cut = fract(cell);
  float apex = 0.18 + 0.56*fibreNoise(i+7.0);
  float notch = max(0.0, 1.0-abs(cut-apex)/(0.07+0.21*fibreNoise(i+22.0)));
  float tooth = 1.0-abs(2.0*fract(cell*3.0)-1.0);
  float edge = mix(fibreNoise(i),fibreNoise(i+1.0),cut);
  float burr = vnoise(vec2(x*105.0,p_seed));
  float damage = p_rip*(0.47*edge+0.72*notch*(0.48+0.52*fibreNoise(i-9.0))+0.11*tooth+0.12*burr);
  float limit = 1.08-1.55*p_trim;
  return 1.16-min(damage,0.75*limit+0.18*damage);
}
vec4 shape(vec2 uv) {
  float down = 0.64-uv.y;
  float freeEnd = smoothstep(0.0,1.25,down);
  float t = p_time;
  float wave = t + 0.65*sin(t*0.5+p_seed);
  float sway = 0.52 + 0.34*sin(wave-3.0*down)+0.14*sin(t*1.5+uv.x*6.0);
  float x = (uv.x+0.82-p_gust*freeEnd*sway)/1.58;
  float f = x*p_folds*6.2831853 - wave + down*1.8 + p_seed;
  float roll = sin(f)+0.32*sin(2.0*f+0.7)+0.14*sin(3.0*f-0.4);
  float y = down + p_gust*freeEnd*(roll+0.26*sin(x*35.0-t*1.5)) + 0.018*sin(x*10.0);
  float side = 1.58*max(-x,x-1.0);
  float edge = tornDepth(x)-y;
  float d = max(side,max(-y,-edge));
  float light = 0.5+0.5*cos(f+0.42*sin(f*2.0));
  light = mix(0.48,light,(0.23+0.77*p_motion)*(0.34+0.66*smoothstep(0.0,0.7,y)));
  if (p_part < 0.5) {
    vec3 dye = mix(c1,c0,smoothstep(0.04,0.64,light));
    dye = mix(dye,c2,0.66*smoothstep(0.66,1.0,light));
    float rib = sin(x*470.0)*sin(y*197.0);
    dye *= 0.96+0.04*rib;
    float turn = (0.032+0.10*smoothstep(0.4,1.0,sin(f-1.2)))*(1.0+0.24*sin(x*78.0));
    dye = mix(dye,mix(c2,c1,0.28),0.85*fillw(edge-turn,0.07));
    return vec4(inked(dye,d),fillw(d,0.24));
  }
  if (p_part < 1.5) {
    float hem = y-p_trim;
    float dash = abs(fract(x*25.0+0.3)-0.5)-0.31;
    float stitch = max(abs(hem)-0.019,dash*0.06);
    float piping = abs(y-1.55*p_trim)-0.023;
    return vec4(mix(c0,c1,fillw(stitch,0.025)),fillw(max(d,min(stitch,piping)),0.025));
  }
  float n = p_cuts*5.0;
  float j = floor(x*n);
  float root = (j+0.25+0.29*fibreNoise(j-4.0))/n;
  float h = y-tornDepth(root);
  float len = p_yarn*(0.24+0.76*fibreNoise(j+36.0));
  float curl = smoothstep(0.0,len,h)*(0.13+0.10*sin(wave+9.0*h+j))*p_motion;
  float w = max(0.012,PIXEL*0.5)*(1.0-0.36*smoothstep(0.0,len,h));
  float strand = abs((x-root-curl/n)*1.58)-w;
  float ends = max(-h-0.018,h-len);
  return vec4(mix(c0,c1,fibreNoise(j)),fillw(max(side,max(ends,strand)),0.018));
}`,
});
