// Effects by words in a web page, for the script-tag runtime (openvfx.js): find(words) reads the registry's split
// keyword index (registry/k/v1/) over HTTP, load(id) adds one effect's script to the page once, and play(fx, words,
// options) does both and plays the best match with the options its words and preset ask for.
//
//   <script src="https://openvfx.ai/registry/dist/v0/openvfx.js"></script>
//   const host = OpenVFX.mountCanvas(canvas, { theme: OpenVFX.neon, effects: OpenVFX.EFFECTS });
//   host.start();
//   OpenVFX.play(host.vfx, 'red explosion', { x: 320, y: 180 });
//
// The effect scripts are found beside the runtime (classic/effects/<category>/<name>.js) and the index two folders up
// (<registry>/k/v1/), both from the address the runtime was loaded from; `scripts` and `index` options say otherwise.
import { findIndexed, playOptions } from '../../core/find.ts';
import type { FindManifest, FindStore, Match } from '../../core/find.ts';
import type { EffectDef, Element, Handle, PlayOptions, Theme } from '../../core/types.ts';

const ID = /^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/;

export interface KeywordOptions {
  /** The keyword index folder (ends in /k/v1/). Default: beside the runtime's registry. */
  index?: string;
  /** The folder holding classic/effects/ (the runtime's own folder by default). */
  scripts?: string;
  /** How many matches find() gives. Default 5. */
  limit?: number;
}

/** What a page needs of a player: play, and add when it has it (every player from createVfx does). */
interface Plays {
  play(effect: string | EffectDef, options?: PlayOptions): Handle;
  add?(effects: EffectDef | readonly EffectDef[]): EffectDef[];
}

/** A script element as far as load() uses one: a fake document in a test gives the same. */
interface ScriptLike { src: string; async: boolean; onload: (() => void) | null; onerror: (() => void) | null }
interface DocumentLike {
  createElement(tag: 'script'): ScriptLike;
  head?: { appendChild(node: ScriptLike): unknown } | null;
  documentElement?: { appendChild(node: ScriptLike): unknown } | null;
}

export interface KeywordRuntime {
  /** The best matches for words, best first: effects and presets, each with the plain options its words ask for. */
  find(words: string, options?: KeywordOptions): Promise<Match[]>;
  /** Add one effect's script to the page, once however often it is asked for, and resolve with its definition. */
  load(id: string, options?: KeywordOptions): Promise<EffectDef>;
  /**
   * Find words, load the best match's effect, add it to the player and play it with its options laid under yours.
   * Resolves with the handle, or null (and a console warning) when nothing matches.
   */
  play(fx: Plays, words: string, options?: PlayOptions, where?: KeywordOptions): Promise<Handle | null>;
}

export interface KeywordSetup {
  /** The runtime's effect list: each effect script adds its definition to it. */
  effects: EffectDef[];
  themes: readonly Theme[];
  elements: readonly Element[];
  /** The address the runtime was loaded from (document.currentScript.src as it ran), if known. */
  from?: string;
  document?: DocumentLike;
  fetch?: (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
}

export function createKeywords(setup: KeywordSetup): KeywordRuntime {
  const here = (): string | undefined => setup.from;
  const folder = (given: string | undefined, fallback: string, what: string): string => {
    const base = given ?? (here() ? new URL(fallback, here()).href : undefined);
    if (!base) throw new Error(`OpenVFX: cannot tell where the ${what} is, because the runtime was not loaded by a script tag. Pass { ${what === 'keyword index' ? 'index' : 'scripts'}: '<url>/' }.`);
    return base.endsWith('/') ? base : `${base}/`;
  };
  const indexOf = (o?: KeywordOptions): string => folder(o?.index, '../../k/v1/', 'keyword index');
  const scriptsOf = (o?: KeywordOptions): string => folder(o?.scripts, './', 'effect scripts');

  const getJson = async (url: string): Promise<unknown> => {
    const get = setup.fetch ?? (typeof fetch === 'function' ? (u: string) => fetch(u) : undefined);
    if (!get) throw new Error('OpenVFX: this page has no fetch(), so the keyword index cannot be read.');
    const response = await get(url);
    if (!response.ok) throw new Error(`OpenVFX: ${url} answered HTTP ${response.status}.`);
    return response.json();
  };
  const stores = new Map<string, Promise<FindStore>>();
  const storeOf = (index: string): Promise<FindStore> => {
    let store = stores.get(index);
    if (!store) {
      store = (getJson(`${index}manifest.json`) as Promise<FindManifest>).then((manifest) => {
        // Every other file is asked for with the index's revision, so a cache never mixes two builds.
        const files = new Map<string, Promise<unknown>>();
        return {
          manifest,
          get: (path: string) => {
            let got = files.get(path);
            if (!got) {
              got = getJson(`${index}${path}?r=${encodeURIComponent(manifest.revision)}`);
              got.catch(() => files.delete(path));
              files.set(path, got);
            }
            return got;
          },
        };
      });
      store.catch(() => stores.delete(index));
      stores.set(index, store);
    }
    return store;
  };

  const find = async (words: string, o?: KeywordOptions): Promise<Match[]> => findIndexed(String(words ?? ''), await storeOf(indexOf(o)), { limit: o?.limit ?? 5 });

  const loading = new Map<string, Promise<EffectDef>>();
  const installed = (id: string): EffectDef | undefined => setup.effects.find((e) => e.id === id);
  const load = (id: string, o?: KeywordOptions): Promise<EffectDef> => {
    const have = installed(id);
    if (have) return Promise.resolve(have);
    const going = loading.get(id);
    if (going) return going;
    if (!ID.test(String(id))) return Promise.reject(new Error(`OpenVFX: "${String(id)}" is not an effect id.`));
    const doc = setup.document ?? (typeof document === 'object' ? (document as unknown as DocumentLike) : undefined);
    if (!doc) return Promise.reject(new Error(`OpenVFX: load("${id}") needs a web page to add the effect's script to.`));
    const [category, name] = id.split('.');
    let src: string;
    try {
      src = `${scriptsOf(o)}classic/effects/${category}/${name}.js`;
    } catch (error) {
      return Promise.reject(error);
    }
    const promise = new Promise<EffectDef>((resolve, reject) => {
      const script = doc.createElement('script');
      script.async = true;
      script.onload = () => {
        const def = installed(id);
        if (def) resolve(def);
        else reject(new Error(`OpenVFX: ${src} loaded but did not add the effect "${id}".`));
      };
      script.onerror = () => reject(new Error(`OpenVFX: could not load ${src}.`));
      script.src = src;
      (doc.head ?? doc.documentElement)?.appendChild(script);
    });
    // A failed load may be tried again; a loaded one is answered from the effect list from now on.
    promise.catch(() => loading.delete(id));
    loading.set(id, promise);
    return promise;
  };

  const play = async (fx: Plays, words: string, options: PlayOptions = {}, where?: KeywordOptions): Promise<Handle | null> => {
    const [best] = await find(words, { ...where, limit: 1 });
    if (!best) {
      console.warn(`OpenVFX: no effect matches "${String(words)}".`);
      return null;
    }
    const def = await load(best.effect, where);
    const o = playOptions(best, options as Record<string, unknown>, setup.themes, setup.elements) as PlayOptions;
    if (typeof fx.add === 'function') {
      fx.add([def]);
      return fx.play(def.id, o);
    }
    return fx.play(def, o);
  };

  return { find, load, play };
}
