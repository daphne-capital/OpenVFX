// The bridge owns this GL context. Use its drawing buffer as scratch before the normal draw. Only the local
// layers go into the small bright pass: neither the scene in a warp nor a full-screen flash can feed it.
import type { Frame } from '../../core/frame.ts';
import type { LightMap } from '../canvas2d/light-map.ts';
import { localLayers } from '../canvas2d/light-pass.ts';
import type { DrawOptions, Gl2Renderer } from './renderer.ts';

const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D picture, field, source;
uniform vec2 axis, strength;
uniform int pass;
void main() {
  if (pass < 2) {
    vec3 sum = vec3(0.0);
    for (int i = -5; i <= 5; ++i) {
      vec2 p = uv + axis * float(i);
      vec3 c = texture(source, p).rgb;
      if (pass == 0) {
        float peak = max(c.r, max(c.g, c.b));
        c = c * c * step(0.22, peak) * texture(field, vec2(p.x, 1.0 - p.y)).a;
      }
      sum += c * (6.0 - abs(float(i)));
    }
    result = vec4(sum / 36.0, 1.0);
    return;
  }
  vec3 halo = strength.x * texture(source, uv).rgb;
  if (strength.y == 0.0) {
    // Without a picture, use the same screen approximation as transparent GL overlays.
    result = vec4(halo, dot(halo, vec3(0.2126, 0.7152, 0.0722)));
    return;
  }
  vec4 scene = texture(picture, uv);
  vec3 light = texture(field, vec2(uv.x, 1.0 - uv.y)).rgb;
  vec3 lit = min(vec3(scene.a), scene.rgb * (1.0 + 0.8 * strength.y * light));
  vec3 screen = lit + (1.0 - lit) * halo;
  // This layer will go back over the original canvas. Do not composite a translucent surface twice.
  float a = scene.a == 1.0 ? 1.0 : dot(halo, vec3(0.2126, 0.7152, 0.0722));
  result = vec4(screen - scene.rgb * (1.0 - a), a);
}`;

export function createGlLightPass(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (shader) {
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn('OpenVFX: light pass unavailable', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const loc = (name: string) => gl.getUniformLocation(program, name);
  const pass = loc('pass'), axis = loc('axis'), strength = loc('strength');
  gl.useProgram(program);
  gl.uniform1i(loc('source'), 0);
  gl.uniform1i(loc('field'), 1);
  gl.uniform1i(loc('picture'), 2);
  const texture = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };
  const field = texture(), source = texture();
  let warped: WebGLTexture | null = null;
  let sw = 0, sh = 0;
  return {
    draw(renderer: Gl2Renderer, frame: Frame, o: DrawOptions, map: LightMap, warp: boolean): number {
      const { width: w, height: h } = map;
      const local = map.bloom ? localLayers(frame) : null;
      const bloom = local?.items.length ? map.bloom : 0;
      const relight = o.scene ? map.relight : 0;
      if (!bloom && !relight) return 0;
      let calls = 0;
      if (local && bloom) {
        gl.viewport(0, 0, w, h);
        // Opaque black preserves the colour of pure additive sprites (their alpha can be zero).
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, 0, w, h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.SCISSOR_TEST);
        renderer.draw(local, { ...o, width: w, height: h, pixelRatio: (o.pixelRatio ?? 1) * h / o.height, scene: null });
        calls += renderer.calls;
      }
      gl.disable(gl.BLEND);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, o.scene ?? field);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, field);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.data);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bloom ? source : field);
      if (bloom) {
        if (sw !== w || sh !== h) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          sw = w; sh = h;
        }
        const step = Math.max(0.75, Math.min(w, h) / 100);
        for (let i = 0; i < 2; i++) {
          gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
          gl.uniform1i(pass, i);
          gl.uniform2f(axis, i ? 0 : step / w, i ? step / h : 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
        calls += 2;
      }
      gl.viewport(0, 0, o.width, o.height);
      gl.uniform1i(pass, 2);
      gl.uniform2f(strength, bloom, relight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (warp && o.scene && relight) {
        // A warp would otherwise paste the original unlit picture over the lit one.
        warped ??= texture();
        gl.bindTexture(gl.TEXTURE_2D, warped);
        gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, o.width, o.height, 0);
        o.scene = warped;
      }
      return calls + 1;
    },
    dispose() {
      gl.deleteProgram(program);
      for (const tex of [field, source, warped]) gl.deleteTexture(tex);
    },
  };
}
