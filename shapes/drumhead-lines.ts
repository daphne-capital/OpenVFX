import { defineShape } from '../core/index.ts';

// The top and bottom hoops are identical ellipses separated by the shell depth.
export const drumShell = defineShape({
  name: 'drum-shell',
  about: 'Lacquered drum shell with a rolled bottom hoop and four tension rods.',
  params: { tilt: 0.62, depth: 0.36 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float edge = sqrt(max(0.0, 0.81 - x*x)) * p_tilt;
    float y = uv.y + edge + p_depth*0.5;
    float d = max(x - 0.9, max(-y, y-p_depth));
    float shine = 0.3 + 0.5 * smoothstep(0.0, 1.0, 1.0-abs(uv.x+0.36));
    vec3 wood = mix(c1, c0, 0.25 + 0.22*cos(uv.x*15.0))*shine;
    float band = min(y, p_depth-y);
    vec3 col = mix(wood, mix(c1,c2,0.55), fillw(band-0.063,0.06));
    col = mix(col,c2,stroke(band-0.044,0.019));
    float rod = min(abs(x-0.32),abs(x-0.76));
    float mount = max(rod-0.056, abs(y-p_depth*0.48)-0.19*p_depth);
    col = mix(col,c1*0.38, fillw(min(mount,rod-0.031),0.06));
    col = mix(col,c2,fillw(min(mount+0.021,rod-0.012),0.035));
    return vec4(inked(col,d),fillw(d,0.09));
  }`,
});

export const drumSkin = defineShape({
  name: 'drum-skin',
  about: 'A recessed skin, bright bearing edge and evenly spaced tuning bolts.',
  params: { tilt: 0.62, depth: 0.36 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y-p_depth*0.5)/p_tilt);
    float r = length(q);
    float d = (r-0.93)*p_tilt;
    vec3 skin = mix(c1,c0,0.16 + 0.08*q.y) * (0.39-0.22*r*r);
    vec3 hoop = mix(c0,c2,0.48+0.39*cos(9.0*q.x+q.y*3.0));
    vec3 col = mix(skin,hoop,fillw(0.816-r,0.08));
    col = mix(col,c1*0.26,stroke(r-0.805,0.029));
    col = mix(col,c2,stroke(r-0.776,0.012));
    float a = atan(q.y,q.x+0.00001);
    float bolt = length(vec2(r-0.871,0.174*sin(5.0*a)));
    col = mix(col,c1*0.32,fillw(bolt-0.042,0.05));
    col = mix(col,c2,fillw(bolt-0.021,0.025));
    return vec4(inked(col,d),fillw(d,0.1));
  }`,
});

export const drumLines = defineShape({
  name: 'drum-lines',
  about: 'Travelling stripes bent by two waves with a fixed boundary at the drum hoop.',
  params: { tilt: 0.62, depth: 0.36, count: 7, width: 0.33, bend: 0.24, phase: 0, angle: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,(uv.y-p_depth*0.5)/p_tilt)/0.76;
    float r = length(q);
    float a = p_angle + (PLAY-0.5)*0.34;
    vec2 v = vec2(cos(a),sin(a));
    float x = dot(q,v);
    float y = dot(q,vec2(-v.y,v.x));
    float t = p_phase + PLAY*6.2831853;
    float wave = sin(5.5*x-t+1.8*y) + 0.48*sin(3.0*x+2.0*t-2.6*y);
    float line = (y + p_bend*max(0.0,1.0-r*r)*wave)*p_count*0.5;
    float lane = floor(line+0.5);
    float k = mod(lane,3.0);
    vec3 col = k < 0.5 ? c0 : (k < 1.5 ? c1 : c2);
    float stepSize = 1.52*p_tilt/p_count;
    float dist = abs(line-lane)*stepSize;
    float w = min(0.56*stepSize,max(p_width*stepSize,0.054/max(SIZE.x,1.0)));
    float mask = fillw((r-0.99)*p_tilt,0.05);
    float paint = stroke(dist,0.55*w);
    return vec4(col,paint*mask);
  }`,
});
