import { defineShape } from '../core/define.ts';

// All three passes share a sphere of radius 0.94 in the quad. The two faces
// of the soap film reflect different colours as it drains toward the bottom.
export const soapSkin = defineShape({
  name: 'soap-draining-skin',
  about: 'A transparent shell with interference colours gathered at its lower lip.',
  params: { rim: 0.14, phase: 0, drain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.94;
    float r = length(q);
    float z = sqrt(max(0.0, 1.0 - dot(q,q)));
    float h = q.y + 0.29*z + 0.058*sin(5.0*q.x + p_phase + p_drain);
    float stripe = sin(8.0*h + 4.0*p_drain + p_phase);
    float lip = (1.0-r) / p_rim;
    float breadth = 1.04 - 0.52*q.y + 0.3*stripe;
    vec3 tint = mix(c1,c0,0.5 + 0.46*stripe);
    tint = mix(tint,c2,smoothstep(0.27,0.96,-h + 0.23*stripe));
    float fringe = stroke(1.0-r-0.024, 0.032);
    float band = fillw((lip-breadth)*p_rim,0.25);
    float film = EDGE > 0.2 ? 0.29 + 0.22*r*r + 0.085*stripe : 0.0;
    vec3 rgb = mix(tint,c0,fringe);
    float alpha = max(film,max(band,fringe));
    return vec4(inked(rgb,r-1.0), alpha*fillw(r-1.0,0.2));
  }`,
});

export const soapBlackFilm = defineShape({
  name: 'soap-black-film',
  about: 'A thinning patch on the front hemisphere with a rippling meniscus.',
  params: { reach: 1, tilt: 0.6, curl: 0.08, phase: 0, border: 0.09, tone: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.94;
    vec3 n = vec3(q, sqrt(max(0.0,1.0-dot(q,q))));
    vec3 pole = vec3(0.0,sin(p_tilt),cos(p_tilt));
    // Chord length is monotonic in arc length. Measured on the hemisphere,
    // the contour foreshortens at the limb and disappears behind the rim.
    float arc = length(n-pole);
    float wave = sin(6.0*q.x + 3.0*n.z + p_phase + 2.0*p_reach)
               * cos(5.0*q.y - p_phase) + 0.36*sin(11.0*q.y + 5.0*q.x + p_phase);
    float d = arc - p_reach + p_curl*wave*smoothstep(0.0,0.48,arc);
    float edge = max(d,length(q)-0.96);
    float depth = smoothstep(-0.52,-0.06,d);
    vec3 shade = mix(c0,c1,0.16 + 0.16*n.z + 0.10*wave);
    vec3 body = shade*(p_tone + 0.14*depth + 0.08*(1.0-n.z));
    float belt = smoothstep(-p_border,0.0,d);
    vec3 wet = mix(c1,c2,0.5+0.5*sin(9.0*q.x+6.0*q.y+p_phase));
    vec3 rgb = mix(body,wet,belt);
    return vec4(rgb,fillw(edge,0.22));
  }`,
});

export const soapReflections = defineShape({
  name: 'soap-twin-reflections',
  about: 'A curved window reflection, a small catchlight and a lower crescent.',
  params: { shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.94;
    vec2 w = vec2(0.78*q.x + 0.626*q.y, 0.78*q.y - 0.626*q.x);
    float bow = w.y + 0.66*w.x*w.x;
    float windowD = length(vec2(w.x*0.37,bow-0.76)) - 0.103*p_shine;
    float pin = length(w-vec2(0.32,0.51)) - 0.063*p_shine;
    float crescent = length(vec2((w.x+0.12)*0.16,w.y - 0.66*w.x*w.x + 0.775)) - 0.05*p_shine;
    float d = min(min(windowD,pin),crescent);
    vec3 rgb = w.y > 0.0 ? c0 : mix(c1,c2,0.5+0.5*w.x);
    return vec4(rgb, fillw(max(d,length(q)-0.966),0.14));
  }`,
});
