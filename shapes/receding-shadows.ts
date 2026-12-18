import { defineShape } from '../core/index.ts';

// Coordinates are relative to the centre of the pool. The two posts share their
// footprints with the near ends of the shadows, even as the lamp recovers.
export const lampPool = defineShape({
  name: 'receding-lamp-pool',
  about: 'An elliptical pool with a coloured fringe and a hot patch below the bulb.',
  params: { power: 1, reach: 2, depth: 0.85 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv * 2.4 + vec2(0., .77)) / vec2(p_reach, p_depth);
    float r = length(q);
    float d = r - .97;
    float bright = p_power * (1. - smoothstep(.05, .96, r));
    vec3 paint = mix(c1, c0, smoothstep(.04,.47, bright));
    paint = mix(paint, c2, smoothstep(.31,.79,bright));
    paint *= .55 + .45*p_power;
    float a = fillw(d,.43);
    if (EDGE > .2) a *= (.28 + .69*p_power) * (1. - smoothstep(.69,1.,r));
    return vec4(paint, a);
  }`,
});

export const lampSpill = defineShape({
  name: 'receding-lamp-spill',
  about: 'A fan of light broken by the ribs of a pendant shade.',
  params: { power: 1, spread: 1.7, shade: .5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.4;
    float t = clamp((1.05 - q.y)/1.82, 0., 1.);
    float x = abs(q.x) / mix(p_shade * .65, p_spread, t);
    float edge = max(x - .99, max(q.y-1.05, -.77-q.y-.37*sqrt(max(0.,1.-x*x))));
    float beam = 1. - smoothstep(.12,.98,x);
    vec3 light = mix(c1, c0, beam*p_power);
    float a = fillw(edge,.5);
    if (EDGE > .2) {
      a *= (.16 + .52*beam) * (.27+.73*p_power) * (1.-.8*t) * (1.-smoothstep(.8,1.,x));
    } else {
      light *= .5 + .5*p_power;
      a *= fillw(max(abs(x-.79)-.043, t-.81),.08) + fillw(max(x-(.26+.35*p_power), t-.93),.1);
    }
    return vec4(light, a);
  }`,
});

export const lampCast = defineShape({
  name: 'receding-lamp-cast',
  about: 'Two splayed cast shadows with flared shoulders and rounded cap silhouettes.',
  params: { reach: 1, spacing: .64, width: .13, skew: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.4;
    float side = sign(q.x);
    q = vec2(abs(q.x) - p_spacing, q.y + .8);
    float len = p_reach * (1. + side*p_skew);
    float s = clamp(q.x / len, 0., 1.);
    float w = p_width * (.57 + .51*s);
    vec2 tip = q - vec2(len,-.39*len);
    float stem = max(abs(q.y + .39*q.x) - w, max(-q.x-.04, q.x-len));
    float cap = length(tip * vec2(.85,1.)) - p_width*(.7+.45*smoothstep(.18,.88,len));
    float d = min(min(stem,cap),length(q * vec2(.53,1.)) - p_width*.66);
    float a = fillw(d,.08);
    if (EDGE > .2) a = mix(a, halo(max(0.,d), .07),.28*s);
    return vec4(mix(c0,c1,.14*s),a);
  }`,
});

export const lampPosts = defineShape({
  name: 'receding-lamp-posts',
  about: 'A pair of capped posts with stepped feet and narrow lamp-facing rims.',
  params: { spacing: .64, width: .13, height: .51, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(abs(uv.x*2.4) - p_spacing, uv.y*2.4 + .8);
    float w = p_width;
    float h = p_height;
    float foot = max(abs(q.x)-w*1.26,abs(q.y-.04)-.053);
    float post = max(abs(q.x)-w*.69, abs(q.y-h*.48)-h*.45);
    float band = max(abs(q.x)-w,abs(q.y-h*.76)-.038);
    float knob = length(q-vec2(0.,h)) - w;
    float d = min(min(post,foot),min(band,knob));
    float rim = 1.-smoothstep(-.55,.05,q.x/w);
    vec3 paint = mix(c1*.42,c0,rim*(.48+.52*p_power));
    paint = mix(paint,c2, (.63+.37*p_power)*fillw(min(band,knob+.055),.025));
    return vec4(inked(paint,d*1.5),fillw(d,.05));
  }`,
});

export const pendantShade = defineShape({
  name: 'receding-pendant-shade',
  about: 'A cord, socket and bell shade with a rolled lip and enamel facets.',
  params: { shade: .5, power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 2.4 - vec2(0.,1.05);
    float x = abs(q.x);
    float w = p_shade;
    float cord = max(x-.032, abs(q.y-.89)-.37);
    float socket = max(x-w*.27, abs(q.y-.51)-.13);
    float f = clamp(q.y/.43,0.,1.);
    float rim = max(x-w,abs(q.y)-.047);
    float shell = max(x-w*(.94-.65*f+.04*sin(3.14*f)),abs(q.y-.215)-.215);
    float d = min(min(cord,socket),min(shell,rim));
    float facet = q.x / (w*(1.-.65*f));
    vec3 paint = mix(c1,c0,.78*fillw(abs(facet+.27)-.32,.06));
    if (q.y>.43) paint = mix(c1,c0,.4);
    paint = mix(paint,c2,p_power*fillw(min(rim,abs(q.y-.51)-.026),.025));
    return vec4(inked(paint,d*2.8),fillw(d,.09));
  }`,
});

export const pendantBulb = defineShape({
  name: 'receding-pendant-bulb',
  about: 'Bright glass globe beneath the shade, with a power-dependent corona.',
  params: { power: 1, shade: .5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv*2.4 - vec2(0.,1.015);
    float r = length(q) / p_shade;
    float d = r - .39;
    vec3 paint = mix(c1,c0,smoothstep(.1,.8,p_power));
    paint = mix(paint,c2,fillw(r-.32*p_power,.07));
    float a = fillw(d,.1);
    if (EDGE > .2) a = max(a, .72*p_power*halo(max(0.,d),1.2*p_power));
    else a = max(a, stroke(r-.68,.065)*fillw(abs(q.x)-.26,.08)*step(.66,p_power));
    return vec4(paint,a);
  }`,
});
