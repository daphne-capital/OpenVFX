import { defineShape } from '../core/define.ts';

export const tapSheet = defineShape({
  name: 'tap-sheet',
  about: 'A foreshortened sheet with a folded corner, printed lines and a moving reflection along the cut edge.',
  params: { curl: 0, fold: 0.28, shine: 0, gleam: 0.5, print: 1 },
  glsl: `vec4 shape(vec2 uv) {
    // Unskew the desk plane. The free corners bend up until the near edge taps down.
    vec2 v = uv;
    v.y -= p_curl * (v.x*v.x - 0.18);
    vec2 q = vec2(v.x - 0.38*v.y, v.y + 0.24*v.x) / 1.0912;
    vec2 b = vec2(0.61, 0.585);
    vec2 inset = b - q;
    float cut = (p_fold - inset.x - inset.y) * 0.7071;
    float d = max(max(abs(q.x)-b.x, abs(q.y)-b.y), cut);
    float edge = min(q.x+b.x, q.y+b.y);
    vec3 paper = mix(c0, c1, 0.10 + 0.13 * (b.y-q.y));
    float darkFace = 1.0-smoothstep(0.32,0.75,max(paper.r,max(paper.g,paper.b)));
    vec3 pigment = mix(c1 * 0.46, c1, darkFace);
    // A short heading, two ragged paragraphs and a registration stripe.
    float row = floor((0.245-q.y)/0.112);
    float endX = (row == 2.0 || row == 5.0) ? 0.06 : 0.41 - 0.09*mod(row,2.0);
    float lineDist = max(abs(q.y - (0.19 - row*0.112))-0.019, max(-0.385-q.x,q.x-endX));
    float lines = fillw(max(lineDist, max(q.y-0.235,-0.41-q.y)),0.12);
    float head = fillw(max(abs(q.x+0.15)-0.24,abs(q.y-0.37)-0.046),0.15);
    float stripe = fillw(max(abs(q.x+0.47)-0.027, abs(q.y)-0.435),0.1);
    paper = mix(paper, pigment, lines*p_print);
    paper = mix(paper, c2, max(head*p_print, stripe));
    // A shadow under the turned flap; the outer diagonal is the clipped corner.
    float flap = max(inset.x,inset.y) - p_fold;
    paper = mix(paper, pigment, 0.42*fillw(flap-0.035,0.18));
    paper = mix(paper, mix(c2,c0,0.26),fillw(flap,0.18));
    float border = fillw(edge - 0.071,0.13);
    paper = mix(paper,pigment,border);
    float run = q.x - q.y + 1.58 - 3.18*p_shine;
    float gleam = 1.0-smoothstep(0.07,0.24+p_gleam*0.36,abs(run));
    vec3 reflection = mix(c0,c2,darkFace) * (1.0 + 0.32*p_gleam);
    paper = mix(paper,mix(c2,reflection,gleam),fillw(edge-0.048-p_gleam*0.068*gleam,0.1));
    return vec4(inked(paper,d),fillw(d,0.22));
  }`,
});
