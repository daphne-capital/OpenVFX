[All domains](../README.md) · [Source data](../domains/deckbuilders.json) · [Contribution guide](../../CONTRIBUTING.md)

# Deckbuilders and Auto-Battlers

Card hands, energy orbs, shop rerolls, merging units, board ticks and roguelite routes shown as readable game moments with bright, juicy timing.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Draw Fans and Shuffles](#draw-fans-and-shuffles)
- [Arcs to Target](#arcs-to-target)
- [Discard Burns](#discard-burns)
- [Energy Orbs](#energy-orbs)
- [Shop Reroll](#shop-reroll)
- [Star Merges](#star-merges)
- [Board Ticks and Trait Lights](#board-ticks-and-trait-lights)
- [Roguelite Map Paths](#roguelite-map-paths)

## Draw Fans and Shuffles

Show a hand fanning out as cards are drawn and a discard pile folding back into a shuffled deck.

### Draw Fan Blooms

Cards rise one by one from the draw pile and swing into a bowed fan above the hand. The spread widens with each draw until the arc settles into even overlap.

*designed · screen · once*<br>
Suggested methods — animation, motion, depth<br>
Controls — fan angle, draw count, lift height

### Hand Fan Ripple

A card struck from the side slides and the whole fan ripples like a rubber strip. Neighbours dip, bounce and settle back into their overlap.

*observed · object · reactive*<br>
Suggested methods — ribbons, motion, distortion<br>
Controls — ripple speed, card gap, settle time

### Deck Tower Draw

A tall deck pillar breathes with a soft rim light each time the top card flicks loose. The stack drops one slab and the fresh top edge catches the glow.

*designed · object · loop*<br>
Suggested methods — meshes, lighting, geometry<br>
Controls — tower height, glow pulse, stack tilt

### Discard Pile Reform

The discard pile bursts into a cloud of card faces that orbit the deck. They slide back into one stack, each sheet snapping square in midair.

*designed · object · transition*<br>
Suggested methods — particles, motion, trails<br>
Controls — scatter radius, gather speed, reform time

### Hollow Deck Echo

Drawing from a deck leaves faint copies of its cards hovering over the emptied slot. Each echo flickers through the faces still hidden inside and drains back into the stack.

*inferred · object · sustained*<br>
Suggested methods — feedback, fields, reflection<br>
Controls — echo count, fade rate, shimmer width

### Breathing Draw Wind

A breeze crosses a table of face-down cards and lifts their corners in rolling waves. Thin glowing threads drift between the piles before the stacks pull them back down.

*designed · scene · loop*<br>
Suggested methods — fields, noise, ribbons<br>
Controls — wind speed, tether length, flutter rate

### Shuffle into Constellations

A shuffle sends each card spiraling into a dark field where it becomes a point of light. The points rearrange into a new constellation and fold back into a deck of sharp glowing cards.

*imagined · cosmic · transition*<br>
Suggested methods — particles, instancing, time<br>
Controls — sweep count, star density, return speed

### Hand Reordered by Hand

Dragging one card along the hand makes its neighbours slide aside to open a gap. When released, the gap closes with a short bounce that rings along the whole row.

*designed · screen · reactive*<br>
Suggested methods — motion, animation, depth<br>
Controls — reorder gap, lift height, snap time

## Arcs to Target

Show a played card travelling along a readable arc to its target and leaving a mark where it lands.

### Played Card Sails

A card leaves the hand and sails along a bright parabola toward an enemy. It spins flat as it lands on the target and the arc trail fades behind it.

*designed · object · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — arc height, flight time, tilt speed

### Target Lock Rings

Hovering over an enemy draws a ring of tiny runes around its base. When a card is dropped, the ring snaps shut and the arc hooks onto its middle.

*designed · scene · reactive*<br>
Suggested methods — lighting, geometry, color<br>
Controls — lock radius, pulse rate, ring count

### Curved Lightning Lash

A played spell lashes like a whip from the hand toward a foe. Its jagged blue core crackles along the curve and forks into two branches at the target.

*designed · scene · once*<br>
Suggested methods — ribbons, lighting, trails<br>
Controls — lash curve, crackle rate, arc speed

### Paper Dart Glide

A thrown card glides across a table like a paper dart with a flat shadow beneath it. It dips toward a stack of tokens and skids to a stop against their edge.

*observed · object · once*<br>
Suggested methods — motion, shadows, animation<br>
Controls — dart wing, glide angle, landing bounce

### Silk Ribbon Net

Each card trails a silk ribbon that ties itself to the target across the board. The ribbons draw tight in an orderly weave until the enemy sits in a loose net of light.

*imagined · scene · transition*<br>
Suggested methods — ribbons, fields, depth<br>
Controls — tie count, pull tension, loop size

### Cards Through Portals

A card slides through a shimmering doorway in the hand and reappears above the target. Its ghost lingers on the path, dissolving as the new card lands.

*imagined · scene · transition*<br>
Suggested methods — compositing, depth, refraction<br>
Controls — gate size, jump distance, ghost count

### Trajectory Dot Line

A line of glowing dots shows the path a card will take before it is released. The dots shift in hue from gold at the hand to red at the target.

*designed · abstract · sustained*<br>
Suggested methods — instancing, time, color<br>
Controls — dot spacing, drift speed, fade length

### Projected Shadow Hit

A played card throws a soft shadow onto the board as it rises. The shadow sharpens into a dark shape as the card lands and pushes the ground outward in a ring.

*designed · object · once*<br>
Suggested methods — shadows, depth, displacement<br>
Controls — shadow offset, hover height, impact spread

## Discard Burns

Burn discarded cards in convincing trails of ash and light so that discarding feels final and readable.

### Discard Ember Curl

A discarded card catches fire at one corner and curls inward. Its paper goes black along the burn line and sheds glowing flakes as the card vanishes.

*designed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — burn speed, curl radius, ember count

### Pile Drains to Ash

The discard pile melts downward into a bed of drifting ash. Glowing seams run across each card face while the stack sinks into the table.

*designed · scene · sustained*<br>
Suggested methods — particles, fields, growth<br>
Controls — drain rate, ash spread, glow depth

### Cold Blue Discard

A discarded card lights with cold blue fire that drags a long tail across the board. The tail peels away like a banner before the card shrinks to one bright pinpoint.

*imagined · object · once*<br>
Suggested methods — lighting, color, trails<br>
Controls — flame tint, tail length, vanish time

### Discard Vortex Chute

Discarded cards fall into a glowing chute at the table's edge and twist in a spiral. The swirl tightens and burns into a bright column that rises out of view.

*designed · scene · reactive*<br>
Suggested methods — fluids, volumes, fields<br>
Controls — chute width, pull strength, swirl speed

### Lantern Paper Burn

A card drifts into the ring of a glowing paper lantern and its edges catch. Charred flecks sparkle as they lift from the ring and float upward.

*observed · object · once*<br>
Suggested methods — lighting, volumes, noise<br>
Controls — lantern glow, char spread, lift height

### Ash on the Sleeve

A gloved hand sweeps a card off the table and it breaks into dark flakes on the palm. The flakes drift across the cuff and settle as soft gray dust.

*designed · body · reactive*<br>
Suggested methods — shadows, particles, lighting<br>
Controls — hand sweep, ash density, fade time

### Printed Text Crumbles

Printed card text crumbles letter by letter as the card burns. The scorched letters fall away in a steady cascade and leave pale rectangles behind.

*designed · screen · sustained*<br>
Suggested methods — particles, sprites, typography<br>
Controls — cascade count, letter fade, heat spread

### Discard Pile Eclipse

A dark stack of discards hangs like a moon in front of a glowing pile of fire. Each spent card orbits the eclipse and burns down to a small spark of light.

*imagined · cosmic · loop*<br>
Suggested methods — lighting, shadows, instancing<br>
Controls — eclipse size, ring glow, orbit speed

## Energy Orbs

Render energy as glowing orbs that fill, spend, roll, spill and regrow across the board.

### Orb Row Fills

A row of empty glass orbs fills from the bottom with a cool glow. Each orb brightens in turn until the whole row hums softly under the hand.

*designed · object · sustained*<br>
Suggested methods — lighting, color, instancing<br>
Controls — fill rate, orb spacing, glow radius

### Spent Orb Shatter

A bright orb cracks and breaks apart when a card spends its energy. Its shards drop into the socket and leave a dim empty ring behind.

*designed · object · once*<br>
Suggested methods — fracture, lighting, particles<br>
Controls — shard count, flash time, drop speed

### Orb Rolling on Tile

A glowing orb rolls across a polished table and leaves a fading trail of light. Its reflection slides beneath it, stretching as the orb nears the edge.

*designed · object · sustained*<br>
Suggested methods — motion, reflection, lighting<br>
Controls — roll speed, trail length, tilt angle

### Star Orb Core

An energy orb keeps a tiny sun at its center and wraps it in pale rings. Each ring turns on its own axis and sends a dim pulse outward on every beat.

*imagined · object · loop*<br>
Suggested methods — volumes, lighting, geometry<br>
Controls — core size, shell count, pulse rate

### Orb Spill Drain

A cracked energy bowl spills glowing liquid across the table. Ripples fan out from the rim, then the spilled light pools back into the bowl as it refills.

*designed · scene · reactive*<br>
Suggested methods — fluids, reflection, displacement<br>
Controls — spill width, drain speed, ripple count

### Energy Motes Gathering

Scattered glowing motes drift in from the edges of the screen toward a central orb. They converge in tight spirals and vanish into the orb with a soft pop.

*designed · scene · transition*<br>
Suggested methods — particles, trails, depth<br>
Controls — mote count, gather radius, settle time

### Orb Lattice Cage

A lattice of thin rings holds a cluster of pale orbs in midair. Light pulses travel along each ring and nudge the orbs into new positions.

*imagined · abstract · loop*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — lattice spacing, hum rate, ring tilt

### Crystal Orb Growth

A huge energy orb grows a crust of crystal shards over the surface of a moon. Each shard lights from within as the orb's core brightens beneath it.

*imagined · planetary · sustained*<br>
Suggested methods — growth, lighting, color<br>
Controls — shard growth, glow depth, crust thickness

## Shop Reroll

Show shop offers being refreshed, locked and bought as an auto-battler economy turns over.

### Reroll Slot Shuffle

Pressing reroll sends every offer card spinning into a rapid vertical blur. The slots stop one by one from left to right and reveal new faces.

*designed · screen · once*<br>
Suggested methods — animation, motion, masking<br>
Controls — slot count, spin speed, slot stagger

### Coin Pour Reroll

A reroll costs a stack of coins that falls from the purse into a clinking heap. The heap glows gold as the last coin lands in the shop tray.

*designed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — coin count, pour speed, pile height

### Frozen Offer Lock

Locking an offer grows a thin frost across its card and the frost hardens into a clear shell. Unlocking cracks the shell and leaves frozen flakes on the tray.

*designed · object · reactive*<br>
Suggested methods — growth, lighting, color<br>
Controls — frost spread, lock time, crystal size

### Lantern Carousel Shop

A row of offer lanterns turns slowly on a rotating shelf. Each lantern swings forward into the light and passes its glow along to the next offer.

*observed · scene · loop*<br>
Suggested methods — lighting, reflection, motion<br>
Controls — carousel speed, lantern count, glow radius

### Reroll Peg Drop

A reroll sends a bright token falling down a field of pegs. It bounces left and right until it lands in a slot that opens a fresh offer.

*imagined · scene · transition*<br>
Suggested methods — particles, trails, geometry<br>
Controls — peg count, drop speed, bounce height

### Ticket Stamp Flip

An offer ticket flips over and a rubber stamp pounds fresh ink across its back. The ticket curls and slides toward the counter as new artwork shows through.

*designed · object · once*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — flip speed, stamp size, ticket curl

### Merchant Gaze Pulse

A shopkeeper's pale eyes scan the offers and the reroll sends a sweeping beam across them. Each beam leaves a slow pulse of color on every card it touches.

*imagined · body · reactive*<br>
Suggested methods — lighting, fields, noise<br>
Controls — gaze width, pulse rate, beam count

### Coin Trees Rebloom

A row of gold trees on a hill drops coins whenever the shop rerolls. Each tree blooms fresh leaves that turn into the next set of offers.

*imagined · landscape · loop*<br>
Suggested methods — instancing, growth, color<br>
Controls — tree count, bloom rate, coin fall

## Star Merges

Show matching units fusing into a glowing star that grows in power and feedback with every merge.

### Three Units Converge

Three matching units slide toward the same tile and meet in a bright burst. Their outlines fuse into one larger figure at the center.

*designed · screen · once*<br>
Suggested methods — motion, trails, lighting<br>
Controls — merge speed, pull radius, flash width

### Star Badge Forms

A ring of gold sparks draws a five-pointed star above the merged unit. The points click into place and the badge gleams for a second before settling.

*designed · object · once*<br>
Suggested methods — geometry, lighting, color<br>
Controls — star points, spin speed, badge glow

### Constellation Fusion

Three distant stars drift together across the night and collapse into one brighter point. Their light streams fold inward and form a larger star with a faint halo.

*imagined · cosmic · transition*<br>
Suggested methods — particles, lighting, instancing<br>
Controls — orbit count, pull strength, star size

### Star Unit Spin Up

A merged unit rises a few inches and spins three times in midair. Each spin adds a new ring of light until the figure lands one tier stronger.

*designed · body · once*<br>
Suggested methods — animation, motion, lighting<br>
Controls — spin count, power glow, rise height

### Welded Metal Tokens

Three metal tokens are pressed together and sparks weld their seams into one piece. The seams cool to a dull shine that catches the light in a star pattern.

*observed · object · once*<br>
Suggested methods — fracture, meshes, lighting<br>
Controls — seam count, spark spread, solder speed

### Star Shards Reforge

A star unit shatters into glowing shards when it takes a heavy hit. The shards drift back to the center, reform the star and burn brighter than before.

*designed · object · reactive*<br>
Suggested methods — fracture, particles, depth<br>
Controls — shard count, reform time, glow level

### Star Echo Copies

A merged star repeats itself as a series of slightly offset copies. Each echo carries a fainter color until the faintest copy gives way to new light.

*imagined · abstract · loop*<br>
Suggested methods — feedback, trails, color<br>
Controls — echo count, echo spacing, fade rate

### Star Hall of Tiers

Merged stars line a long hall and each glows with the power of its tier. Their light runs along the floor and the hall stretches longer with every merge.

*designed · scene · sustained*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — star count, hall depth, glow spread

## Board Ticks and Trait Lights

Show combat on a board as readable timed beats and light up synergy traits as matching units group together.

### Combat Tick Heartbeat

Each combat tick sends a soft pulse across the board from front to back. Units flash on the beat and the pulse fades before the next one begins.

*designed · screen · loop*<br>
Suggested methods — time, lighting, motion<br>
Controls — tick rate, pulse width, beat depth

### Clash Tick Burst

Two opposing units lunge on each tick and clash in a short burst of sparks. The burst fades before the next lunge and the sparks drift toward the board's edge.

*designed · scene · loop*<br>
Suggested methods — particles, motion, lighting<br>
Controls — impact size, tick rate, spark count

### Trait Glyphs Ignite

Fielding a matching unit lights a ring of trait glyphs above the board. Each glyph brightens in order and the whole ring pulses in the trait's color.

*designed · screen · reactive*<br>
Suggested methods — lighting, geometry, color<br>
Controls — ring count, trait width, ignite time

### Synergy Thread Web

Units that share a trait link to one another with thin glowing threads. The threads brighten as more units join the web and dim when one falls.

*designed · scene · sustained*<br>
Suggested methods — ribbons, lighting, depth<br>
Controls — thread count, glow width, tension level

### Tick Clock Dial

A round combat clock sweeps across the corner of the board on every tick. Its hand leaves a faint wedge of light that marks where the last tick landed.

*designed · screen · loop*<br>
Suggested methods — geometry, motion, time<br>
Controls — dial speed, hand width, tick gap

### Battle Wave Ticks

Combat rolls across a valley of units in regular rows of waves. Each crest runs toward the enemy line and flattens the grass in a bright strip.

*designed · landscape · sustained*<br>
Suggested methods — displacement, trails, lighting<br>
Controls — wave height, tick spacing, crest speed

### Trait Constellation Map

Units on the board become stars that join into a map of linked constellations. Each finished pattern glows in its trait tint and sweeps across the sky.

*imagined · cosmic · transition*<br>
Suggested methods — instancing, lighting, trails<br>
Controls — star count, link speed, trait tint

### Stopped Time Clash

During a combat tick time stops and the units freeze mid-swing. Ripples move outward across the frozen pose until the clock restarts with a snap.

*imagined · scene · once*<br>
Suggested methods — time, motion, distortion<br>
Controls — freeze length, clash frames, ripple width

## Roguelite Map Paths

Show a branching run map as paths that fork, reveal their nodes and light a route through the roguelite journey.

### Fork Path Splits

A glowing route reaches a crossroads and splits into two branches. Each branch carries its own node icon while the unchosen path dims into a dark thread.

*designed · landscape · once*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — fork angle, path width, branch speed

### Node Icons Flip Open

Hidden map nodes flip over one by one to show their icons. Battle, shop and rest symbols glow in their own color as the last node turns over.

*designed · screen · once*<br>
Suggested methods — animation, typography, lighting<br>
Controls — icon count, flip speed, reveal delay

### Route Token Hop

A small token hops from node to node along the route. Each landing sends a short shadow ripple across the paper map.

*designed · object · sustained*<br>
Suggested methods — motion, shadows, depth<br>
Controls — hop height, step count, landing squash

### Elite Crown Pulse

A dangerous elite node wears a jagged crown that pulses red. Its glow pushes the nearby paths into deeper shadow on every beat.

*designed · object · loop*<br>
Suggested methods — lighting, color, instancing<br>
Controls — crown height, glow pulse, halo count

### Roots Grow the Map

A blank map sprouts branching roots that spread into paths across the land. Each new node grows a tree of tiny lanterns that light the route ahead.

*imagined · landscape · transition*<br>
Suggested methods — growth, fields, depth<br>
Controls — root count, growth rate, canopy spread

### Stitched Route Thread

Thread stitches draw a route between nodes one loop at a time. The stitches pull tight behind the token and fade wherever the path was not taken.

*designed · screen · sustained*<br>
Suggested methods — ribbons, trails, masking<br>
Controls — stitch count, thread gap, fade rate

### Lantern Trail Walk

A line of lanterns runs along the path from one node to the next. Each lantern passes its light forward and the reflection on the table beside the map sways as it moves.

*designed · scene · loop*<br>
Suggested methods — lighting, reflection, motion<br>
Controls — lantern spacing, trail speed, glow radius

### Run Sky Constellation

A roguelite run lays its nodes across the night sky as a constellation. The points join one by one into a route of light until the whole path closes into a ring.

*imagined · cosmic · transition*<br>
Suggested methods — instancing, trails, depth<br>
Controls — node count, path spacing, sky depth
