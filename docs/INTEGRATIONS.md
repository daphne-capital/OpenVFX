# Companion projects and planned integrations

[Overview](../README.md) · [Project layout](ARCHITECTURE.md)

## Linked workspaces

| Consumer | Connection today | First useful test |
| --- | --- | --- |
| [OpenGames](https://github.com/daphne-capital/OpenGames) | [Companion checkout guide](https://github.com/daphne-capital/OpenGames/blob/main/docs/OPENVFX.md) | Draw a sampled effect through an existing browser stage |
| GameFactory | Private workspace with a local OpenVFX guide | Try the same visual cue in a real scene while preserving its art direction |

Checkouts can be siblings. OpenVFX needs no credentials or files from a consumer to build. The links are documentation only. Neither game's build loads this project. Keep unpublished material in its original workspace.

For models, images or audio to use in a host scene, browse [OpenAssets](https://github.com/daphne-capital/OpenAssets) or its [visual library](https://antgames.ai/assets/). Keep downloaded files in the host project and check the [asset license](https://github.com/daphne-capital/OpenAssets/blob/main/LICENSE.txt). OpenVFX has no build dependency on the catalog.

## Target surfaces

| Target | Proposed delivery | Main question to verify |
| --- | --- | --- |
| OpenGames and other web games | Versioned WebAssembly module and TypeScript adapter | Can we pass one batch per frame to the existing renderer and still support offline builds? |
| Native applications | Rust crate and a versioned C interface | Are ownership, memory layout and error handling clear across language boundaries? |
| Unity | C# wrapper and native binaries for each platform | Can Unity own rendering and read a complete frame without per-particle interop? Unity Web needs its own build test. |
| Unreal Engine | Small C++ module linked to the native interface | How should effects receive depth and lighting from the host? |
| Godot | GDExtension adapter | Which targets can share a package and what must be compiled separately? |
| Video and compositing | Transparent frames, then an OpenFX adapter if needed | Does random frame access reproduce timing and preserve alpha and color? |
| Asset-only workflows | Sprite sheets with frame timing, pivot, bounds and alpha metadata | Can a project play a recipe without installing the runtime? |

These are planning notes. No target is certified. Before distributing a build, record the tested platform, engine version, graphics path and known limits.
