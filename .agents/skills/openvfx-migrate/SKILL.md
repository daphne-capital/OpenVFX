---
name: openvfx-migrate
description: Migrate one existing OpenVFX effect in one pass - write its visual kind and its object parts into its definition, fix the defects listed for that file, prove or look at what changed, run the gate and request review. Use when asked to migrate, tag in source, or add kind and objects to an OpenVFX effect.
license: Zlib
---

# Migrate one OpenVFX effect

Every effect is being given a `kind` (one of the visual kinds in `kinds/`) and a list of `objects`: the parts that
draw the thing the effect happens to (the kettle, the gate, the rider), never the effect's own matter (the steam,
the sparks, the shards). A game can then play the effect without its objects (`objects: false`). Until an effect
is migrated these values live in its tags record, `registry/tags/<id>.json`; after, its file is the source.

One effect, one pass, one commit. You change only that effect's file (and its own shape file if a defect is in
its shader) and its records in `registry/gate/`, `registry/review/` and `registry/tags/`.

## 1. Read the tags and the evidence

```
node tools/tags.mjs show <id>
```

prints the tags record (kind, objects, bare, flags) and one evidence line per part: what draws it (`shape
<file>#<export>`, `sprites`, `ribbon`, `sim`...), whether it moves, its colour roles and the author's comment.
Objects are starred. If the record has `flags`, decide the objects yourself:

- a part is an object only if it is a thing that would still be there without the effect: a prop, figure,
  vehicle, building, piece of scenery;
- the kind's own matter is never an object (the rope of a cord, the shards of debris, the wave of water);
- a part drawn by `sprites`, `sim` or `trail` is matter;
- a part that moves is matter unless it is a figure, a vehicle or a prop;
- parts drawn by one effect-specific shape (`same shape` lines) go together unless their `p.mode` says otherwise;
- `basic#glow`, `basic#disc`, `basic#ring` alone are not objects unless the comment names a thing (a lamp).

## 2. Write the fields

```
node tools/migrate.mjs <id> --kind <kind> --objects a,b --fix disc-hole              # dry run: changes nothing
node tools/migrate.mjs <id> --kind <kind> --objects a,b --fix disc-hole --write --by <your name>
```

`--objects -` means none. The tool inserts `kind` and `objects` right after `category` by a syntax-aware edit
(running it again changes nothing) and plays the effect before and after at 12 times in every theme. It must print
`drawn output unchanged`, unless `--fix disc-hole` changed a disc: a `disc` with `hole` 0 (or left out) draws an
edge at its centre, and `hole: -1` removes it. Then it prints `DRAWN OUTPUT CHANGED`, and you must look (step 4).
A category correction (`--category <c>`) moves the file and its records and keeps the old id as an alias; it is
refused for a published id. A `REFUSED` line means stop and report it.

## 3. Fix the listed defects, nothing else

Only the defects named for this file (a part that vanishes at the loop seam, a warp that shares a part name...).
Keep every option working: colours only through the roles, every parameter across its range, every variant.

When a listed defect needs a replacement layer, check [Compose shared blocks](../../../docs/AUTHORING.md#compose-shared-blocks)
first. Preserve existing part names and timing. Import blocks without editing them; do not replace unaffected layers.

## 4. Look, if anything drawn changed

```
node tools/render.mjs <id> --matrix
```

Open only the small `.look.jpg` it prints, never the PNG; at most 8 pictures. Fix, render again; up to three
rounds. Then check what is left with the objects off:

```
node tools/tags.mjs bare <id>
```

`nothing-left` while the tags say bare `y` or `c` means the object list is wrong.

## 5. Gate, review, commit

```
node tools/check.mjs <id>                       # must PASS; never weaken a check or edit a record by hand
node tools/review.mjs request <id> --author <your name>
```

Commit only the effect's own paths with a plain message. You never approve your own work.
