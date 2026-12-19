// One full-screen draw updates all z slices. Coordinates are in voxels, y up;
// only the ray pass flips y, so readPixels yields top-down frames.
import { jets, type JetPlan } from './simbake-jets.ts';

import { lightVolume, type Lobes } from './simbake-light.ts';

type Plan = {
  preset: string; cell: number; frames: number;
  solver: {
    grid: [number, number, number]; steps: number; warmup: number; overlap: number; pressureIterations: number;
    y: number; radius: number; speed: number; rise: number; buoyancy: number; curl: number; cooling: number;
    retention: number; opacity: number; heat: number; burst: number; drag: number;
    lift: number; bend: number; radial: number; flatten: number;
    emitters: number[][]; phase: number; noiseSeed: number;
  };
};
const vertex = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`;

const common = `
uniform highp sampler2D a,b;
uniform highp sampler3D noiseField;
uniform float tick;
layout(location=0) out vec4 result;
const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
const vec2 atlas=size.xy*vec2(8,size.z/8.);
vec3 voxel(){
  vec2 tile=floor(gl_FragCoord.xy/size.xy);
  return vec3(mod(gl_FragCoord.xy,size.xy),tile.y*8.+tile.x+.5);
}
vec2 address(vec3 p){
  float z=floor(p.z);
  return (p.xy+vec2(mod(z,8.),floor(z/8.))*size.xy)/atlas;
}
vec4 at(sampler2D f, vec3 p){ return textureLod(f,address(clamp(p,vec3(.5),size-.5)),0.); }
vec4 sampleGrid(sampler2D f,vec3 p){
  p=clamp(p,vec3(.5),size-.5);
  float t=fract(p.z-.5);
  return mix(at(f,p-.5*Z),at(f,p+.5*Z),t);
}
vec3 noise3(vec3 p){return textureLod(noiseField,p/32.,0.).rgb*2.-1.;}
`;

// Semi-Lagrangian transport, with an RK2 backtrace shared by velocity and scalars.
const transport = `
uniform vec4 jets[9];
layout(location=1) out vec4 dye;
void main(){
  vec3 p=voxel();
  vec3 q=p-sampleGrid(a,p-.5*at(a,p).xyz).xyz;
  vec3 v=sampleGrid(a,q).xyz*drag;
  vec2 m=sampleGrid(b,q).xy*vec2(retention,cooling);
  // Absorbing shell: the clamped pressure stencil otherwise traps matter at the lid.
  vec3 margin=min(p,size-p);
  m*=smoothstep(0.,9.,min(margin.x,margin.z))*smoothstep(0.,12.,size.y-p.y);
  float column=exp(-dot(p.xz-size.xz*.5,p.xz-size.xz*.5)/(radius*radius*5.));
  vec3 n=noise3(p*.136-tick*vec3(.012,.11,.03));
  v+=vec3(0.,buoyancy*(m.y+.34*m.x),0.)+n*min(1.,m.x*3.)*.17;
  if(radial==0.){
    v.y+=lift*column*(1.+.52*sin(.21*tick+phase));
    v.x+=bend*column*sin(.23*p.y-.116*tick+phase);
  }
  if(burst==0. || tick<burst){
    float t=tick*.22+phase;
    vec3 origin=vec3(size.x*.5,baseY,size.z*.5);
    origin.xz+=vec2(sin(t),cos(.64*t))*radius*.23;
    for(int i=0;i<9;i++){
      vec4 j=jets[i];
      vec3 axis=j.xyz;
      if(flatten>0.) axis*=vec3(1.19,.53,1.);
      float expansion=radial*speed*tick*.34;
      float r=radius*j.w+expansion*(i==0?1.28:.43);
      vec3 d=p-origin-axis*(radius*.69+expansion);
      if(flatten>0.) d.y*=1.27;
      float w=1.-smoothstep(.12,1.,length(d+n*r*.34)/r);
      float pulse=.84+.16*sin(t*2.+float(i)*4.);
      vec3 force=vec3(.28*cos(t),rise*pulse,.21*sin(t))+speed*(axis+d/r*.7);
      v=mix(v,force+n*.75,w*.83);
      m=max(m,vec2(1.,heat*pulse)*w*(1.+n.x*.37));
    }
  }
  result=vec4(v,0.); dye=vec4(m,0.,0.);
}`;
const derivatives = `
void main(){
  vec3 p=voxel();
  vec3 dx=at(a,p+X).xyz-at(a,p-X).xyz;
  vec3 dy=at(a,p+Y).xyz-at(a,p-Y).xyz;
  vec3 dz=at(a,p+Z).xyz-at(a,p-Z).xyz;
  result=.5*vec4(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x,dx.x+dy.y+dz.z);
}`;
const confine = `
float spin(vec3 p){return length(at(b,p).xyz);}
void main(){
  vec3 p=voxel();
  vec3 grad=vec3(spin(p+X)-spin(p-X),spin(p+Y)-spin(p-Y),spin(p+Z)-spin(p-Z));
  vec3 force=cross(grad/(length(grad)+.001),at(b,p).xyz);
  result=vec4(at(a,p).xyz+curl*force,0.);
}`;
const pressure = `
float h(vec3 p){return at(a,p).x;}
void main(){
  vec3 p=voxel();
  float sum=h(p+X)+h(p-X)+h(p+Y)+h(p-Y)+h(p+Z)+h(p-Z);
  result=vec4((sum-at(b,p).w)/6.,0.,0.,0.);
}`;
const project = `
float h(vec3 p){return at(b,p).x;}
void main(){
  vec3 p=voxel();
  vec3 grad=vec3(h(p+X)-h(p-X),h(p+Y)-h(p-Y),h(p+Z)-h(p-Z));
  result=vec4(at(a,p).xyz-.5*grad,0.);
}`;

// Integrate extinction toward a high, slightly camera-left key once per voxel.
const shade = `
void main(){
  vec3 p=voxel(); vec2 m=at(a,p).xy;
  float depth=0.;
  if(m.x>.001) for(int i=0;i<30;i++){
    p+=vec3(-.65,1.8,-.43);
    if(p.y>=size.y) break;
    depth+=sampleGrid(a,p).x;
  }
  result=vec4(m,exp(-depth*opacity*2.6),0.);
}`;
const ray = `
void main(){
  vec2 uv=gl_FragCoord.xy/cell;
  vec2 xy=vec2(uv.x,1.-uv.y)*size.xy;
  vec3 accum=vec3(0.);
  for(float z=.5;z<size.z;z+=1.){
    vec3 p=vec3(xy,z);
    vec3 drift=vec3(.08,tick*.72,.12*tick);
    vec3 n=noise3((p-drift)*.32);
    vec3 fine=noise3((p-drift)*.84+n*.45);
    vec3 m=sampleGrid(a,p+n*1.42+fine*.57).xyz;
    float density=max(0.,m.x*(1.+.56*n.x+.33*fine.z)-.009);
    float weight=(1.-accum.x)*(1.-exp(-density*opacity));
    accum+=weight*vec3(1.,m.y*(.91+.26*fine.y),m.z);
  }
  vec2 edge=min(xy,size.xy-xy);
  float top=size.y-xy.y-abs(xy.x-size.x*.5)*.25;
  float mask=smoothstep(.8,6.,edge.x)*smoothstep(.8,6.,xy.y)*smoothstep(1.,19.,top);
  if(burst>0.) mask*=1.-smoothstep(45.,63.,tick);
  float alpha=accum.x*mask;
  result=alpha<.5/255. ? vec4(0.) : vec4(alpha,accum.yz/max(.0001,accum.x),alpha);
}`;

// Optional consumer of the unprojected dye atlas. Ordinary sheet bakes keep the same lighting and ray passes.
export function simulate({ solver: s, cell }: Plan, capture?: (gl: WebGL2RenderingContext, dye: WebGLTexture, tick: number) => Uint8Array, lighting?: Lobes[]) {
  const gl = document.createElement('canvas').getContext('webgl2', { antialias: false });
  if (!gl?.getExtension('EXT_color_buffer_float')) throw new Error('WebGL2 floating-point targets unavailable; try --software');
  gl.disable(gl.DITHER);
  const [x, y, z] = s.grid;
  const width = x * 8, height = y * z / 8;
  const target = (output = false) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, output ? gl.RGBA8 : gl.RGBA16F, output ? cell : width, output ? cell : height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  };
  // texStorage is zero-initialised in WebGL; keep the previous pressure as a warm start.
  const velocity = target(), advected = target(), confined = target(), curlDiv = target();
  const dye = [target(), target()] as const, pressures = [target(), target()] as const;
  const lit = target(), pixels = target(true);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
  const noise = new Uint8Array(32 ** 3 * 4);
  let seed = s.noiseSeed;
  for (let i = 0; i < noise.length; i++) noise[i] = (seed = Math.imul(seed, 1664525) + 1013904223) >>> 24;
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  const constants = `const vec3 size=vec3(${s.grid.join(',')});\n` + Object.entries({ ...s, cell, baseY: s.y })
    .filter(([, value]) => typeof value === 'number')
    .map(([key, value]) => `const float ${key}=float(${value});`).join('\n');
  const shader = (type: number, source: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, source); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'Shader compilation failed');
    return sh;
  };
  const vs = shader(gl.VERTEX_SHADER, vertex);
  let tick = 0;
  function pass(source: string) {
    const g = gl!;
    const program = g.createProgram();
    g.attachShader(program, vs);
    g.attachShader(program, shader(g.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${constants}\n${common}\n${source}`));
    g.linkProgram(program);
    if (!g.getProgramParameter(program, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(program) ?? 'Shader link failed');
    g.useProgram(program);
    ['a','b',null,'noiseField'].forEach((name, i) => { if (name) g.uniform1i(g.getUniformLocation(program, name), i); });
    g.uniform4fv(g.getUniformLocation(program, 'jets[0]'), s.emitters.flat());
    const time = g.getUniformLocation(program, 'tick');
    return (dest: WebGLTexture, inputs: WebGLTexture[], second: WebGLTexture | null = null) => {
      g.useProgram(program); g.uniform1f(time, tick);
      inputs.forEach((texture, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, texture); });
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, dest, 0);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, second, 0);
      g.drawBuffers(second ? [g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1] : [g.COLOR_ATTACHMENT0]);
      g.viewport(0, 0, dest === pixels ? cell : width, dest === pixels ? cell : height);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
  }
  const move = pass(transport), measure = pass(derivatives), swirl = pass(confine);
  const relax = pass(pressure), subtract = pass(project), light = pass(shade), march = pass(ray);
  const volume = lighting && new Float32Array(width * height * 4);
  const samples: Uint8Array[] = [];
  for (; tick < s.warmup + s.steps + s.overlap; tick++) {
    const matter = dye[1 - tick % 2]!;
    move(advected, [velocity, dye[tick % 2]!], matter);
    measure(curlDiv, [advected]);
    swirl(confined, [advected, curlDiv]);
    measure(curlDiv, [confined]);
    for (let i = 0; i < s.pressureIterations; i++) relax(pressures[1 - i % 2]!, [pressures[i % 2]!, curlDiv]);
    subtract(velocity, [confined, pressures[s.pressureIterations % 2]!]);
    if (tick < s.warmup) continue;
    if (capture) { samples.push(capture(gl, matter, tick)); continue; }
    light(lit, [matter]);
    if (volume) {
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, volume);
      lighting!.push(lightVolume(volume, s.grid, s.opacity));
    }
    march(pixels, [lit]);
    const data = new Uint8Array(cell * cell * 4);
    gl.readPixels(0, 0, cell, cell, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const error = gl.getError();
    if (error || gl.isContextLost()) throw new Error(`WebGL error ${error} at step ${tick}`);
    samples.push(data);
  }
  return samples;
}

// Blend heat and lighting weighted by coverage, then return to straight data.
export function mixFrames(a: Uint8Array, b: Uint8Array, t: number, panel = false) {
  if (!t) return a;
  const out = new Uint8Array(a.length);
  for (let i = 0; i < out.length; i += 4) {
    const coverage = panel ? i+3 : i;
    const u = a[coverage]! * (1 - t), v = b[coverage]! * t;
    out[i] = out[i + 3] = Math.round(u + v);
    if (out[i]) for (let k = panel ? 0 : 1; k <= 2; k++) out[i+k] = Math.round((a[i+k]! * u + b[i+k]! * v) / (u + v));
  }
  return out;
}

export function resample(samples: Uint8Array[], steps: number, overlap: number, count: number, panel = false) {
  const sequence = samples.slice(0, steps);
  for (let i = 0; i < overlap; i++) {
    const t = i / overlap;
    sequence[i] = mixFrames(samples[steps + i]!, samples[i]!, t*t*(3-2*t), panel);
  }
  return Array.from({ length: count }, (_, i) => {
    const time = overlap ? steps*i/count : (steps-1)*i/(count-1);
    const j = Math.floor(time);
    return mixFrames(sequence[j]!, sequence[(j+1) % steps]!, time-j, panel);
  });
}

let frames: Uint8Array[], cell: number, preset: string;
function isJet(plan: Plan | JetPlan): plan is JetPlan { return 'model' in plan.solver; }
let panels: Uint8Array[][] = [];
export function run(plan: Plan | JetPlan, sixWay = false) {
  cell = plan.cell;
  preset = plan.preset;
  const lighting: Lobes[] | undefined = sixWay ? [] : undefined;
  const steps = isJet(plan) ? plan.frames : plan.solver.steps, overlap = plan.solver.overlap;
  frames = isJet(plan) ? jets(plan, lighting) : resample(simulate(plan, undefined, lighting), steps, overlap, plan.frames);
  panels = lighting ? [0, 1].map(side => {
    const samples = lighting.map(pair => pair[side]!);
    return isJet(plan) ? samples : resample(samples, steps, overlap, plan.frames, true);
  }) : [];
  if (!plan.solver.overlap) {
    for (const sequence of [frames, ...panels]) {
      sequence[0]!.fill(0);
      sequence[sequence.length - 1]!.fill(0);
    }
  }
}
export function frame(index: number, side?: number) {
  const bytes = (side === undefined ? frames : panels[side]!)[index]!;
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i+8192));
  return btoa(text);
}
export function preview() {
  const sheet = document.createElement('canvas'), tile = document.createElement('canvas');
  const n = Math.min(40, frames.length), side = Math.min(cell, 156, Math.floor(2400/n));
  sheet.width = n*side; sheet.height = 2*side; tile.width = tile.height = cell;
  const ctx = sheet.getContext('2d')!, brush = tile.getContext('2d')!;
  const image = brush.createImageData(cell, cell), data = image.data;
  const cool = ['droplets', 'crown', 'shock', 'energy'].includes(preset);
  const smoke = cool ? [22, 65, 122] : ['dust', 'dust-ring'].includes(preset) ? [148, 108, 74] : [78, 84, 98];
  const mid = cool ? [46, 161, 226] : [248, 71, 14], hot = cool ? [223, 255, 255] : [255, 247, 176];
  for (let col = 0; col < n; col++) {
    const src = frames[Math.round(col*(frames.length-1)/(n-1))]!;
    for (let i = 0; i < src.length; i += 4) {
      const h = Math.max(0, (src[i+1]! / 255 - .24) / .76), light = .39 + src[i+2]! / 177;
      for (let k = 0; k < 3; k++) {
        data[i+k] = h < .5 ? smoke[k]!*light*(1-2*h) + mid[k]!*2*h : mid[k]!*(2-2*h) + hot[k]!*(2*h-1);
      }
      data[i+3] = src[i]!;
    }
    brush.putImageData(image, 0, 0);
    ['#151821', '#e7e5df'].forEach((bg, row) => {
      ctx.fillStyle = bg; ctx.fillRect(col*side, row*side, side, side);
      ctx.drawImage(tile, col*side, row*side, side, side);
    });
  }
  return sheet.toDataURL('image/jpeg', .94).split(',')[1];
}
