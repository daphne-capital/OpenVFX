import { defineShape } from '../core/index.ts';

// The cast and the two material passes share one inverse deformation. The hem
// follows the heading, while the tips of the strands lag behind the hem.
export const beadedLace = defineShape({
  name: 'beaded-lace',
  about: 'Scalloped flower lace and pearl drops with a displaced, defocused wall projection.',
  params: { pass: 0, count: 5, thread: 0.012, drop: 0.37, bead: 0.047, sway: 0.15, cast: 0.24, softness: 0.024 },
  glsl: `vec4 shape(vec2 uv) {
    float t = 6.2831853 * (U + PLAY);
    float margin = 1.0 + 0.65*max(0.0,p_drop+p_cast-0.67) + 0.4*max(0.0,p_sway-0.15);
    vec2 q = uv*margin + vec2(0.28*p_cast, -0.59);
    if (p_pass < 0.5) q -= vec2(0.56, -1.0) * p_cast;
    float y = -q.y;
    float wave = sin(t - 1.4*y) + 0.16*sin(2.0*t + 3.1*q.x - 2.0*y);
    float x = q.x - p_sway * wave * clamp(y, 0.0, 1.2);
    y += p_sway * (0.13*sin(t + 4.0*x) + 0.24*y*wave*wave);
    float pitch = 1.36 / p_count;
    float id = clamp(floor((x + 0.68)/pitch), 0.0, p_count-1.0);
    float dx = x + 0.68 - (id+0.5)*pitch;
    float w = max(p_thread, 0.50*PIXEL);
    float edge = abs(x)-0.68;

    // Two twisted heading cords above an open diamond mesh.
    float a = dx / pitch;
    float seam = abs(abs(y-0.028)-0.026) - 1.35*w;
    float net = abs(abs(a)*0.26 - abs(y-0.18))*0.73 - w;
    net = max(net, abs(y-0.18)-0.13);
    float knot = length(vec2(a*0.28,y-0.18))-2.1*w;
    float band = min(min(knot,seam), min(net, abs(y-0.306)-w));

    // Six openwork petals in each fan, with a double scalloped border.
    vec2 f = vec2(a*0.28, y-0.366);
    float angle = atan(f.y, abs(f.x)+0.00001);
    float petal = mod(angle+0.523599, 1.047198)-0.523599;
    vec2 leaf = length(f)*vec2(cos(petal), sin(petal));
    float flower = abs(length((leaf-vec2(0.069,0.0))*vec2(0.62,1.0))-0.029) - w*0.84;
    flower = min(flower, length(f)-0.027);
    float arch = length(f*vec2(1.0,0.79));
    float hem = max(abs(arch-0.137)-w, -f.y-0.005);
    hem = min(hem, max(abs(arch-0.158)-0.78*w, -f.y-0.005));
    float lace = max(min(band,min(flower,hem)),edge);

    // Short drops alternate with long ones; the narrow pin starts at the fan.
    float len = p_drop * (1.0-0.37*mod(id,2.0));
    float stem = y-0.527;
    float wire = max(abs(dx)-max(0.78*w,0.65*PIXEL*margin), abs(stem-0.5*len)-0.5*len);
    lace = min(lace,wire);
    float radius = p_bead*(1.0-0.13*mod(id,2.0));
    vec2 tip = vec2(dx, (stem-len)*0.81);
    float pearl = length(tip)-radius;
    float link = length(vec2(dx,stem-0.044))-0.58*radius;
    float collar = length(vec2(dx,stem-len*0.61))-0.47*radius;
    float jewel = min(pearl,min(link,collar));

    if (p_pass < 0.5) {
      float d = min(lace,jewel);
      float pen = p_softness*(0.75+0.45*max(0.0,y));
      float shadow = EDGE > 0.2 ? 0.69*halo(max(0.0,d+0.38*pen),pen) : fillw(d+0.12*pen,0.04);
      return vec4(mix(c0,c1,0.18+1.8*pen),shadow);
    }
    if (p_pass < 1.5) {
      vec3 thread = mix(c0,c1,0.38+0.22*cos(6.2831853*a+t));
      if (net < seam && y < 0.3) thread = mix(c0,c1,0.74);
      if (hem < min(flower,band) || (seam < net && y < 0.08)) thread = c2;
      if (flower < min(band,hem)) thread = mix(c0,c2,0.22);
      return vec4(thread,fillw(lace,0.035));
    }
    vec2 n = tip/radius;
    float gleam = length(n-vec2(-0.31+0.19*wave,-0.41));
    vec3 gem = mix(c1,c0,clamp(0.55-0.42*n.y-0.24*n.x,0.0,1.0));
    gem = mix(gem,c1,0.8*smoothstep(0.68,0.90,length(n)));
    gem = mix(gem,c2,1.0-smoothstep(0.12,0.39,gleam));
    if (pearl > min(link,collar)) gem = mix(c0,c2,0.34);
    return vec4(gem,fillw(jewel,0.055));
  }`,
});
