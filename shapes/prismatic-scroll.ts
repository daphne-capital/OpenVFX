import { defineShape } from '../core/index.ts';

// Page coordinates are shared by the vellum, the spindles and the embossed seal.
export const scrollLeaf = defineShape({
  name: 'scroll-leaf',
  about: 'A sheet bowing between two rolls, with a moving wash of spectral dye and ruled margins.',
  params: { span: 0.5, reach: 0.6, phase: 0, bow: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float h = max(0.01, p_reach);
    float v = uv.y / h;
    float side = abs(uv.x - 0.5 * p_bow * sin(3.14159 * v)) - p_span + p_bow * (1.0 - v*v);
    float edge = max(side, abs(uv.y) - h);
    float wave = 6.283185 * (p_phase + 0.48*uv.y - 0.23*uv.x + 0.055*sin(8.0*uv.x + 4.0*uv.y));
    vec3 dye = mix(c0, c1, 0.5 + 0.5*cos(wave));
    dye = mix(dye, c2, smoothstep(-0.35, 0.95, sin(wave)));
    float fold = smoothstep(0.0, 0.14, h - abs(uv.y));
    float sheen = 0.5 + 0.5*cos(14.0*uv.x + 2.5*v);
    vec3 paper = dye * (0.58 + 0.31*fold + 0.11*sheen);
    float rule = stroke(side + 0.052, 0.014);
    float nib = abs(fract(uv.y * 6.0) - 0.5) * 0.167 + abs(side + 0.052);
    paper = mix(paper, c2 * 0.36, max(rule, fillw(nib - 0.032, 0.06)));
    return vec4(inked(paper, edge), fillw(edge, 0.13));
  }`,
});

export const scrollRolls = defineShape({
  name: 'scroll-rolls',
  about: 'Paired rolled lips with turning highlights, wrapped collars and round spindle ends.',
  params: { span: 0.5, reach: 0.6, roll: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = abs(uv.y) - p_reach;
    float x = abs(uv.x) - p_span;
    float r = p_roll;
    float tube = max(abs(y) - r, x - 0.016);
    float rod = max(abs(y) - 0.47*r, x - 0.145);
    float boss = length(vec2(x - 0.133, y)) - 0.78*r;
    float cuff = max(abs(x - 0.036) - 0.029, abs(y) - 1.1*r);
    float d = min(min(tube, rod), min(boss, cuff));
    float strip = y/r;
    float shine = exp(-8.0*pow(abs(strip - 0.27 - 0.18*sin(23.0*p_reach)), 2.0));
    vec3 paper = mix(c0 * 0.46, c1, 0.34 + 0.66*shine);
    paper *= 1.0 - 0.36*smoothstep(0.5, 1.0, abs(strip));
    float bead = length(vec2(x - 0.12, y - 0.025))/r;
    vec3 cap = mix(c2, c1, max(0.0, 1.0-bead));
    cap *= 0.62 + 0.38*smoothstep(-0.7, 0.2, strip);
    vec3 col = mix(paper, cap, smoothstep(-0.01, 0.005, x));
    col = mix(col, c1, 0.8*stroke(x - 0.034, 0.025));
    return vec4(inked(col, d), fillw(d, 0.13));
  }`,
});

export const scrollSign = defineShape({
  name: 'scroll-sign',
  about: 'A compass star inside a diamond and two columns of broken calligraphy, revealed between the rollers.',
  params: { span: 0.5, reach: 0.6, seal: 0.23, roll: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    vec2 q = a / p_seal;
    float star = (pow(sqrt(q.x) + sqrt(q.y), 2.0) - 0.88) * p_seal * 0.48;
    float rim = (q.x + q.y - 1.12) * p_seal * 0.707;
    float medallion = max(stroke(rim, 0.023), fillw(star, 0.11));
    float dotMark = length(vec2(a.x, a.y - 1.39*p_seal)) - 0.027;
    float line = floor((a.y - 1.56*p_seal) / 0.069);
    float along = abs(mod(a.y - 1.56*p_seal, 0.069) - 0.0345);
    float len = (p_span-0.14) * (0.68 + 0.27*cos(line*3.9));
    float cuts = abs(fract(uv.x*5.5 + line*0.37) - 0.5);
    float writing = max(max(along - 0.012, a.x - len), max(1.56*p_seal - a.y, (0.07 - cuts)*0.18));
    float detail = max(fillw(dotMark, 0.06), fillw(writing, 0.05));
    float mask = fillw(a.y - p_reach + p_roll + 0.018, 0.08);
    vec3 col = mix(c0*0.27, c1, fillw(star + 0.025, 0.08));
    return vec4(col, mask * max(detail, medallion));
  }`,
});

export const scrollLights = defineShape({
  name: 'scroll-lights',
  about: 'A procession of iridescent lights, each drawing a short tapered arc along its orbit.',
  params: { radius: 0.8, count: 5, turn: 0, phase: 0, spark: 0.045 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float sector = 6.283185 / p_count;
    float angle = atan(uv.y, uv.x + 0.00001) - p_turn;
    float local = mod(angle + 0.5*sector, sector) - 0.5*sector;
    float hue = angle - local + 6.283185*p_phase;
    float w = max(0.86*PIXEL, p_spark * (0.88 + 0.12*cos(hue*2.0)));
    vec2 q = vec2(local*p_radius, r - p_radius);
    float head = length(q) - w;
    float tail = clamp(1.0 + local/(0.39*sector), 0.0, 1.0);
    float arc = max(abs(q.y) - max(0.53*PIXEL, w*0.58*tail), max(q.x, -q.x-0.39*sector*p_radius));
    vec3 dye = mix(c0, c1, 0.5 + 0.5*cos(hue));
    dye = mix(dye, c2, smoothstep(-0.35, 0.95, sin(hue)));
    float rim = smoothstep(-0.52*w, 0.0, min(head, arc));
    vec3 col = mix(dye * (1.0 - 0.48*rim), c2, fillw(head + 0.48*w, 0.05));
    float body = max(fillw(head, 0.08), (EDGE > 0.2 ? sqrt(tail) : step(0.16, tail)) * fillw(arc, 0.04));
    float aura = halo(max(head, 0.0), w*1.8) * 0.56;
    return vec4(col, max(body, EDGE > 0.2 ? aura : 0.0));
  }`,
});
