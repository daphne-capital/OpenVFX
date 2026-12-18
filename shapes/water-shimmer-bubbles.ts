import { defineShape } from '../core/define.ts';

// Two crossing wave trains bend the view inside a softly bounded upwelling.
export const risingRefraction = defineShape({
  name: 'rising-refraction',
  about: 'A rising current of short lens ripples, strongest inside the bubble plume.',
  warp: true,
  params: { span: 0.32, height: 0.42, bend: 0.01, phase: 0 },
  glsl: `vec2 warp(vec2 uv) {
    vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0) / vec2(p_span, p_height);
    q.y -= 0.76;
    float envelope = 1.0 - smoothstep(0.42, 1.2, length(q));
    float a = 6.2831853 * (U + p_phase);
    float wave = sin(13.0*q.y - 3.0*a + 1.8*sin(6.0*q.x + a));
    float crosswave = cos(9.0*q.x + 5.0*q.y - a + 1.1*wave);
    return p_bend * envelope * vec2(wave + 0.36*crosswave, 0.64*crosswave);
  }`,
});

export const prismBubble = defineShape({
  name: 'prism-bubble',
  about: 'Clear air lens with a travelling film, a reflected window and a reverse crescent.',
  params: { rim: 0.09, phase: 0, wobble: 0.04, sheen: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = p_phase;
    vec2 q = uv * 1.36 * vec2(1.0 + p_wobble, 1.0 - p_wobble);
    float r = length(q);
    vec2 n = q / max(0.001,r);
    float up = dot(n,vec2(-0.6,0.8));
    float band = sin(5.0*n.y + 2.3*n.x + t);
    float width = max(PIXEL, p_rim * (1.0 + 0.25*band - 0.2*up));
    float d = abs(r - 0.75) - width*0.5;
    float rim = stroke(r - 0.75,width);
    float arc = length(q - vec2(-0.065,0.09)) - 0.53;
    float bow = max(abs(arc) - 0.047*p_sheen, 0.32 + dot(q,vec2(-0.42,0.91)));
    float caustic = fillw(bow,0.24);
    vec2 l = vec2(-0.61 + 0.17*sin(t),0.8);
    vec2 h = vec2(dot(q,vec2(l.y,-l.x)),dot(q,l));
    float glint = length(vec2(h.x*0.46,h.y + 0.8*h.x*h.x - 0.565)) - 0.105*p_sheen;
    float pip = length(h - vec2(0.315,0.43)) - 0.063*p_sheen;
    float shine = fillw(min(glint,pip),0.23);
    vec3 film = mix(c1,c0,smoothstep(-0.7,0.6,up + 0.48*band));
    film = mix(film,c2,0.52*smoothstep(0.55,1.0,band));
    float soft = EDGE * (0.37*halo(max(d,0.0),0.14) + 0.15*fill(r-0.72));
    vec3 col = mix(inked(film,d*1.9),c0,caustic);
    return vec4(mix(col,c2,shine),max(max(rim,soft),max(shine,caustic)));
  }`,
});

export const lensGlimmer = defineShape({
  name: 'lens-glimmer',
  about: 'A tiny pin of light stretched into four tapered rays.',
  params: { breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv) * vec2(1.25,1.0);
    float d = (q.x + q.y + 7.0*q.x*q.y) - 0.88*p_breadth;
    return vec4(mix(c0,c1,fill(length(q)-0.13)),max(fillw(d,0.32), EDGE*0.75*halo(length(q),0.78)));
  }`,
});
