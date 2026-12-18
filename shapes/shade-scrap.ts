import { defineShape } from '../core/define.ts';

// A pinched oval for the eye slits and the contact patch below the cloak.
export const shadeSlit = defineShape({
  name: 'shade-slit',
  about: 'A tapered slit with a bright center and soft shoulders.',
  params: { pinch: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = length(vec2(q.x,q.y*(1.0+p_pinch*q.x))) - 0.64;
    float a = fillw(d,0.26)*(1.0-smoothstep(0.66,0.84,length(uv)));
    return vec4(inked(mix(c1,c0,smoothstep(0.15,0.61,length(uv))),d),a);
  }`,
});

// Each scrap samples the same silhouette in rest coordinates. Adjacent scraps
// share both sides of a tear, so the drawing closes up without changing pose.
export const shadeScrap = defineShape({
  name: 'shade-scrap',
  about: 'A torn piece of a hooded shadow with a lit outer edge and a ragged hem.',
  params: { side: 1, row: 0, half: 0.16, open: 0, rim: 0.05, dye: 0, tear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(0.34*p_side + uv.x*0.71, p_row + uv.y*(p_half+0.38));
    float x = abs(q.x);
    float y = q.y;
    float cut = 0.065*sin(9.0*y+p_tear) + 0.033*sin(23.0*y+1.2);
    float grain = 0.07*sin(q.x*6.0+p_tear) + 0.039*sin(q.x*19.0+3.0*y);
    float seam = max((cut-q.x)*p_side,abs(y-p_row+grain)-p_half);
    float hood = length(vec2(q.x*1.15,(y-0.49)*0.93))-0.37;
    float drape = x - (0.34 - 0.33*y + 0.04*sin(8.0*y+q.x*4.0));
    float hem = -0.74-y + 0.095*sin(q.x*13.0+1.1) + 0.048*sin(q.x*25.0);
    float cloak = max(max(drape,hem),y-0.30+0.44*x);
    float body = min(hood,cloak);
    float overlap = 0.027 + 0.055*smoothstep(0.81,0.94,U);
    float d = max(body,seam-overlap*(1.0-p_open));
    float lip = min(-body,-seam+0.25*(1.0-p_open));
    float edge = 1.0-smoothstep(0.0,p_rim*(1.3+0.65*p_open),lip);
    float fold = smoothstep(0.52,0.97,cos(21.0*q.x/(1.15-y*0.65)+2.4*y))*(1.0-smoothstep(-0.36,0.19,y));
    vec3 shade = mix(c0,c1,0.15+0.36*fold)*mix(0.115+0.25*fold,0.76,p_dye);
    vec3 border = mix(c1,c2,clamp(0.5+0.46*sin(6.0*y+q.x*4.0+p_tear),0.0,1.0));
    vec3 rgb = mix(shade,border,edge*(0.91+0.09*p_open));
    float coverage = fillw(d*4.0,0.33);
    float fringe = EDGE*0.48*halo(max(0.0,d),p_rim*0.9);
    return vec4(inked(rgb,body*6.0),max(coverage,fringe));
  }`,
});
