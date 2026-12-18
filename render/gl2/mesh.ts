import type { Frame, MeshItem } from '../../core/frame.ts';
import { meshUniforms } from '../../core/glsl-mesh.ts';
import { meshGeometry } from '../../core/mesh-geometry.ts';
import type { MeshKind } from '../../core/mesh-geometry.ts';

export function meshBuffers(gl: WebGL2RenderingContext) {
  const buffers = new Map<MeshKind, { vao: WebGLVertexArrayObject | null; points: WebGLBuffer | null }>();
  const transforms = gl.createBuffer();
  const data = new Float32Array(48);
  const zero = new Float32Array(12);
  function bind(kind: MeshKind, instances: Float32Array): void {
    const cached = buffers.get(kind);
    if (!cached) {
      const vao = gl.createVertexArray(), points = gl.createBuffer();
      buffers.set(kind, { vao, points });
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, points);
      gl.bufferData(gl.ARRAY_BUFFER, meshGeometry(kind), gl.STATIC_DRAW);
      for (let i = 0; i < 2; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, transforms);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i + 2);
        gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, 48, i * 16);
        gl.vertexAttribDivisor(i + 2, 1);
      }
    } else {
      gl.bindVertexArray(cached.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, transforms);
    }
    gl.bufferData(gl.ARRAY_BUFFER, instances, gl.DYNAMIC_DRAW);
  }
  return {
    draw(frame: Frame, item: MeshItem, location: WebGLUniformLocation | null) {
      bind(item.geometry, item.instances);
      meshUniforms(frame, item, data);
      gl.uniform4fv(location, data);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, item.vertices / item.count, item.count);
    },
    prime() {
      bind('shards', zero);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, 1);
    },
    dispose() {
      for (const { vao, points } of buffers.values()) { gl.deleteVertexArray(vao); gl.deleteBuffer(points); }
      gl.deleteBuffer(transforms);
    },
  };
}
