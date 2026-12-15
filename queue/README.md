# The work queue

Each file in this folder is one effect waiting to be made. An agent claims one item, builds that one effect
from its brief, and the change that adds the effect also deletes the item's file. When the folder is empty,
the wave is done.

## One file per item

Every item is `queue/<category>/<name>.json`, and its `id` is `<category>.<name>`. The file path and the id must
match: `queue/impact/bullet-ricochet.json` holds `impact.bullet-ricochet`, which will become
`effects/impact/bullet-ricochet.ts`.

```json
{
  "id": "impact.bullet-ricochet",
  "title": "Bullet ricochet",
  "wave": 1,
  "timing": "once",
  "events": ["bullet.impact"],
  "brief": "A bullet glances off metal and keeps going. ...",
  "differsFrom": ["impact.hit-spark", "impact.surface-hit"],
  "source": "weapon-impacts/skip-off-steel"
}
```

| Field | What it holds |
|---|---|
| `id` | `category.kebab-name`. The category is one of `CATEGORIES` in `core/define.ts`. Not the id of an effect that already exists, and not used twice. |
| `title` | 3 to 40 characters: the plain name a player would use. |
| `wave` | 1 for the staples nearly every game needs, 2 for the next most common. Work wave 1 first. |
| `timing` | `once`, `loop`, `sustained`, `reactive` or `transition`, as in `docs/AUTHORING.md`. |
| `events` | Game events this effect should answer, names from `events/vocabulary.ts` only. May be empty. |
| `brief` | What the player sees, in what order and over how many seconds, how it ends, which way it points if it has a direction (+x), its main parts by name, the parameters it should offer (at least six, four for a whole-screen effect), and the one thing that makes it read at game size and sets it apart from its neighbours. Colours are named by role (main colour, hot core, dark, light, accent, good, bad, gold), never as fixed colours, so every theme can recolour it. |
| `differsFrom` | Ids of the closest effects, made or still queued. The brief says how this one differs from each. Empty only when nothing is close. |
| `source` | Optional. `<catalogue domain>/<idea id>` when an idea in `catalog/domains/` matches. Read it for more detail. |

The brief describes the result, not the code. It is the starting point: if building it shows that a detail
does not work at game size, change the detail and keep the idea.

## Taking an item

```bash
node tools/queue.mjs next                        # the first open items, in queue order
node tools/queue.mjs list --wave 1 --open        # everything still open in wave 1
node tools/queue.mjs list --category impact      # one category
node tools/queue.mjs show impact.bullet-ricochet # the full brief of one item
node tools/queue.mjs claim impact.bullet-ricochet
```

`claim` creates the branch `effect/<id>`. Creating a branch is atomic, so two agents cannot take the same item;
if the branch already exists here or on `origin`, the claim fails and you pick another. Work in your own
worktree (the claim prints the command) and push the branch early so agents on other machines see the claim.
`list` and `next` ask `origin` for claimed branches; add `--offline` to look only at local branches.

Then build the effect as `.agents/skills/openvfx-author/SKILL.md` and `docs/AUTHORING.md` describe, starting
from `node tools/new.mjs <id>`.

## Every item is built fully customisable

This is required for every item, by the owner's standing rule in `AGENTS.md`. The finished effect:

- names every drawn layer, so a game can recolour, resize, retime, move, re-blend, redraw or switch off each part;
- paints its body with colour roles a game's recolour reaches (`core`, `primary`, `secondary`, `accent`, and
  `good`, `bad` or `gold` where that is the meaning);
- declares at least six parameters (four for a whole-screen effect), each visibly changing it, with `extentMax`
  when a parameter makes it larger;
- ships at least three `variants`: named looks a game would ask for, each with an `about` sentence, built only from
  the options every effect takes, its own parameters and its named parts, each clearly different;
- lets the game's `gravity` and `wind` reach whatever falls: sprites fall through `gravity`, a `fx.sim` multiplies
  its gravity by `io.gravity` and adds `io.wind`, and nothing fakes a fall with `dir` and `speed`.

The gate checks it with `parts-named`, `params-enough`, `param-works`, `param-reach`, `style-kept`, `tone-kept`,
`forces-kept`, `play-equals-game`, `variants-enough`, `variant-valid` and `variant-works`, and the critic scores it. "Every effect is fully customisable" in `docs/AUTHORING.md` gives the commands to look at it
restyled. An item is not done until all of this holds.

## Finishing an item

The same change that adds `effects/<category>/<name>.ts` deletes `queue/<category>/<name>.json`. The queue tool
counts an item as done as soon as its effect file exists, so a queue file left behind after the effect lands
is a mistake to clean up.

Commit when it lands (the owner's standing rule in `CLAUDE.md`): once the gate passes and the review is requested,
commit on the item's `effect/<id>` branch at once, with only the item's own paths and no generated file. Do not
push until the owner says so.

## Proposing a new item

1. Check that the effect is not already made or queued: search `effects/` and this folder for the idea, not
   only the name. One idea per item. Sizes, colours and elements are parameters, themes and the element
   system, not new items.
2. Add `queue/<category>/<name>.json` with the fields above. Give it `wave: 2` unless it is a staple that
   nearly every game of its kind needs.
3. List the closest effects in `differsFrom` and say in the brief how yours differs from each.
4. Run `node tools/queue.mjs verify`. It must print that every item is well formed.
5. Propose it in its own change, separate from any effect.

If an item needs an event or a category that does not exist yet, leave `events` without it and say so in the
proposal. Changing `events/vocabulary.ts` or `core/define.ts` is a separate proposal to the owner.
