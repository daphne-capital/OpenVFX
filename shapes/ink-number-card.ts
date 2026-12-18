import { defineShape } from '../core/index.ts';

export const numberStock = defineShape({
  name: 'number-stock',
  about: 'Rounded card stock with an inset rule, paired corner diamonds and a flecked paper grain.',
  params: { breadth: 0.68 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    vec2 q = a - vec2(p_breadth - 0.1, 0.83);
    float d = length(max(q, vec2(0.0))) + min(max(q.x,q.y),0.0) - 0.1;
    float grain = vnoise(uv * vec2(42.0, 78.0) + PLAY * 5.0);
    vec3 paper = mix(sqrt(max(c0,vec3(0.0))), c1, 0.06 + grain * 0.11 + 0.12 * (0.9 - uv.y));
    vec3 col = mix(paper, c1, fillw(-d - 0.102, 0.08));
    col = mix(col, c2, stroke(d + 0.121, 0.05));
    vec2 pip = abs(a - vec2(p_breadth - 0.19, 0.74));
    float gem = pip.x * 1.28 + pip.y - 0.075;
    float rule = max(abs(a.y - 0.74) - 0.012, a.x - p_breadth + 0.3);
    col = mix(col, c2, fillw(min(gem,rule), 0.06));
    return vec4(inked(col,d), fill(d));
  }`,
});

// Each spine is built from round pen strokes and open or closed bowls.
export const numberBleed = defineShape({
  name: 'number-bleed',
  about: 'Two slanted hand-lettered digits wick outwards from separate wet points in the paper.',
  params: { value: 27, weight: 0.15, soak: 1, zoom: 0.38, grain: 0.5 },
  glsl: `float nib(vec2 x, vec2 a, vec2 b) {
    vec2 v = b - a;
    return length(x - a - v * clamp(dot(x-a,v) / dot(v,v), 0.0, 1.0));
  }
  float bowl(vec2 x, vec2 center, vec2 r) {
    return abs(length((x-center) / r) - 1.0) * min(r.x,r.y);
  }
  float letter(vec2 x, float n) {
    vec2 tl = vec2(-0.45,0.84), tr = vec2(0.45,0.84);
    vec2 bl = vec2(-0.45,-0.84), br = vec2(0.45,-0.84);
    vec2 ml = vec2(-0.45,0.0), mr = vec2(0.45,0.0);
    float top = nib(x,tl,tr), base = nib(x,bl,br);
    float upper = bowl(x,vec2(0.0,0.42),vec2(0.45,0.42));
    float lower = bowl(x,vec2(0.0,-0.42),vec2(0.45,0.42));
    if (n < 0.5) return bowl(x,vec2(0.0),vec2(0.46,0.84));
    if (n < 1.5) return min(base,min(nib(x,vec2(-0.39,0.51),vec2(0.04,0.84)),nib(x,vec2(0.04,0.84),vec2(0.04,-0.84))));
    if (n < 2.5) {
      float arch = max(upper,min(0.39-x.y,0.28-x.x));
      return min(base,min(arch,nib(x,vec2(0.37,0.18),bl)));
    }
    if (n < 3.5) {
      float lobes = abs(length(vec2(max(0.0,x.x),abs(x.y)-0.42))-0.42);
      return max(lobes,-x.x-0.35+0.16*(1.0-abs(x.y)));
    }
    if (n < 4.5) return min(nib(x,vec2(0.28,0.84),vec2(0.28,-0.84)),min(nib(x,vec2(0.28,0.84),vec2(-0.5,-0.19)),nib(x,vec2(-0.5,-0.19),vec2(0.51,-0.19))));
    if (n < 5.5) return min(min(top,nib(x,tl,ml)),min(nib(x,ml,vec2(0.0)),max(lower,min(-x.x,0.61+x.y))));
    if (n < 6.5) return min(lower,min(nib(x,ml,vec2(0.19,0.84)),nib(x,ml,vec2(-0.45,-0.42))));
    if (n < 7.5) return min(top,nib(x,tr,vec2(-0.26,-0.84)));
    if (n < 8.5) return min(upper,lower);
    return min(upper,min(nib(x,mr,vec2(-0.19,-0.84)),nib(x,mr,vec2(0.45,0.42))));
  }
  vec4 shape(vec2 uv) {
    vec2 x = uv / p_zoom;
    x.x -= 0.11*x.y;
    float side = step(0.0,x.x);
    x.x -= (side - 0.5) * 1.44;
    float n = side < 0.5 ? floor(p_value / 10.0) : mod(p_value,10.0);
    float noise = vnoise(uv * 17.0 + p_grain * 8.0);
    float fibre = vnoise(uv * 63.0 + p_grain * 6.0);
    float age = clamp(p_soak * 1.24 - side * 0.24,0.0,1.0);
    float tide = length(x - vec2(-0.16 + 0.32*side,0.22-side*0.42)) + noise * 0.25 - age * 1.78;
    float mark = letter(x,n) - p_weight * (0.46 + 0.54*age) + 0.054*(fibre-0.5) + 0.05*(noise-0.5);
    float d = max(mark,tide);
    float wet = 1.0 - smoothstep(0.42,1.0,age);
    vec3 col = mix(c0*0.61,c1,0.08*noise + 0.44*wet);
    col = mix(col,c2,0.64*smoothstep(-0.16,-0.005,tide));
    float fringe = fillw((d - 0.036 - wet*0.065)*p_zoom,0.06);
    return vec4(mix(c1,col,fillw(d*p_zoom,0.065)),fringe);
  }`,
});

export const inkSpots = defineShape({
  name: 'card-ink-spots',
  about: 'Small asymmetric satellite stains where wet ink touched the fibres of the card.',
  params: { spots: 6, soak: 1, spread: 0.38, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float dist = 2.0;
    for (int i=0; i<8; i++) {
      float index = float(i);
      float r = hash21(vec2(index,p_grain*13.0));
      float s = hash21(vec2(index+3.0,p_grain*7.0));
      float side = mod(index,2.0)*2.0-1.0;
      vec2 center = vec2((s-0.5)*2.36,side*(1.09+0.37*r))*p_spread;
      float radius = (0.014+0.036*s*s)*smoothstep(r*0.54,0.4+r*0.54,p_soak);
      if (index < p_spots && radius > 0.0) dist = min(dist,length(uv-center)-radius);
    }
    return vec4(mix(c0,c1,fillw(dist+0.012,0.035)),fillw(dist,0.04));
  }`,
});
