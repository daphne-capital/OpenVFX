import { defineShape } from '../core/define.ts';

export const dustBluff = defineShape({
  name: 'dust-bluff',
  about: 'A broken sandstone rim with a light cap, bedding planes and a recessed foot.',
  params: { reveal: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, 0.86 - uv.y);
    float chip = vnoise(q * 16.0 + PLAY * 8.0) - 0.5;
    float bed = q.y + 0.095*q.x + 0.04*chip;
    float lip = 0.86 - 0.36*min(1.0,max(0.0,(q.y-0.19)*4.0));
    lip += 0.13*abs(fract(bed*2.3)-0.5) - 0.16*q.y + 0.055*chip;
    float d = max(q.x-lip, -q.x-0.87 + 0.2*q.y + 0.05*chip);
    d = max(d, -q.y + 0.045*chip + 0.025*q.x);
    d = max(d, q.y - 1.58 + 0.24*abs(q.x+0.2) + 0.19*chip);
    float retreat = length(vec2((q.x-0.77)*0.78,q.y*0.83));
    retreat *= 1.0 + 0.13*chip + 0.07*sin(13.0*bed);
    d = max(d, retreat - 2.15*p_reveal);
    float seam = abs(fract(bed*2.3+0.15)-0.5);
    float cleft = abs(fract(1.55*q.x + q.y*0.22 + 0.09*chip)-0.5);
    float face = 0.22 + 0.27*step(0.28,cleft) + 0.18*step(0.34,seam);
    vec3 rock = mix(c1,c0,face) * (0.65 - 0.24*q.y);
    rock *= 1.0 - 0.48*(1.0-smoothstep(0.0,0.055,seam));
    rock = mix(rock, mix(c0,c2,0.28)*0.78, 1.0-smoothstep(0.09,0.13,q.y+chip*0.04));
    return vec4(inked(rock,d*1.6),fillw(d,0.16));
  }`,
});

export const dustRoll = defineShape({
  name: 'dust-roll',
  about: 'A tumbling scalloped dust curl, with a lit crest and a shaded pocket inside the fold.',
  params: { turn: 0, rough: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = p_turn + 2.6*r;
    vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
    float n = vnoise(4.2*q+SEED*11.0) - 0.5;
    float grain = vnoise(12.0*q+SEED*6.0) - 0.5;
    float d = r - 0.65 + (0.34*n+0.12*grain)*p_rough;
    float fold = length(q - vec2(0.16,0.13)) + 0.21*n;
    float light = clamp(0.5+0.64*uv.y-0.27*uv.x+0.45*n,0.0,1.0);
    light *= 0.47+0.53*smoothstep(0.2,0.42,fold);
    float rim = smoothstep(0.32,0.49,fold)*(1.0-smoothstep(0.49,0.58,fold));
    vec3 col = mix(c1,c0,light);
    col = mix(col,c2,clamp(0.46*rim+0.36*light,0.0,1.0));
    float cover = mix(fillw(d,0.38),1.0-smoothstep(-0.44,0.13,d),EDGE);
    return vec4(inked(col,d*1.5),cover);
  }`,
});
