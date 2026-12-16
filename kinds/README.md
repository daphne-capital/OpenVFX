# Kinds

A kind is a kind of look: a soft glow, expanding rings, a spray of particles, a fog layer. Every effect draws one,
whatever its subject: a lantern that breathes, a reactor core that pulses and a will-o'-wisp are all `glow`. A
search for a look finds the effects of its kind, and the members of one kind share parameter names, so a setting
made for one moves to another.

One file per kind, `kinds/<kind>.json`, read and checked by `tools/lib/kinds.mjs`:

| Field | What it holds |
| --- | --- |
| `v` | 1 |
| `id` | The kind's id, the file name: lower case letters and digits |
| `title` | Its short plain name |
| `about` | One sentence: the kind and what it draws |
| `draws` | What it draws, without the name |
| `words` | Words that find it, beyond its id |
| `params` | The parameter names its members share, each with what it does. A name that is also a play option every effect takes (`intensity`, `opacity`, `speed`, `glow`) is served by that option where an effect has no parameter of its own for it |
| `modes` | Its usual modes, kebab case (`breathing`, `flicker-lamp`) |
| `lead` | The member effect that serves the kind best, or null when there is none yet |
| `not` | The neighbouring kinds it is easily taken for, each with how to tell them apart |

The 42 kinds were measured from how the catalogue's ideas would be drawn: ideas no effect matched were sorted by
the kind of look they need, and together the 42 cover about 94% of them. `figure` (a creature or character in
motion) is kept so such ideas have a name, but it is not one parameterised effect: it belongs to sprites or a rig.

An effect names its kind in `kind` and the parts that draw the thing it happens to in `objects`; see
[docs/AUTHORING.md](../docs/AUTHORING.md#kind-objects-and-aliases). The gate fails an effect whose kind has no file
here. To add a kind, add its file; `node --test tools/lib/kinds.test.mjs` checks every file.
