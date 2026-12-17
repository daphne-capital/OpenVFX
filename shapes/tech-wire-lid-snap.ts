import { defineShape } from '../core/define.ts';

export const casePanel = defineShape({
  name: 'wire-case-panel',
  about: 'Chamfered equipment case with corner bands, recessed grip and latch socket.',
  params: { lid: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float d = max(max(a.x-.9,a.y-.81),a.x+.38*a.y-1.145);
    vec3 col = mix(c0,c1,step(.53,uv.y));
    col = mix(col,c2,step(.62,a.x)*step(a.x,.76));
    col = mix(col,c1,step(.47,a.y)*step(a.y,.59));
    float grip = max(a.x-.36,abs(uv.y+.04)-.24);
    col = mix(col,c1,fillw(grip,.12));
    col = mix(col,c0,fillw(grip+.09,.08));
    if (p_lid > .5) {
      col = mix(c0,c1,step(.18,uv.y));
      col = mix(col,c2,step(.59,a.x)*step(a.x,.76));
      col = mix(col,c2,step(a.x,.32)*step(a.y,.23));
    }
    return vec4(inked(col,d),fillw(d,.18));
  }`,
});

export const lidShade = defineShape({
  name: 'wire-lid-shade',
  about: 'A foreshortened cast shadow with clipped corners.',
  params: { skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(vec2(uv.x-p_skew*uv.y,uv.y));
    float d = max(max(a.x-.67,a.y-.74),a.x+.35*a.y-.86);
    return vec4(c0,fill(d));
  }`,
});
