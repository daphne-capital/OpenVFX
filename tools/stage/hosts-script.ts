// Scripted plays for tools/hosts-check.mjs, run the same way in a game (on the player its host hands the game) and in
// the reference host: chains and groups, a live restyle, follow(), a floor and a clip area. A script is plain data,
// so it can cross into a page; callbacks are written as stand-ins (`followPath`, `onEnd: 'count'`) and made here.
import type { Vfx } from '../../core/player.ts';
import type { Handle, PlayOptions, Step, Styling } from '../../core/types.ts';

/** A path for follow(): [seconds since the script began, x, y, z?] points, in order, joined by straight lines. */
export type Path = readonly (readonly [number, number, number, number?])[];

/** Options as data: `followPath` stands for a follow() callback, `onEnd: 'count'` for one that counts endings. */
export type AsData<T> = Omit<T, 'follow' | 'onEnd' | 'onSignal' | 'theme' | 'element'> & { followPath?: Path; onEnd?: 'count' };

export type Action =
  | { do: 'play'; effect: string; options: AsData<PlayOptions> }
  | { do: 'sequence' | 'compose'; steps: AsData<Step>[]; shared: AsData<Styling & PlayOptions> }
  /** Restyle the handle the script made `index`-th (plays, chains and groups are counted together). */
  | { do: 'style'; index: number; changes: AsData<Styling> }
  | { do: 'step'; dt: number; n: number }
  /** Seconds since the script began. */
  | { do: 'seek'; t: number }
  | { do: 'stop'; index: number };

export interface ScriptResult {
  /** Calls of every `onEnd: 'count'` callback since the script began. */
  ended: number;
  /** Each handle the script made (plays, chains, groups), in order. */
  alive: boolean[];
  active: number;
}

/** Where a path is at time t. */
export function along(path: Path, t: number): [number, number, number?] {
  const at = (p: Path[number]): [number, number, number?] => (p[3] === undefined ? [p[1], p[2]] : [p[1], p[2], p[3]]);
  const first = path[0];
  if (!first) return [0, 0];
  if (t <= first[0]) return at(first);
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (!a || !b) break;
    if (t <= b[0]) {
      const k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1;
      const mid = (p: number, q: number): number => p + (q - p) * k;
      return a[3] === undefined || b[3] === undefined ? [mid(a[1], b[1]), mid(a[2], b[2])] : [mid(a[1], b[1]), mid(a[2], b[2]), mid(a[3], b[3])];
    }
  }
  return at(path[path.length - 1] ?? first);
}

/**
 * One script on one player, begun at `base` on its clock. run() may be called again to go on with the same handles.
 * Chains and groups use the player's own sequence() and compose(): a player without them fails, which is the point.
 */
export class Script {
  private readonly handles: Handle[] = [];
  private ended = 0;
  private readonly vfx: Vfx;
  private readonly base: number;

  constructor(vfx: Vfx, base: number) {
    this.vfx = vfx;
    this.base = base;
  }

  private live<T>(o: AsData<T>): T {
    const { followPath, onEnd, ...rest } = o;
    const out: Record<string, unknown> = { ...rest };
    if (followPath) out.follow = (): [number, number, number?] => along(followPath, this.vfx.time - this.base);
    if (onEnd === 'count') out.onEnd = (): void => { this.ended += 1; };
    return out as T;
  }

  run(actions: readonly Action[]): ScriptResult {
    const vfx = this.vfx;
    for (const a of actions) {
      if (a.do === 'play') this.handles.push(vfx.play(a.effect, this.live<PlayOptions>(a.options)));
      else if (a.do === 'sequence' || a.do === 'compose') {
        const steps = a.steps.map((s) => this.live<Step>(s));
        const shared = this.live<Styling & PlayOptions>(a.shared);
        const made = a.do === 'sequence' ? vfx.sequence?.(steps, shared) : vfx.compose?.(steps, shared);
        if (!made) throw new Error(`this host's player has no ${a.do}()`);
        this.handles.push(made);
      } else if (a.do === 'style') this.handles[a.index]?.style(this.live<Styling>(a.changes));
      else if (a.do === 'step') for (let i = 0; i < a.n; i += 1) vfx.update(a.dt);
      else if (a.do === 'seek') vfx.setTime(this.base + a.t);
      else if (a.do === 'stop') this.handles[a.index]?.stop();
    }
    return { ended: this.ended, alive: this.handles.map((h) => h.alive), active: vfx.active };
  }
}
