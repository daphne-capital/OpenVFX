import { defineShape } from '../core/index.ts';

// Map coordinates run across three panels. Undo the pleat before drawing the
// coast and the trail so the print bends along the paper, including the X.
export const foldedChart = defineShape({
  name: 'folded-chart',
  about: 'A pleated treasure chart with islands, a winding dotted path and an X.',
  params: { fold: 0.1, hover: 0, draw: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    q.y -= p_hover;
    q.x -= 0.13*q.y;
    float pleat = abs(mod((q.x + 0.78)/0.52, 2.0)-1.0);
    q.y += p_fold*(2.0*pleat-1.0);
    vec2 edge = abs(q) - vec2(0.78,0.47);
    float d = max(edge.x,edge.y);
    float crease = abs(abs(q.x)-0.26);
    float shade = step(0.26, abs(q.x));
    vec3 paper = mix(c0, c1, 0.16 + shade*0.28 + 0.10*pleat);
    paper = mix(paper,c1,0.65*fillw(crease-0.012,0.025));
    float border = max(edge.x+0.047,edge.y+0.047);
    paper = mix(paper,c1,0.86*stroke(border,0.016));
    vec2 coast = q + 0.025*sin(q.yx*29.0 + sin(q*19.0));
    float land = min(length((coast-vec2(-0.54,0.33))*vec2(0.69,1.0))-0.19,
                     length((coast-vec2(0.18,-0.41))*vec2(0.75,1.0))-0.21);
    land = min(land,length(coast-vec2(0.39,-0.23))-0.072);
    paper = mix(paper,c2,0.74*fillw(land,0.2));
    paper = mix(paper,c1,0.9*stroke(land,0.016));
    float t = clamp((q.x+0.59)/1.08,0.0,p_draw);
    float pathY = -0.19 + 0.345*t + 0.127*sin(6.28318*t);
    float line = length(q-vec2(t*1.08-0.59,pathY));
    float dotPath = max(line-0.032,abs(fract(t*9.0+0.5)-0.5)-0.30);
    float start = abs(length(q-vec2(-0.59,-0.19))-0.057)-0.018;
    vec2 end = abs(q-vec2(0.49,0.155));
    float crossMark = max(abs(end.x-end.y)*0.707-0.034,max(end.x,end.y)-0.117);
    float trail = min(min(dotPath,start),crossMark);
    paper = mix(paper,c1*0.42,fillw(trail,0.048));
    return vec4(inked(paper,d),fillw(d,0.15));
  }`,
});

export const chartStar = defineShape({
  name: 'chart-star',
  about: 'A five-pointed star with a second, inset facet.',
  params: { orbit: 0.7, radius: 0.15, spin: 0, pair: 1, gap: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 point = uv - vec2(p_orbit,0.0);
    vec2 opposite = uv + p_orbit * vec2(cos(p_gap),sin(p_gap));
    bool second = p_pair > 0.5 && dot(opposite,opposite) < dot(point,point);
    if (second) point = opposite;
    float turn = second ? 0.43 - p_spin : p_spin;
    float a = abs(mod(atan(point.x,point.y+0.00001)+turn+0.628319,1.256637)-0.628319);
    vec2 q = length(point)*vec2(sin(a),cos(a));
    float d = dot(q-vec2(0.0,0.94*p_radius),vec2(0.915,0.404));
    vec3 paint = mix(c0,c1,fillw(d+0.12*p_radius,0.16*p_radius));
    return vec4(inked(paint,d/max(0.001,p_radius)),fillw(d,0.22*p_radius));
  }`,
});
