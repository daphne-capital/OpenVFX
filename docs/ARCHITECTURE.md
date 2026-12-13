# Project layout

[Overview](../README.md) · [Catalogue](../catalog/README.md) · [Host integration plan](INTEGRATIONS.md)

## What belongs where

| Path | Responsibility | Current state |
| --- | --- | --- |
| [catalog/domains](../catalog/domains/) | Source JSON for each domain, family and idea | 20 domains |
| [catalog/guide](../catalog/guide/) | Human-readable companion pages with links to individual briefs | First edition |
| [schema](../schema/) | JSON Schema and controlled terms | Version 1 |
| [crates/atlas](../crates/atlas/) | Read, validate, search and combine brief suggestions | Initial reader and tests |
| [crates/openvfx](../crates/openvfx/) | Sample the state of an effect at a chosen time and seed | Draft types and drawing helpers, empty preset list |
| [crates/raster](../crates/raster/) | Reference frames and transparent exports | Reserved |
| [crates/bridge](../crates/bridge/) | Native C interface and WebAssembly packaging | Reserved |
| [crates/cli](../crates/cli/) | Future command-line inspection and export | Version banner only |
| [scripts](../scripts/) | Optional local development setup | PowerShell environment helper |

The Cargo workspace keeps the full catalogue separate from the game-facing sampler. A future game can take only the code and textures it needs. A host can choose its renderer, and an offline exporter can request a frame directly.

## How a concept becomes an effect

1. **Idea.** Describe the visible sequence. Name its scale, trigger or time behavior and the controls that matter.
2. **Study.** Pick reference moments and sketch the simplest recognizable motion. Check how the silhouette reads over light and dark surfaces.
3. **Recipe.** Define parameters, units, limits, timing and a repeatable seed. Record what a reduced-motion version preserves.
4. **Playable preset.** Ship working code, a preview and tests for seeking, looping, memory use and representative devices. Link back to the originating idea.
5. **Host support.** Document exactly which combinations of engine, platform and renderer have passed an integration test.

Every current catalogue entry is at the idea stage. The stages above are a proposed route for development.

## Design questions for the pilot

- Can a familiar movement and a physically impossible one use the same timing model?
- Can a renderer request time 2.0, then 0.5, then 2.0 again and reproduce the first result?
- What needs scene depth, lights, geometry or an input image? Which effects can use transparent frames?
- What does a minimum build cost in bytes, frame time and peak memory on a phone and an integrated GPU?

Select a GPU backend after testing the pilot with an existing host. No rendering backend is locked in.
