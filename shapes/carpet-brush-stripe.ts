import { defineShape } from '../core/define.ts';

// The selvage and the combed pile use the same coordinates, even with a different rug aspect.
export const knottedRug = defineShape({
  name: 'knotted-rug',
  about: 'Cut pile, paired diamond borders and knotted fringe at both ends.',
  params: { yarn: 22, salt: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float thread = uv.x * p_yarn;
    float knot = hash21(vec2(floor(thread), p_salt));
    float fringe = max(max(a.x - 0.8, a.y - 0.89 - 0.034*knot), abs(fract(thread)-0.5)/p_yarn - 0.32/p_yarn);
    float cloth = max(a.x - 0.82, a.y - 0.84);
    float d = min(cloth, fringe);
    vec2 tuft = vec2(thread*1.6 + 0.22*sin(uv.y*40.0), uv.y*p_yarn*1.05);
    tuft.y += hash21(vec2(floor(tuft.x),p_salt));
    float fleck = hash21(floor(tuft) + p_salt);
    float loopTip = length((fract(tuft)-vec2(0.5,0.32))*vec2(1.0,1.5));
    float tuftLight = 1.0-smoothstep(0.13,0.44,loopTip);
    vec3 pile = mix(c0, c1, 0.12 + 0.15*fleck) * (0.6 + 0.16*fleck + 0.18*tuftLight);
    float rail = abs(a.x - 0.68);
    float diamond = rail + abs(fract(uv.y*5.0)-0.5)*0.21;
    pile = mix(pile, c2, 0.8*stroke(diamond-0.067, 0.028));
    pile = mix(pile, c1, stroke(rail-0.102, 0.024));
    pile = mix(pile, c2, stroke(a.y-0.793, 0.025));
    pile = mix(pile, mix(c1,c2,knot), smoothstep(0.837,0.845,a.y));
    return vec4(inked(pile, d*3.0), fillw(d,0.055));
  }`,
});

export const brushedPile = defineShape({
  name: 'brushed-pile',
  about: 'Clean parallel furrows with an uneven leading edge and crumbs caught ahead of the comb.',
  params: { front: 0, span: 0.4, rows: 12, salt: 1, soil: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / p_span;
    float lane = (x+1.0)*0.5*p_rows;
    float tooth = hash21(vec2(floor(lane),p_salt));
    float stepY = uv.y - p_front;
    float lip = stepY + 0.04*(tooth-0.5);
    float edge = abs(uv.x)-p_span + 0.025*(vnoise(vec2(uv.y*48.0,p_salt))-0.5);
    float clean = max(max(edge, -lip), abs(uv.y)-0.774);
    float groove = abs(fract(lane)-0.5);
    float fiber = hash21(floor(vec2(lane*3.0,uv.y*10.0))+p_salt);
    vec3 plush = mix(c0, c1, 0.07 + 0.21*tooth + 0.16*fiber);
    plush = mix(plush,c2,0.24*smoothstep(0.33,0.48,groove));
    plush = mix(plush,c1,0.45*(1.0-smoothstep(0.0,0.065,lip)));
    // Collapse crumbs into a rolling ridge until the brush leaves the lower binding.
    vec2 cell = vec2(uv.x*9.0, min(uv.y,p_front-0.065)*8.0) + p_salt;
    cell.x += hash21(vec2(floor(cell.y),p_salt));
    float grit = hash21(floor(cell));
    vec2 centre = vec2(0.35+0.25*grit,0.32+0.36*hash21(floor(cell)+3.1));
    float spot = length(fract(cell)-centre) - (grit-0.37)*p_soil;
    float ridge = abs(stepY+0.043) - 0.04*tooth;
    float dirt = max(max(edge,abs(uv.y)-0.765),max(lip,min(spot*0.115,ridge)));
    float dust = fillw(dirt,0.05);
    vec3 crumb = c2*(0.22 + 0.24*grit);
    return vec4(mix(plush,crumb,dust),max(fillw(clean,0.06),dust));
  }`,
});

export const scrubBlock = defineShape({
  name: 'scrub-block',
  about: 'A hand brush with an open grip, rounded shoe and separate flexible bundles of bristles.',
  params: { rows: 12, bend: 0 },
  glsl: `float shoeBox(vec2 q,vec2 b,float r) {
    vec2 v = abs(q)-b+r;
    return length(max(v,0.0))+min(max(v.x,v.y),0.0)-r;
  }
  vec4 shape(vec2 uv) {
    float grip = max(shoeBox(uv-vec2(0.0,0.32),vec2(0.57,0.54),0.32),
                    -shoeBox(uv-vec2(0.0,0.20),vec2(0.38,0.4),0.19));
    float base = shoeBox(uv+vec2(0.0,0.17),vec2(0.95,0.25),0.15);
    float row = (uv.x+0.87+p_bend*(uv.y+0.41))*p_rows/1.74;
    float tuft = max(abs(fract(row)-0.5)-0.41,max(-row,row-p_rows))*1.74/p_rows;
    float ends = -0.87 + 0.07*hash21(vec2(floor(row),PLAY));
    float hair = max(tuft,max(ends-uv.y,uv.y+0.31));
    float d = min(min(base,grip),hair);
    vec3 paint = mix(c0,c1,smoothstep(-0.86,-0.39,uv.y));
    paint = mix(paint,mix(c1*0.48,c2,smoothstep(-0.035,0.015,-grip)),fillw(grip,0.14));
    paint = mix(paint,mix(c1,c2,smoothstep(-0.37,-0.22,uv.y)),fillw(base,0.12));
    paint = mix(paint,c0,fillw(shoeBox(uv+vec2(0.0,0.08),vec2(0.79,0.046),0.045),0.045));
    paint = mix(paint,c0,0.75*fillw(shoeBox(uv-vec2(0.05,0.77),vec2(0.32,0.036),0.035),0.04));
    return vec4(inked(paint,d*1.65),fillw(d,0.07));
  }`,
});
