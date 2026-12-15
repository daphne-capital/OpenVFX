/** One automatic update per animation frame. A callback may stop, restart or dispose its own host. */
export function frameClock(tick: (dt: number) => void) {
  let active: (() => void) | undefined;
  let disposed = false;
  return {
    get disposed() { return disposed; },
    start(): () => void {
      if (disposed) return () => {};
      if (active) return active;
      let last = performance.now();
      const stop = () => {
        if (active !== stop) return;
        active = undefined;
        cancelAnimationFrame(raf);
      };
      const loop = (now: number) => {
        if (active !== stop) return;
        tick(Math.max(0, Math.min(0.1, (now - last) / 1000)));
        last = now;
        if (active === stop) raf = requestAnimationFrame(loop);
      };
      let raf = requestAnimationFrame(loop);
      active = stop;
      return stop;
    },
    dispose() {
      disposed = true;
      active?.();
    },
  };
}
