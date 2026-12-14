# Contributing to OpenVFX

The most useful contribution right now is a distinct effect that someone could recognize from a short description. Start with the [catalogue](catalog/README.md). Search related domains before proposing a new idea.

## Suggest a scene

Open an [issue](https://github.com/daphne-capital/OpenVFX/issues/new) with a short title, the moment that triggers the effect, what changes on screen and how it ends or repeats. Tell us which controls an artist would reach for first. A person reading the description should be able to sketch two different frames.

For an invented phenomenon, explain the unfamiliar rule and give the viewer a familiar point of reference. For an observation, state what can actually be seen. Use the inferred label for an illustrative model of a hidden process.

## Edit an existing domain

1. Edit the matching [domain JSON](catalog/domains/) using the [schema](schema/domain.schema.json). Keep existing IDs stable. Use a unique lowercase hyphenated ID for a new idea.
2. Give it one realm, one scale, one time behavior, one to three method tags and two to four proposed controls.
3. Update the matching [guide](catalog/guide/), catalogue counts and affected links in the same change. Use original writing and material you can contribute under [the zlib license](LICENSE).
4. Run the checks below. Mention what you checked in your pull request.

```sh
cargo fmt --all -- --check
cargo test --workspace --locked
cargo clippy --workspace --all-targets --locked -- -D warnings
```

The Rust tests cover catalogue parsing, required vocabulary, uniqueness and search behavior. Check the prose pages and links separately. Keep credentials, local toolchains, build products and private project files out of commits.

For larger changes to the runtime, propose the intended scene, host and acceptance test first. Avoid implying an effect is implemented until it can be played.
