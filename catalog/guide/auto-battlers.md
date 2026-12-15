[All domains](../README.md) · [Source data](../domains/auto-battlers.json) · [Contribution guide](../../CONTRIBUTING.md)

# Auto-Battlers

Small armies gather, merge and clash on their own while a shop, a draft carousel and a health pool shape the stakes of every round.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Shop Row Rerolls](#shop-row-rerolls)
- [Three-Star Merges](#three-star-merges)
- [Synergy Lights](#synergy-lights)
- [Board Placement](#board-placement)
- [Carousel Drafts](#carousel-drafts)
- [Automated Combat Rounds](#automated-combat-rounds)
- [Health Between Rounds](#health-between-rounds)
- [Impossible Arenas](#impossible-arenas)

## Shop Row Rerolls

Show how a row of buyable units refreshes, tilts its odds and shuffles its offers under the player's gold and patience.

### Coin Scatter

A purse of gold coins spills across a wooden stall. Each coin lands face up with a soft ring, then the whole row shivers and five new portraits rise through the settling dust.

*observed · object · once*<br>
Suggested methods — particles, animation, lighting<br>
Controls — coin count, scatter arc

### Reel Shuffle

Each slot in the shop row becomes a narrow reel that blurs upward past a column of silhouettes. The reels stop one at a time from left to right, locking onto fresh units.

*designed · scene · loop*<br>
Suggested methods — animation, motion, masking<br>
Controls — reel count, spin speed, stop stagger

### Gold Tide Boil

When the player spends gold to reroll, the coin pile in the corner liquefies into a bright tide that drains into each shop slot as a glowing wave, reshaping the portraits as it passes.

*imagined · scene · reactive*<br>
Suggested methods — fluids, fields, lighting<br>
Controls — tide speed, drain count

### Odds Dial

A brass dial sits beside the stall, its notches marked with tiers. When the player turns it, a glass ring of tiles spins under the light. The tiles that catch the glint are the ones likely to appear.

*designed · object · reactive*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — dial tilt, tier count

### Frost Lock

Frost creeps across two chosen slots in a crystal lattice, sealing their units in clear ice. When the reroll fires, the unlocked slots crack and dissolve into fine glitter while the frozen ones keep their glow.

*inferred · object · transition*<br>
Suggested methods — growth, texture, lighting<br>
Controls — frost spread, lock count

### Refresh Ripple

Pressing reroll drops a ring of ripple across the shop floor. Every unit portrait it passes bends sideways, slides out of its frame, and is replaced by a fresh figure that sinks in from below.

*observed · scene · once*<br>
Suggested methods — displacement, distortion, trails<br>
Controls — ripple width, swap delay

### Cart Restock

A small wooden cart rolls behind the stall, lifting old units off the shelves and setting fresh ones down in their place. Its wheels leave dust rings on the floor.

*observed · scene · sustained*<br>
Suggested methods — motion, animation, shadows<br>
Controls — cart speed, dust spread

### Mirror Stock

Each reroll pulls a unit out of a reflected shop that lives inside the glass behind the stall, and the new figure steps through the pane leaving a ripple of silver.

*imagined · scene · once*<br>
Suggested methods — reflection, refraction, geometry<br>
Controls — mirror depth, pull speed

## Three-Star Merges

Trace how three matching units fuse into one starred unit, with the spare copies collapsing into a brighter form on the bench.

### Triple Pull

Three identical figures on the board drift toward a shared point, stretching thin as they close in. They meet in a white flash, and one taller figure stands where they were, wreathed in a slow ring of light.

*designed · scene · once*<br>
Suggested methods — motion, displacement, lighting<br>
Controls — pull strength, flash size

### Star Pips Rise

A row of gold pips climbs above the upgraded unit one at a time. Each pip slides into a point of a glowing star, and the star brightens as the row fills.

*designed · body · once*<br>
Suggested methods — particles, lighting, geometry<br>
Controls — pip count, rise height

### Shadow Debt

The spare copies stretch long shadows that pour across the board into the fused unit's outline. As each shadow arrives its copy fades to nothing and the silhouette sharpens into a single crisp figure.

*imagined · scene · transition*<br>
Suggested methods — shadows, masking, fields<br>
Controls — shadow length, merge speed

### Star Stamp

A heavy stamp drops onto a row of three identical tokens on the bench. A gold star bleeds up through each impression like ink through wet paper and settles into a single bright mark.

*designed · object · once*<br>
Suggested methods — decals, lighting<br>
Controls — stamp weight, bleed speed

### Vertical Stacking

Three copies of a unit stack vertically on the bench, each lifting onto the one below until a single column rises. The column's outline tightens and sharpens, and at the top a bright star settles into place.

*designed · object · transition*<br>
Suggested methods — growth, geometry, motion<br>
Controls — stack height, lift speed

### Recursive Fold

Three copies fold into one another like paper, each figure tucking inside the next until they form one unit. Its outline still shows three nested silhouettes, slowly breathing in and out.

*imagined · object · transition*<br>
Suggested methods — geometry, depth, animation<br>
Controls — fold depth, nest count

### Thread Pulse

Once a unit reaches its highest star, thin filaments of light run out to every other matching unit on the board. The threads pulse outward in rhythm, and each one ends in a spark where a copy stands.

*inferred · scene · reactive*<br>
Suggested methods — trails, lighting, particles<br>
Controls — thread count, pulse rate

### Cascade Topple

One fused star lands on a second trio, which collapses in turn. Each new star topples the next trio across the bench like a row of falling tiles, leaving a bright trail of finished units behind.

*designed · scene · transition*<br>
Suggested methods — motion, particles, lighting<br>
Controls — cascade depth, fall delay

## Synergy Lights

Show trait badges waking on the board as matching units gather, with each threshold adding a visible bonus to the whole group.

### Badge Ignite

A dark trait badge on the edge of the board catches fire when the third matching unit lands on the grid. A fan of sparks flares outward from its rim, and the badge settles into a steady glow.

*designed · screen · once*<br>
Suggested methods — lighting, particles, color<br>
Controls — spark count, glow tint

### Link Ribbons

Thin ribbons of colored light stretch between units that share a trait, swelling thicker each time another ally joins the chain. A ribbon that loses a member goes slack and drifts into the dark.

*designed · scene · sustained*<br>
Suggested methods — ribbons, lighting, trails<br>
Controls — link width, unit spacing

### Sigil Orbit

Each trait sits on the board edge as a small sigil that orbits its slot. When enough units match, the sigils spin into place and lock together in a ring that tints the whole board.

*designed · screen · transition*<br>
Suggested methods — motion, lighting, color<br>
Controls — orbit speed, lock count

### Ground Resonance

Tiles beneath a grouped trait glow in concentric rings that pulse outward. Each ring travels faster as more allies join, until the whole floor hums with light in layers.

*imagined · scene · loop*<br>
Suggested methods — fields, lighting, displacement<br>
Controls — ring speed, ring count

### Trait Tree

From each unit that shares a trait a thin branch of light grows up toward a shared crown above the board. When the crown has enough branches it blooms into a canopy of tiny drifting sparks.

*imagined · landscape · transition*<br>
Suggested methods — growth, lighting, particles<br>
Controls — branch count, growth rate

### Threshold Lamp

Each trait badge is a small lamp with three rungs of bulbs. Every time the count reaches a new rung another bulb flickers on, and the last one makes the whole lamp flare white.

*designed · object · reactive*<br>
Suggested methods — lighting, geometry, color<br>
Controls — bulb count, flare size

### Fade Inward

When a unit leaves the board its trait badge loses light from the rim inward like a shrinking iris. The connecting ribbons go dark one by one, each taking a moment before its neighbour follows.

*designed · screen · transition*<br>
Suggested methods — masking, shadows, lighting<br>
Controls — fade speed, edge softness

### Shared Heartbeat

Units that share a trait start to pulse, each at its own rhythm, until the rhythms lock together. Then the whole group flashes on one beat and repeats in a steady loop.

*imagined · scene · loop*<br>
Suggested methods — animation, time, lighting<br>
Controls — sync rate, beat spread

## Board Placement

Show units settling into grid cells, sliding into formation and clearing space so the next placement reads at a glance.

### Grid Snap

A unit held above the board casts a soft shadow onto the grid. When released it drops into the nearest cell, bounces once, and sends a faint ring of dust across the neighbouring tiles.

*designed · scene · once*<br>
Suggested methods — shadows, motion, particles<br>
Controls — drop height, bounce count

### Crowd Shuffle

Two units swap cells and the rest of the row bows out of the way to make room. Once they pass, the gap closes behind them, so the formation ripples like a slow wave.

*observed · scene · transition*<br>
Suggested methods — motion, displacement, trails<br>
Controls — swap speed, gap width

### Rank Banners

Standing banners mark the front and back rows of the board. When a unit is placed in a row its banner leans forward toward the far side and returns upright if the unit moves away.

*designed · scene · reactive*<br>
Suggested methods — geometry, motion, texture<br>
Controls — lean angle, banner count

### Folded Grid

The board folds like a paper map, bringing two far cells together. A unit dropped on one of them lands beside its distant twin, and a bright seam runs along the crease connecting them.

*imagined · scene · reactive*<br>
Suggested methods — geometry, displacement, lighting<br>
Controls — fold angle, seam glow

### Lensing Cell

A cell under a bent lens pulls its unit into a long smear that slides across the board. The smear thins to a point, then the unit snaps back into focus far away on a distant cell.

*imagined · scene · once*<br>
Suggested methods — distortion, motion, refraction<br>
Controls — lens strength, smear length

### Ghost Preview

Before a unit lands, a translucent copy hovers over the target cell and its outline flickers. Nearby tiles tilt slightly toward it as if the ghost had weight, and they spring back when the pointer moves away.

*inferred · scene · reactive*<br>
Suggested methods — fields, lighting, depth<br>
Controls — ghost opacity, tilt reach

### Bench Tray

Benched units ride in a shallow tray that tilts as one is pulled out. The others slide sideways to fill the gap, and a small pulse of light runs along the tray's edge when the row settles.

*designed · screen · transition*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — tilt angle, gap fill

### Ghost Imprint

A unit removed from the board sinks into its tile, leaving a faint imprint. The imprint fades in rings from its edge until only the bare grid remains.

*observed · object · once*<br>
Suggested methods — decals, depth, time<br>
Controls — imprint fade, ring speed

## Carousel Drafts

Trace a rotating pedestal of choices that the player browses, picks from and passes on, with each pick changing what comes next.

### Round Pedestal

A round pedestal turns slowly, carrying a ring of units around its rim. Each figure passes under a spotlight as it comes forward, then slips into shadow as the ring keeps going.

*designed · scene · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — spin speed, spotlight count

### Claim Flash

A tap on one unit makes the rest of the ring tilt outward and tumble into the dark. The chosen figure rises off the pedestal, turns toward the viewer and glows.

*designed · object · once*<br>
Suggested methods — motion, particles, depth<br>
Controls — fling speed, lift height

### Bin Drop

Each unit the player passes on slides to the edge of the pedestal and drops into a dim bin below. A small ring of dust rises where it lands and the bin's rim glows once.

*designed · scene · once*<br>
Suggested methods — motion, depth, particles<br>
Controls — drop gap, bin depth

### Twin Reflections

Each choice on the ring has a reflected twin across a curved mirror. The longer a figure stays in view, the more its twin drifts into a different shape, until the two no longer match at all.

*imagined · scene · sustained*<br>
Suggested methods — reflection, growth, color<br>
Controls — drift rate, mirror arc

### Uphill Ring

The ring tilts into a slope that climbs against the viewer, and units roll uphill toward the player's seat instead of turning around. They gather there in a tight crowd, each one resting slightly above the last.

*imagined · scene · loop*<br>
Suggested methods — geometry, motion, fields<br>
Controls — slope angle, roll speed

### Table Ring

Several player seats sit around a round table, each with a small lamp on its rim. A bright arc sweeps from lamp to lamp as the draft passes from one player to the next, then fades.

*designed · landscape · loop*<br>
Suggested methods — lighting, motion, trails<br>
Controls — sweep speed, seat count

### Pedestal Ring Shrink

As the draft nears its end the pedestal's ring slowly shrinks. Remaining units are drawn inward toward the center, crowding closer under the light until only a few remain, each one sharper than the last.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, time<br>
Controls — shrink rate, ring radius

### Hover Card

Hovering over a figure on the pedestal lifts a thin card of glowing lines above it. The other figures dim toward half brightness, and the card lowers again when the pointer leaves.

*designed · object · reactive*<br>
Suggested methods — typography, fields, lighting<br>
Controls — card height, dim level

## Automated Combat Rounds

Show two armies advancing, striking and falling on their own once the round begins, with each exchange leaving a visible result.

### March Across

Two lines of units step toward the middle of the board, leaving dim trails of dust behind them. As the gap closes the lines slow, and the first pair to touch brightens with a thin spark.

*designed · scene · sustained*<br>
Suggested methods — motion, trails, displacement<br>
Controls — stride pace, approach gap

### Arrow Arc

A ranged unit looses a bright bolt that climbs in a shallow arc over the board. It curves down toward its target and bursts into a short ring of sparks on impact. The ring fades within a beat.

*observed · scene · reactive*<br>
Suggested methods — trails, motion, particles<br>
Controls — arc height, burst radius

### Front Clash

Two units in contact fall into a quick flurry, their outlines flicking back and forth in rapid strikes. Each hit throws a small burst of color across the shared edge and leaves a brief crack of light behind.

*observed · scene · loop*<br>
Suggested methods — animation, particles, distortion<br>
Controls — flicker rate, burst color

### Heal Pulse

A support unit releases a soft wave that ripples outward across the board. Wounded units inside it brighten, and thin cracks on their outlines slowly close.

*designed · scene · sustained*<br>
Suggested methods — fields, lighting, distortion<br>
Controls — pulse radius, mend rate

### Stilled Moment Frame

A decisive strike freezes the whole board for a beat, leaving every unit mid-motion inside a faint ripple of color. The frozen moment then unspools in reverse for a second before the strike lands.

*imagined · scene · reactive*<br>
Suggested methods — time, color, distortion<br>
Controls — freeze length, ripple tint

### Border Tide

Each army bleeds a band of colored ink across the cells it holds. Where the two bands meet they form a wavering border that surges back and forth with each exchange of blows.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, fields, color<br>
Controls — tide pressure, ink spread

### Overflow Chain

When a unit falls mid-strike its leftover force spills forward as a thin chain of light. The chain jumps from figure to figure down the line, flaring at each one until the force runs out.

*designed · scene · once*<br>
Suggested methods — trails, particles, lighting<br>
Controls — spill count, chain speed

### Afterimage Replay

When combat ends the final seconds replay as translucent afterimages stacked over the board. Each frame lingers a beat longer than the last, so the losing moves stay visible while the winning ones fade fastest.

*imagined · scene · transition*<br>
Suggested methods — feedback, trails, time<br>
Controls — echo count, fade rate

## Health Between Rounds

Show the player's health draining after a lost round, with the stakes carried by pips, cracks, scars and a final-stand mood.

### Pip Drop

Losing a round knocks one pip from the health row at the top of the screen. The pip tumbles past the frame edge, dimming as it falls.

*designed · screen · once*<br>
Suggested methods — particles, motion, depth<br>
Controls — pip count, fall speed

### Health Shatter

As health drops low the player's portrait frame cracks along its edges. Thin fractures spread from the spot where the last pip fell, each one glowing faintly before it sets into dark glass.

*designed · screen · transition*<br>
Suggested methods — fracture, lighting, texture<br>
Controls — crack count, spread speed

### Survivor Walk

After a lost round the surviving enemy units step forward across the board toward the player's edge. Each one that arrives sends a small pulse of red light down into the health row.

*designed · scene · sustained*<br>
Suggested methods — motion, trails, lighting<br>
Controls — walk pace, pulse tint

### Leaking Vessel

Health is held in a curved glass vessel. A lost round opens a small hole in its base, and the level sinks in a wave that echoes up the walls as bright rings.

*imagined · object · once*<br>
Suggested methods — fluids, refraction, lighting<br>
Controls — drain rate, ring echo

### Scar Timeline

Lost rounds carve scars into a thin band of light running along the bottom of the screen, one scar per round. Each scar glows warm briefly, then cools into a dark seam in the band.

*imagined · screen · sustained*<br>
Suggested methods — data, lighting, texture<br>
Controls — scar depth, timeline length

### Final Pip Glow

With one pip left the health row begins a slow red pulse, each beat a little brighter than the last. The screen edges draw inward into a tight dark vignette that narrows around the lone pip.

*designed · screen · loop*<br>
Suggested methods — lighting, masking, animation<br>
Controls — pulse rate, vignette tightness

### Rift Seam

A lost round tears a hairline rift across the map of the battlefield. Between rounds the rift widens, drawing light out of every unit near its edge. Its core glows white.

*imagined · landscape · sustained*<br>
Suggested methods — fracture, lighting, distortion<br>
Controls — rift width, pull strength

### Damage Ticker

Between rounds a small tally of damage rises from the health row and drifts upward like embers. Each figure is drawn in bold strokes that fade into the top edge of the screen.

*designed · screen · once*<br>
Suggested methods — typography, particles, motion<br>
Controls — number size, rise height

## Impossible Arenas

Push the board, the shop and the fight into forms no table could hold, while keeping each rule legible on screen.

### Tower of Boards

Several boards are stacked into a leaning column, each one a little smaller than the last. Units on the upper levels cast light downward through a glowing well, and the lower ones answer with thin ribbons of their own.

*imagined · landscape · sustained*<br>
Suggested methods — depth, geometry, lighting<br>
Controls — layer count, well width

### Ceiling Army

The arena becomes a hollow sphere and units stand on its inner surface. Attacks curve along the wall and return from the far side, so a strike launched from below can land on a unit overhead.

*imagined · landscape · loop*<br>
Suggested methods — geometry, camera, motion<br>
Controls — sphere radius, orbit speed

### Layered Board

Each round leaves a transparent copy of the board floating above the last, and units can act from any older layer. A strike from an old layer lands on the present board, and that copy slowly dims.

*imagined · scene · loop*<br>
Suggested methods — feedback, trails, depth<br>
Controls — layer depth, echo fade

### Orbiting Market

The shop becomes a ring of small stalls orbiting the arena at slow speed. A reroll spins the whole ring and a new stall swings into view, with its lights warming as it arrives.

*imagined · landscape · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — orbit count, spin speed

### Gear Board

The board is cut into gear-like segments that turn one tooth at a time. Each turn carries a row of units into a new position, and a segment that jams throws a fan of sparks, then catches.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, particles<br>
Controls — tooth count, turn angle

### Fractal Bench

The bench splits into smaller benches, each one holding a copy of the shop at a smaller scale. A bought unit folds into the nearest copy and its image repeats down the rows, fading with distance.

*imagined · abstract · sustained*<br>
Suggested methods — growth, geometry, instancing<br>
Controls — split depth, copy shrink

### Sinking Floor

The playing floor sinks slowly into a dark pool, and the units climb its rising walls to stay in the fight. Each step up leaves a small wet ring on the stone.

*designed · landscape · sustained*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — sink rate, wall height

### Knot Board

The board is a long strip twisted into a knot so the end of one row meets the start of another. Units march in a loop that crosses itself, flashing at each crossing.

*imagined · landscape · loop*<br>
Suggested methods — geometry, displacement, motion<br>
Controls — knot turns, strip width
