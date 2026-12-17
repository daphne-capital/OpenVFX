// OpenGames Stage2D supplies a texture rather than a canvas. Shrink it on the GPU before reading any pixels.
import type { BackdropProbe } from '../../core/backdrop.ts';
import { HEIGHT, WIDTH, inView, pixelsProbe, unavailable } from './backdrop-probe.ts';

export function textureProbe(gl: WebGL2RenderingContext) {
  let src: WebGLFramebuffer | null = null;
  const levels = new Map<number, { fb: WebGLFramebuffer; color: WebGLRenderbuffer }>();
  function level(scale: number): WebGLFramebuffer | null {
    const existing = levels.get(scale);
    if (existing) return existing.fb;
    const fb = gl.createFramebuffer();
    const color = gl.createRenderbuffer();
    if (!fb || !color) {
      gl.deleteFramebuffer(fb);
      gl.deleteRenderbuffer(color);
      return null;
    }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, WIDTH * scale, HEIGHT * scale);
    gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    if (gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(fb);
      gl.deleteRenderbuffer(color);
      return null;
    }
    levels.set(scale, { fb, color });
    return fb;
  }
  let bytes: Uint8Array<ArrayBuffer> | undefined;
  return {
    read(scene: WebGLTexture | null, width: number, height: number, view: Float32Array): BackdropProbe {
      if (!scene || width <= 0 || height <= 0 || gl.isContextLost()) return unavailable;
      const read = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
      const draw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
      const buffer = gl.getParameter(gl.RENDERBUFFER_BINDING);
      const scissor = gl.isEnabled(gl.SCISSOR_TEST);
      // A stage can leave a pack buffer or a subrectangle bound. readPixels into a typed array needs neither.
      // Each row is 256 bytes, already aligned for every legal PACK_ALIGNMENT.
      const pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
      const stride = gl.getParameter(gl.PACK_ROW_LENGTH);
      const rows = gl.getParameter(gl.PACK_SKIP_ROWS);
      const pixels = gl.getParameter(gl.PACK_SKIP_PIXELS);
      try {
        src ??= gl.createFramebuffer();
        if (!src) return unavailable;
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src);
        gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
        if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return unavailable;
        if (scissor) gl.disable(gl.SCISSOR_TEST);
        // Each 2:1 linear blit averages a 2x2 box. Cap the pyramid at 512x320 even for a 4K source.
        let scale = 1;
        while (scale < 8 && width >= 2 * scale * WIDTH && height >= 2 * scale * HEIGHT) scale *= 2;
        for (; scale >= 1; scale /= 2) {
          const dst = level(scale);
          if (!dst) return unavailable;
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst);
          gl.blitFramebuffer(0, 0, width, height, 0, 0, WIDTH * scale, HEIGHT * scale, gl.COLOR_BUFFER_BIT, gl.LINEAR);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, dst);
          width = WIDTH * scale;
          height = HEIGHT * scale;
        }
        bytes ??= new Uint8Array(WIDTH * HEIGHT * 4);
        if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        if (stride) gl.pixelStorei(gl.PACK_ROW_LENGTH, 0);
        if (rows) gl.pixelStorei(gl.PACK_SKIP_ROWS, 0);
        if (pixels) gl.pixelStorei(gl.PACK_SKIP_PIXELS, 0);
        gl.readPixels(0, 0, WIDTH, HEIGHT, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        return inView(pixelsProbe(bytes, WIDTH, HEIGHT, true), view, true);
      } finally {
        // Do not keep a stage-owned texture alive, including on an incomplete framebuffer or a failed read.
        if (src) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src);
          gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
        }
        if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack);
        if (stride) gl.pixelStorei(gl.PACK_ROW_LENGTH, stride);
        if (rows) gl.pixelStorei(gl.PACK_SKIP_ROWS, rows);
        if (pixels) gl.pixelStorei(gl.PACK_SKIP_PIXELS, pixels);
        if (scissor) gl.enable(gl.SCISSOR_TEST);
        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, draw);
      }
    },
    dispose() {
      if (src) gl.deleteFramebuffer(src);
      for (const { fb, color } of levels.values()) {
        gl.deleteFramebuffer(fb);
        gl.deleteRenderbuffer(color);
      }
      levels.clear();
    },
  };
}
