import { defineShape } from '../core/index.ts';

// One sheet hinged along the base of a triangle. The signed reach is the
// projection of its altitude; the reverse side shows before the hinge turns.
export const paperLeaf = defineShape({
  name: 'paper-panel-leaf',
  about: 'A hinged paper flap with a turned hem, a valley crease and short laid fibres.',
  params: { reach: 1, hem: 0.15, tooth: 0.06, crease: 0.45 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.49;
    float h = abs(p_reach);
    float y = (1.0 - q.y) * sign(p_reach);
    float slope = inversesqrt(1.0 + h*h);
    float edge = (y + (abs(q.x)-1.0)*h) * slope;
    // Give the flattened tips a seam allowance so the scene cannot show
    // through the softened edges when all four flaps meet.
    float tuck = 0.034 * smoothstep(0.7,1.0,p_reach);
    float d = max(max(-y,edge-tuck),abs(q.x)-1.0)*0.49;
    float t = y / max(0.01,h);
    float across = q.x + p_crease*t;
    float ridge = smoothstep(-0.018,0.018,across-p_crease);
    float back = 1.0-step(0.0,p_reach);
    vec3 face = mix(c0,c1,0.68*back);
    vec3 paper = mix(face,c2,0.09+0.19*ridge);
    paper *= 0.76 + 0.24*h;
    float lip = (1.0-t+q.x)*0.5;
    float fold = fillw((lip-p_hem)*0.49,0.12);
    paper *= 1.0-0.27*exp(-abs(lip-p_hem)*26.0);
    paper = mix(paper,mix(c1,c2,0.34+0.36*back),fold);
    paper = mix(paper,c2,0.65*stroke((lip-p_hem)*0.49,0.008));
    paper = mix(paper,c2,0.38*stroke((y-0.04*h)*0.49,0.008));
    vec2 fibre = vec2(q.x*15.0+t*4.0,t*58.0)+SEED*17.0;
    paper *= 1.0 + p_tooth*(2.0*vnoise(fibre)-1.0);
    float a = fillw(d,0.14)*smoothstep(0.0,0.04,h);
    return vec4(inked(paper,d*2.4),a);
  }`,
});

export const foldStamp = defineShape({
  name: 'paper-panel-stamp',
  about: 'A square paper tab with a four-petal cut-paper imprint.',
  params: { inset: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float box = max(a.x,a.y);
    float d = box-0.88;
    vec2 p = vec2(max(a.x,a.y),min(a.x,a.y));
    float petal = abs(p.x-0.32)+p.y*1.6-0.25;
    vec3 tab = mix(c0,c1,fillw(petal,0.18));
    tab = mix(tab,c2,stroke(box-p_inset,0.11));
    tab = mix(tab,c1,0.8*smoothstep(0.76,0.8,box));
    return vec4(inked(tab,d),fillw(d,0.22));
  }`,
});
