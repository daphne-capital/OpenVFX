import { defineShape } from '../core/index.ts';

// A dented perimeter and opposing triangular pleats. Fold lines terminate at
// ridges rather than crossing the whole ball like the seams of a sports ball.
export const paperWad = defineShape({
  name: 'crumpled-paper-wad',
  about: 'Tumbling crumpled paper with a crushed silhouette, tucked corners and raised folds.',
  params: { rise: 0, radius: 0.25, turn: 0, press: 0, crinkle: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.0, p_rise + p_radius * (0.88 - p_press));
    q /= max(p_radius, 0.001) * vec2(1.0 + p_press, 1.0 - p_press);
    float cs = cos(p_turn), sn = sin(p_turn);
    vec2 v = vec2(cs*q.x - sn*q.y, sn*q.x + cs*q.y);
    float a = atan(v.y, v.x + 0.0001);
    float bite = abs(fract(a * 1.591549 + 0.13) - 0.5);
    float edge = 0.92 + p_crinkle * (0.038*sin(3.0*a+0.6) + 0.029*cos(7.0*a) + 0.021*sin(11.0*a+0.8) - 0.12*bite);
    float d = (length(v) - edge) * p_radius;
    vec2 w = v + vec2(0.09, -0.04);
    float x = w.x + 0.31*w.y;
    float y = w.y - 0.22*w.x;
    float ridge = abs(x - 0.32*abs(y+0.12) + 0.08) - 0.42*abs(y+0.12);
    float tuck = abs(y + 0.32*x - 0.23) - 0.54*abs(x - 0.21);
    float lip = max(-v.y-0.34*v.x-0.23, 0.65*v.x+0.12*v.y-0.31);
    float valley = min(abs(ridge), min(abs(tuck),abs(lip)));
    float facet = 0.47 + 0.23*step(0.0,ridge) - 0.31*step(0.0,tuck)
                  - 0.16*step(0.0,lip) + 0.19*(q.y-q.x);
    float fold = 1.0-smoothstep(0.006, 0.075*p_crinkle, valley);
    float lightness = clamp(facet + 0.23 - 0.43*fold, 0.0, 1.0);
    vec3 paper = mix(c1,c0,smoothstep(0.0,0.58,lightness));
    paper = mix(paper,c2,smoothstep(0.55,0.94,lightness));
    return vec4(inked(paper,d/max(0.001,p_radius)),fillw(d,p_radius));
  }`,
});

export const scuffedDustRing = defineShape({
  name: 'scuffed-dust-ring',
  about: 'A low ring of uneven dust that opens into separate scalloped wisps.',
  params: { radius: 0.7, width: 0.12, scatter: 0, depth: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = vec2(uv.x,uv.y/p_depth);
    float a = atan(v.y,v.x+0.0001);
    float fringe = sin(9.0*a + 13.0*SEED) + 0.55*cos(15.0*a + 7.0*PLAY);
    float r = length(v) - p_radius - 0.018*fringe;
    float thick = p_width * (0.75 + 0.27*fringe - p_scatter*(0.64 + 0.28*sin(5.0*a)));
    float d = (abs(r)-thick)*p_depth;
    vec3 powder = mix(c0,c1,smoothstep(-0.08,0.06,r));
    return vec4(powder,fillw(d,p_width*p_depth));
  }`,
});
