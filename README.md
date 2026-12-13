# OpenVFX

**A field guide to visual effects and the beginnings of a shared Rust library for games and video.**

[Browse all 1,280 ideas](catalog/README.md) · [Project layout](docs/ARCHITECTURE.md) · [Engine integrations](docs/INTEGRATIONS.md) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

**Stage — catalogue and workspace setup.** Explore the ideas directly on GitHub. The Rust catalogue reader is usable. The effects runtime is an early draft with **zero playable presets**. No plugin or editor has shipped.

## Start with a scene

| What you want to see | Open the brief |
| --- | --- |
| A drop about to separate from a tap | [Last Drop on the Tap](catalog/guide/waters.md#last-drop-on-the-tap) |
| A moving band of pressure between clapping hands | [Air Between Palms](catalog/guide/kinetics.md#air-between-palms) |
| A shadow revealing a place the viewer cannot see | [Hauntings and Quiet Mysteries](catalog/guide/liminal.md) |
| A single thread with three ends | [Third End of the Thread](catalog/guide/paradox.md#third-end-of-the-thread) |
| A memory that takes physical form | [Perception](catalog/guide/perception.md) |

The [catalogue](catalog/README.md) spans **20 domains and 160 families**. Its first edition includes 483 observed events, 157 inferred phenomena, 290 designed effects and 350 imagined scenes. Each brief describes the motion and suggests a time behavior, scale, rendering methods and controls. Anyone can propose a missing scene.

## Use the repository

Read the [Markdown guide](catalog/guide/) without installing anything. For structured data, use the [JSON domains](catalog/domains/) and their [schema](schema/domain.schema.json). The [Rust catalogue crate](crates/atlas/) supports text search, filters and pairing an observation with an impossible rule.

To check the workspace, use Rust 1.85 or newer with Cargo.

```sh
git clone https://github.com/daphne-capital/OpenVFX.git
cd OpenVFX
cargo test --workspace --locked
```

## Related projects

- [OpenGames](https://github.com/daphne-capital/OpenGames) is a public browser game engine. Its [OpenVFX notes](https://github.com/daphne-capital/OpenGames/blob/main/docs/OPENVFX.md) describe the optional companion checkout.
- [OpenAssets](https://github.com/daphne-capital/OpenAssets) provides art, models and audio for game scenes. [Preview files on Ant Games](https://antgames.ai/assets/) or search the catalog offline and download individual files with verified checksums.
- GameFactory is the separate production workspace behind [Ant Games](https://antgames.ai/). The catalogue and Rust workspace are independent of private game files.

[Roadmap and handoff](HANDOFF.md) · [Issue tracker](https://github.com/daphne-capital/OpenVFX/issues)
