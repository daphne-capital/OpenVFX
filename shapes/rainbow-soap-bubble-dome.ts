import { defineShape } from '../core/index.ts';

// Above the waterline the outline is circular. Below it the same surface
// projects into the shallow ellipse where the film meets the water.
export const soapFilm = defineShape({
  name: 'soap-film-cap',
  about: 'A transparent cap with travelling interference fringes and a receding tear.',
  params: { foot: 1, phase: 0, fringe: 1, thickness: 0.06, tear: 0, flat: 0, spectrum: 1, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    uv.y += (1.0-p_foot)*0.32;
    uv /= 0.88;
    vec2 q = uv / 0.9;
    q.y /= q.y < 0.0 ? p_foot : 1.0;
    float r = length(q);
    float z = sqrt(max(0.0, 1.0-r*r));
    float a = atan(q.y, q.x + 0.00001);
    float swash = sin(4.0*q.x + 2.0*z + p_phase) + 0.48*sin(7.0*q.y - p_phase);
    float f = (1.2*z + 0.66*q.y + 0.17*swash) * p_fringe;
    float phase = 6.28318*f + p_phase + 1.5*q.x;
    vec3 weights = 0.5 + 0.5*cos(vec3(phase, phase-2.0944, phase+2.0944));
    weights *= weights * weights;
    vec3 film = (c0*weights.x+c1*weights.y+c2*weights.z) / max(0.01,weights.x+weights.y+weights.z);
    // Split the reflected light around its neutral axis, leaving recolours intact.
    vec3 axis = normalize(vec3(1.0));
    float turn = p_spectrum * (2.5*sin(a*2.0+p_phase*0.5) + 2.0*z);
    film = clamp(film*cos(turn)+cross(axis,film)*sin(turn)+axis*dot(axis,film)*(1.0-cos(turn)),0.0,1.0);
    float line = p_thickness*(1.0+0.35*sin(3.0*a+p_phase));
    float edge = stroke(r-1.0+line*0.45, max(line,PIXEL));
    float lace = abs(z-0.40-0.085*swash);
    float curl = fillw(lace-line*0.86,0.08)*smoothstep(-0.4,0.4,q.x-q.y);
    float wash = (0.07+0.55*pow(min(1.0,r),4.0)+0.15*pow(0.5+0.5*cos(phase),3.0))*fillw(r-1.0,0.08);
    float envelope = max(edge,max(curl,mix(wash,0.0,p_flat)));
    float cut = p_tear*2.6 - 0.12 - length(uv-vec2(0.62,0.63)) + 0.042*sin(11.0*a+3.0*p_phase);
    float lip = stroke(cut,0.045)*fillw(r-1.0,0.06)*smoothstep(0.02,0.13,p_tear);
    float gleam = fillw(length(vec2((a-2.23)*0.3,r-0.76))-0.11*p_glint,0.08)*step(0.01,p_glint);
    float surface = max(gleam,envelope)*fillw(r-1.035,0.04)*fillw(cut,0.04);
    return vec4(mix(film,c2,max(lip,gleam)),max(lip,surface));
  }`,
});

export const soapReflection = defineShape({
  name: 'soap-window-reflection',
  about: 'A pair of curved window reflections and a pinpoint on a soap film.',
  params: { shine: 1, tilt: 0, tear: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y, uv.x+0.00001) - p_tilt;
    float r = length(uv);
    float d = length(vec2((a-2.23)*0.26, r-0.73)) - 0.075*p_shine;
    float sliver = length(vec2((a-2.30)*0.145, r-0.838)) - 0.028*p_shine;
    float bead = length(uv-vec2(-0.704,0.25)) - 0.046*p_shine;
    float cut = p_tear*2.6-length(uv-vec2(0.62,0.63));
    float glint = min(d,min(sliver,bead));
    return vec4(mix(c0,c1,0.22),fillw(max(cut,glint),0.055));
  }`,
});
