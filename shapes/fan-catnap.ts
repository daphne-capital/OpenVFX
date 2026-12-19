import { defineShape } from '../core/define.ts';

export const braidedMat = defineShape({
  name: 'catnap-mat', about: 'An oval rush mat with a stitched double border and a patch of sun.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, 1.21);
    float r = length(q);
    float d = r - 0.94;
    float sunlight = smoothstep(-0.48, 0.44, uv.y - uv.x * 0.42);
    vec3 rug = mix(c0, c2, 0.12 + 0.26 * sunlight);
    rug = mix(rug, c1, 0.17*sunlight);
    float rim = fillw(0.81-r, 0.09);
    float thread = cos(44.0 * atan(q.y, q.x + 0.0001) + r * 20.0);
    float stitches = stroke(r - 0.875, 0.036) * smoothstep(-0.35, 0.1, thread);
    rug = mix(rug, c1, 0.65 * rim + 0.4 * stroke(r-0.77, 0.014));
    rug = mix(rug, c0, stitches);
    return vec4(inked(rug, d*2.4), fillw(d, 0.17));
  }`,
});

export const curledTabby = defineShape({
  name: 'catnap-tabby', about: 'A dozing striped cat with folded paws, closed eyelids and a tail wrapped around its belly.',
  params: { zoom: 1, rise: 0 },
  glsl: `float oval(vec2 p, vec2 radii) {
    return (length(p / radii) - 1.0) * min(radii.x, radii.y);
  }
  float ear(vec2 p) {
    return max(-p.y, max(p.x + 0.11*p.y, -p.x + 0.84*p.y) - 0.128);
  }
  vec4 shape(vec2 uv) {
    vec2 q = uv/p_zoom + vec2(0.0, 0.105);
    vec2 b = q - vec2(0.16, 0.018);
    float back = oval(b, vec2(0.49, 0.356+p_rise));
    vec3 fur = c0;
    vec3 line = c1 * 0.12;
    float bars = abs(fract((b.x + 0.32*b.y*b.y)*6.5 + 0.5)-0.5);
    float stripes = max(bars*0.15 - 0.036, -back - 0.13 + bars*0.26);
    fur = mix(fur, c1, fillw(max(stripes, -b.y), 0.05)*0.82);
    fur = mix(fur, c2, 0.32 * fillw(oval(b+vec2(0.12, 0.14),vec2(0.32,0.245)),0.1));
    // Wrap the tail from the right flank to a pale, rounded tip below the chin.
    vec2 t = (q-vec2(0.104, 0.01))*vec2(0.65,1.0);
    float a = clamp(atan(t.y, t.x), -1.94, 0.045);
    if (t.x < 0.0 && t.y > 0.0) { a = -1.94; }
    float tail = length(t-0.309*vec2(cos(a),sin(a)))-0.081;
    vec3 plume = mix(c0, c1, 0.7 * smoothstep(0.2, 0.55, cos(16.0*a)));
    plume = mix(plume, c2, fillw(a+1.67,0.1));
    fur = mix(fur, line, fillw(tail-0.013,0.07));
    fur = mix(fur, plume, fillw(tail,0.07));
    vec2 paw = q+vec2(0.32, 0.242);
    float feet = oval(vec2(abs(paw.x)-0.092,paw.y),vec2(0.108,0.069));
    fur = mix(fur, line, fillw(feet-0.013,0.06));
    fur = mix(fur, c2, fillw(feet,0.06));
    vec2 h = q+vec2(0.316,0.008);
    h = vec2(abs(h.x-0.08*h.y), h.y+0.08*h.x);
    float cheek = oval(h,vec2(0.298,0.222));
    vec2 e = h-vec2(0.156,0.068);
    float head = min(ear(e), cheek);
    vec3 face = mix(c0, c1, fillw(ear((e-vec2(0.034,0.036))*1.65),0.07));
    float bib = oval(h-vec2(0.05,-0.106),vec2(0.115,0.093));
    face = mix(face, c2, fillw(bib,0.065));
    float brow = min(h.x*0.63+0.104, abs(h.x-0.087)*0.72 + 0.133);
    face = mix(face, c1, 0.74*fillw(max(brow-h.y, h.y-0.231),0.055));
    float dx = h.x - 0.137;
    float lidWidth = max(0.022, 0.56*PIXEL);
    float lids = max(abs(h.y - 0.003 - 6.9*dx*dx)-lidWidth, abs(dx)-0.071);
    float nose = max(h.y+0.061, h.x-0.046-(h.y+0.061)*0.94);
    float smile = max(abs(length(h-vec2(0.036,-0.092))-0.037)-0.008, h.y+0.101);
    face = mix(face, line, fillw(min(lids,min(nose,smile)),0.029));
    fur = mix(fur, line, fillw(head-0.017,0.07));
    fur = mix(fur, face, fillw(head,0.08));
    float outline = min(min(back,head),min(feet,tail));
    fur = mix(line,fur,fillw(outline+0.003,0.05));
    float whiskers = max(abs(abs(h.y+0.096)-0.024-(h.x-0.23)*0.17)-0.006, abs(h.x-0.269)-0.084);
    fur = mix(fur,line,fillw(whiskers,0.034));
    return vec4(inked(fur,outline*3.0),fillw(min(outline-0.012,whiskers),0.06));
  }`,
});

export const fanProjection = defineShape({
  name: 'catnap-fan', about: 'A foreshortened ceiling fan shadow, with narrow roots and round paddle ends.',
  params: { count: 3, hub: 0.44, breadth: 0.15, depth: 0.49, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = (uv - vec2(0.115,p_hub))*vec2(1.0,1.12);
    float stepAngle = 6.2831853 / p_count;
    float a = mod(atan(v.y,v.x+0.00001) + p_angle + 0.5*stepAngle,stepAngle) - 0.5*stepAngle;
    vec2 q = length(v)*vec2(cos(a),sin(a));
    float along = clamp(q.x,0.0,1.09);
    float w = mix(0.036,p_breadth,smoothstep(0.135,0.55,along));
    float blade = length(vec2(q.x-along, q.y-0.063*along*along))-w;
    float d = min(length(v)-0.127,blade);
    float field = length(uv*vec2(1.0,1.21))-0.94;
    float cover = (1.0-smoothstep(-0.036,0.04,d))*fillw(field,0.12);
    float spindle = 1.0-smoothstep(0.09,0.16,length(v));
    // In stepped palettes an opaque paddle would wipe out the face beneath it.
    // Keep the screen-door shadow and deepen its dots instead of filling the gaps.
    vec3 tint = mix(c0,c1,0.76);
    if (PIXEL > 0.0) {
      return vec4(tint * (1.25-p_depth), (0.25+0.46*p_depth+0.08*spindle)*cover);
    }
    return vec4(tint*0.54,(p_depth+0.12*spindle)*cover);
  }`,
});
