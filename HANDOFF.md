# OpenVFX handoff

**Current phase — project setup and catalogue design.** The owner chose Rust and a separate open-source repository. Keep the early Rust work. The owner wants the structure, range of ideas and setup settled before substantial implementation.

## Start here

1. Inspect the working tree and recent commits before editing. Preserve local changes and coordinate with anyone still finishing the setup.
2. Browse the [idea catalogue](catalog/README.md) and [architecture notes](docs/ARCHITECTURE.md). The initial collection has 1,280 concepts in 160 families across 20 domains. Concepts describe visuals. The runtime preset registry is empty.
3. Check the [integration plan](docs/INTEGRATIONS.md). [OpenGames](https://github.com/daphne-capital/OpenGames) is a separate public consumer. GameFactory is private. Keep private code, assets, local paths, credentials and remote details out of this repository.
4. Review coverage, identify specific missing scenarios or overlapping ideas and propose a small first milestone to the owner. Leave major implementation for the next phase.

## Current state

- The zlib license covers the original code and catalogue in this repository.
- `catalog/domains/` contains the authoritative JSON. `schema/domain.schema.json` defines its format. The human-readable guide offers the same ideas by topic.
- `openvfx-atlas` provides the first catalogue reader and tests. The sampler is an early draft. The renderer, host bridge and CLI are scaffolding. There is no published SDK, Unity package, finished effect or visual editor yet.
- The workspaces can sit side by side. No game should require a Rust install to build. Keep compilation, native packaging and editor integration outside existing game builds until there is an agreed pilot.
- Run `cargo test --workspace --locked` with an installed Rust toolchain. This workspace also supports an optional checkout-local Rust installation in the ignored `.local` directory. If local PowerShell scripts are permitted, dot-source `scripts/local.ps1`. Otherwise enter the following lines in PowerShell from the checkout root when that local installation exists. These variables apply only to the current session.

```powershell
$env:RUSTUP_HOME = Join-Path $PWD '.local/rustup'
$env:CARGO_HOME = Join-Path $PWD '.local/cargo'
$env:Path = "$env:CARGO_HOME\bin;$env:Path"
cargo test --workspace --locked
```

## Suggested decision for the next phase

Choose one ordinary and one impossible effect. Define a recognisable frame, time behavior, user controls, reduced-motion treatment and acceptance tests for each. Verify one recipe both in a browser scene and in a frame export before committing to engine plugins or a large runtime. The technical choices beyond Rust are proposals.
