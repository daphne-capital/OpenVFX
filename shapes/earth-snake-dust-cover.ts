import { defineShape } from '../core/define.ts';

// Two passes over the same spine: patterned skin below, wind-packed sand above.
export const snakeDrift = defineShape({
  name: 'snake-drift',
  about: 'A tapered sidewinder with diamond markings, or the advancing bank of grit that buries it.',
  params: { bend: 0.34, girth: 0.11, coat: 0, front: 0, depth: 1, grain: 1, erode: 0 },
  glsl: `vec2 spine(float s) {
    return vec2(-0.89 + 1.51*s, -p_bend*cos(9.424778*s));
  }
  float twig(vec2 q, vec2 a, vec2 b) {
    vec2 v = b-a;
    return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
  }
  vec4 shape(vec2 uv) {
    // Search only the piece of the curve that can touch this pixel. Project
    // onto short chords so even the steep flanks keep a round cross section.
    float x = clamp((uv.x+0.89)/1.51,0.0,1.0);
    float lo = max(0.0,x-0.16);
    float stepS = (min(1.0,x+0.16)-lo)*0.125;
    vec2 a = spine(lo);
    float d = 4.0;
    float along = 0.0;
    float side = 0.0;
    for (int i=0; i<8; ++i) {
      float s = lo + float(i)*stepS;
      vec2 b = spine(s+stepS);
      vec2 v = b-a;
      float t = clamp(dot(uv-a,v)/dot(v,v),0.0,1.0);
      vec2 r = uv-a-v*t;
      float dist = length(r);
      if (dist < d) {
        d = dist;
        along = s + t*stepS;
        side = dot(r,normalize(vec2(-v.y,v.x)));
      }
      a = b;
    }
    float rad = p_girth*(0.04+0.96*smoothstep(0.0,0.32,along))*(1.0-0.28*smoothstep(0.76,0.99,along));
    vec2 h = uv-vec2(0.665,p_bend);
    vec2 jaw = vec2(h.x*0.79,h.y*(1.0+1.9*h.x));
    float head = length(jaw)-p_girth*1.12;
    float body = min(d-rad,head);
    vec2 cells = uv*(68.0/p_grain) + PLAY*13.0;
    float fleck = hash21(floor(cells));
    float grit = vnoise(uv*15.0+PLAY*9.0);
    float wear = max(0.0,p_erode-0.28*grit-0.12*fleck);
    if (p_coat > 0.5) {
      float drift = p_depth*(0.055+0.116*grit+0.019*fleck)*(0.36+0.64*smoothstep(0.0,0.22,along));
      float bank = d - rad*0.7 - drift + 0.085*smoothstep(0.81,1.0,along);
      float edge = max(bank,uv.x-p_front+0.15*(grit-0.5)+0.07*(fleck-0.5));
      edge = max(edge,0.14-length(h*vec2(0.9,1.0)));
      float ridges = sin(44.0*(uv.y+0.038*sin(uv.x*11.0)+grit*0.027));
      float sun = smoothstep(0.14,0.91,grit+0.18*ridges+0.14*(fleck-0.5));
      vec3 sand = mix(c1,c0,0.45+0.49*sun);
      sand = mix(sand,c2,0.39*step(0.92,fleck)+0.18*sun);
      float rim = edge+wear;
      return vec4(inked(sand,rim*3.8),fillw(rim,0.12));
    }
    float crossBody = abs(side)/max(rad,0.008);
    float diamond = abs(fract(11.0*along+0.3)-0.5)*2.0+crossBody;
    float scales = smoothstep(0.57,0.66,diamond);
    vec3 skin = mix(c1*0.52,c0,scales);
    skin = mix(skin,c2,0.78*(1.0-smoothstep(0.06,0.16,abs(diamond-0.78))));
    skin *= 1.0-0.38*smoothstep(0.5,1.0,crossBody);
    if (head < d-rad) {
      vec2 eye = vec2(h.x-0.026,abs(h.y)-p_girth*0.61);
      skin = mix(c0,c1,0.75*smoothstep(0.01,0.1,abs(h.y)));
      skin = mix(skin,c2,fillw(length(eye)-0.033,0.035));
      skin = mix(skin,c1*0.13,fillw(length(eye*vec2(1.75,1.0))-0.021,0.025));
    }
    float tongue = min(twig(h,vec2(0.09,0.0),vec2(0.207,0.0)),
                       twig(vec2(h.x,abs(h.y)),vec2(0.205,0.0),vec2(0.286,0.044)))-0.012;
    if (tongue < body) skin = c2;
    float edge = min(body,tongue)+wear;
    return vec4(inked(skin,edge*2.8),fillw(edge,0.09));
  }`,
});
