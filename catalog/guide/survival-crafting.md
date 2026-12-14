[All domains](../README.md) · [Source data](../domains/survival-crafting.json) · [Contribution guide](../../CONTRIBUTING.md)

# Survival and Crafting Games

Gathering, building and enduring cold nights, where every hit, flame and cracked block tells the player how close the world is to failing.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Harvest Strikes](#harvest-strikes)
- [Pop and Craft](#pop-and-craft)
- [Blueprint Ghosts](#blueprint-ghosts)
- [Creeping Edges](#creeping-edges)
- [Circle of Warmth](#circle-of-warmth)
- [Night Falls Hard](#night-falls-hard)
- [Tools Giving Way](#tools-giving-way)
- [Block Break Cracks](#block-break-cracks)

## Harvest Strikes

Show how striking a resource node sheds chunks, scatters drops and leaves a lasting mark that points the player to the next hit.

### Stone Chip Spray

A pickaxe strikes a grey boulder and a fan of stone chips pops outward. Bright cracks on the rock face flash white for an instant, then fade to a dull scar.

*observed · object · once*<br>
Suggested methods — particles, fracture<br>
Controls — chip count, spread angle, dust life

### Wood Splinter Burst

An axe bites into a standing trunk and long pale splinters fly sideways. The trunk leans, creaks and drops a stack of logs with a soft heavy thud.

*observed · object · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — splinter length, burst speed, bark flake count

### Ore Vein Glint

Each swing of the pick exposes a shard of ore deep in the rock. Bright flecks blink on one by one, revealing a little more of the hidden seam with every flash.

*designed · object · reactive*<br>
Suggested methods — lighting, reflection, sprites<br>
Controls — glint rate, vein depth, sparkle count

### Drop Shower

A felled tree bursts into a shower of drops that bounce across the clearing. Each item rolls, slows and comes to rest with a small shadow beneath it.

*observed · scene · once*<br>
Suggested methods — particles, motion, shadows<br>
Controls — drop count, arc height, settle time

### Living Node Regrowth

A harvested bush sprouts fresh leaves in fast-forward. New buds unfurl from the cut stems while the bare patch fills with green in fits and starts.

*imagined · object · sustained*<br>
Suggested methods — growth, texture, time<br>
Controls — regrow speed, bud count, moss spread

### Seam Pulled Upward

After the miner strikes the surface, a hidden seam of ore slides up through the rock toward the hand. It stops inside the reach circle and waits to be collected.

*imagined · landscape · transition*<br>
Suggested methods — fields, displacement, trails<br>
Controls — pull radius, vein length, pull strength

### Tapped Pine Sap

A fresh cut on a pine weeps thick amber sap in slow beads. Each bead catches the low sun and stretches into a glowing thread before it drips to the root.

*observed · body · sustained*<br>
Suggested methods — ribbons, fluids, lighting<br>
Controls — sap drip rate, bead size, amber glow

### Stone Dust Bloom

A rock node breaks apart and releases a grey cloud that hangs over the ground. The cloud sinks slowly, its edges catching the light before it settles into a pale ring.

*designed · object · once*<br>
Suggested methods — particles, shadows, fields<br>
Controls — dust volume, settle time, drift angle

## Pop and Craft

Show finished items appearing from a workbench, a cooking pot or an anvil so the player feels each recipe complete.

### Workbench Sparkle Pop

A finished wooden plank rises from the crafting table with a bright pop. A ring of sparks spills off its edge and the wood grain gleams for a moment.

*observed · object · once*<br>
Suggested methods — particles, lighting, scattering<br>
Controls — burst count, flash brightness, sparkle life

### Stew Bubble Reveal

A cooking pot bubbles and a finished meal rises out of the surface. Steam curls off its rim and the bubbles fall still as the dish settles on the lid.

*observed · object · once*<br>
Suggested methods — fluids, fields, motion<br>
Controls — bubble count, rise height, pot steam

### Anvil Ring Shockwave

A heavy hammer blow on an anvil sends a faint ring across the ground. Hot sparks fan out in a circle and the new tool glints where the strike landed.

*observed · object · once*<br>
Suggested methods — post, distortion, particles<br>
Controls — ring radius, ring fade, ember count

### Assembled Parts Fly In

Loose planks and nails drift toward an empty spot in the air and click into a finished shelf. Thin trails mark each part's path until the piece locks into place.

*designed · scene · transition*<br>
Suggested methods — motion, trails, geometry<br>
Controls — part count, snap speed, trail length

### Recipe Unlock Bloom

A new recipe name blooms out of a glowing card on the screen. Each letter rises into place and the border shines gold before the card settles into the list.

*designed · screen · transition*<br>
Suggested methods — typography, color, motion<br>
Controls — bloom size, glyph speed, border glow

### Crafted Item Constellation

A finished tool breaks into a field of glowing motes that trace its outline in the air. The motes orbit the spot for a beat, then collapse back into the tool in a soft flash.

*imagined · object · once*<br>
Suggested methods — particles, geometry, time<br>
Controls — star count, orbit speed, collapse delay

### Blocks Rebuild Forward

Scattered cubes of wood and stone slide together and reassemble a bench in reverse time. Each block snaps into place with a glowing edge until the bench stands whole.

*imagined · object · transition*<br>
Suggested methods — geometry, time, fields<br>
Controls — rebuild speed, block count, reverse delay

### Potion Glass Inversion

A brewed potion glass cracks apart and the shards fly backward into one clear vial. The liquid rises back inside as the last fragment snaps shut with a faint glow.

*imagined · object · once*<br>
Suggested methods — fracture, time, refraction<br>
Controls — shard count, rewind speed, bottle glow

## Blueprint Ghosts

Show placement previews for walls, floors and furniture as they snap onto a grid, turn valid or warn the player away.

### Wall Ghost Snap

A translucent wall preview slides toward the nearest grid edge and locks there. Its tint shifts from pale blue to green as the cursor moves over a clear patch of ground.

*designed · object · reactive*<br>
Suggested methods — sprites, geometry, color<br>
Controls — snap speed, tint strength, outline width

### Red Outline Refusal

When a block would overlap a tree, the ghost flushes red and its outline pulses. A small crossed mark appears beside it and the preview shakes briefly.

*designed · object · reactive*<br>
Suggested methods — color, decals, shadows<br>
Controls — outline width, flash rate, shake amount

### Stacked Floor Ladder

A stack of translucent floor planks rises one layer at a time over an unfinished frame. Each ghost casts a faint shadow onto the layer below it.

*designed · scene · sustained*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — floor height, stack count, ghost opacity

### Construction Dust Rise

When the placed wall solidifies, a shallow puff of dust lifts from its base. The dust drifts sideways across the lawn and fades before the next block appears.

*observed · scene · once*<br>
Suggested methods — particles, displacement, shadows<br>
Controls — dust count, puff height, settle delay

### Grid Light Map

A pale grid lights up across the valley around the chosen site. Soft pulses roll outward from the cursor and reveal the bumps and hollows of the land.

*designed · landscape · loop*<br>
Suggested methods — lighting, geometry, fields<br>
Controls — grid spacing, pulse speed, glow radius

### Ghost Floor Through Walls

Hovering near a finished wall reveals its planned floor shifted through the solid masonry. The hidden floor fades in as a faint blueprint and fades out when the cursor moves away.

*imagined · scene · reactive*<br>
Suggested methods — depth, refraction, compositing<br>
Controls — xray depth, fade distance, ghost shift

### Plan Rewrites Itself

A rough sketch of a planned house erases itself line by line and redraws into a tighter layout. Each stroke leaves a faint ink trail that dissolves as the new plan takes shape.

*imagined · screen · transition*<br>
Suggested methods — typography, trails, feedback<br>
Controls — sketch speed, erase depth, line life

### Terrain Sculpted Under Ghosts

A hillside ripples under a building outline and levels into a flat pad. Soil slides out of the way in gentle waves until the ground matches the ghost above it.

*imagined · landscape · transition*<br>
Suggested methods — displacement, fields, motion<br>
Controls — flatten depth, slope angle, wave speed

## Creeping Edges

Show hunger, cold and exhaustion as vignettes that darken, desaturate and blur the frame so the player feels the body wearing down.

### Hunger Ring Pulse

Red darkness eats inward from the screen edges while the hunger meter sits low. Each heartbeat pushes the ring back a little and the colour drains from the grass.

*designed · screen · loop*<br>
Suggested methods — post, color, distortion<br>
Controls — vignette width, pulse rate, red tint

### Cold Frost Crawl

Pale frost creeps in from the corners of the screen, tracing thin crystal lines across the lens. Blue saturation drops as the edges stiffen and whiten.

*designed · screen · sustained*<br>
Suggested methods — post, texture, color<br>
Controls — frost spread, crystal size, fade rate

### Breath Fog on Lens

A breath clouds the inside of a visor in soft rings. Each exhale spreads grey vapour across the view and the clearing wipes away slowly from the middle.

*observed · body · loop*<br>
Suggested methods — particles, fields, masking<br>
Controls — fog density, breath rate, clear radius

### Shiver Snow Shake

A cold character trembles in small fast spasms. Snow slides off the shoulders in clumps while the outline judders and the stance stays firm.

*observed · body · loop*<br>
Suggested methods — particles, motion, noise<br>
Controls — shiver amplitude, snow shed, jitter rate

### Hunger Tunnel Breathing

As hunger grows, the view narrows to a dim tunnel that breathes in and out. The world inside the tunnel stays sharp while the edges go soft and drift.

*imagined · screen · sustained*<br>
Suggested methods — depth, masking, fields<br>
Controls — tunnel radius, breath cycle, edge blur

### Warmth Washes In

When the player reaches a fire, a gold wash spreads outward across the snowy hillside from the flame. Cold blue edges retreat ahead of it as colour returns to the frozen grass.

*designed · scene · transition*<br>
Suggested methods — color, lighting, post<br>
Controls — warm sweep, tint depth, edge retreat

### Sleepy Frame Drift

When the player is exhausted, the figure sways and blinks in slow heavy beats. A soft dark lid closes over the view and each blink lasts a little longer than the last.

*imagined · body · sustained*<br>
Suggested methods — motion, post, time<br>
Controls — drift angle, blink rate, lid droop

### Last Warmth Smear

At the lowest warmth, the picture smears into cold echoes of its own colours. Each echo drifts off the edge of the frame until only a faint blue trace remains.

*imagined · screen · transition*<br>
Suggested methods — distortion, color, compositing<br>
Controls — smear length, heat loss, ghost echo

## Circle of Warmth

Show how a campfire's safe radius is discovered, marked and defended against the dark around it.

### Ground Ring Glow

A faint warm circle glows on the ground around a campfire. Its edge pulses gently and the grass inside the ring stands a little brighter than the grass outside.

*designed · landscape · loop*<br>
Suggested methods — lighting, decals, fields<br>
Controls — ring radius, ring pulse, edge softness

### Ring Enter and Leave

Stepping across the ring edge warms the character's outline from cold blue to amber. Leaving the circle cools the outline again as the glow trails behind.

*designed · body · reactive*<br>
Suggested methods — color, lighting, motion<br>
Controls — entry fade, ring width, tint shift

### Campfire Flame Lean

Campfire flames lean toward the wind and throw warm light across the stones. Sparks rise in a thin column and disappear before they reach the edge of the ring.

*observed · object · sustained*<br>
Suggested methods — fluids, ribbons, lighting<br>
Controls — lean angle, flame height, ember scatter

### Fuel Ring Shrink

When the fire dies down, the warm ring shrinks to a small pale disc. The disc sinks slightly into the ground and its outer edge fades to dim blue.

*designed · landscape · transition*<br>
Suggested methods — fields, depth, color<br>
Controls — fuel drop, ring shrink, ember sink

### Shadow Wall at the Edge

Beyond the warm ring a dark wall of shadows rises and presses inward. Where the wall meets the glow it flattens and drifts back in slow ripples.

*designed · scene · reactive*<br>
Suggested methods — shadows, fields, noise<br>
Controls — shadow height, wall ripple, fade distance

### Ember Frontier Ward

Small floating embers hang at intervals around the camp and mark the outer edge of its safety. Each ember brightens when a creature approaches and dims once it has passed.

*imagined · landscape · loop*<br>
Suggested methods — particles, fields, depth<br>
Controls — ward count, ward spacing, ember drift

### Warm Ring Under Water

A campfire placed beside a lake casts its warm ring into the water below. The ring bends with the surface and shimmers as ripples cross the reflected light.

*imagined · landscape · sustained*<br>
Suggested methods — refraction, reflection, fields<br>
Controls — ripple spacing, pool depth, glow tint

### Campfire Dome Shield

A ring of fire spreads upward into a faint dome of warm light. The dome bends falling rain into droplets that slide over its curved surface.

*imagined · scene · sustained*<br>
Suggested methods — volumes, lighting, refraction<br>
Controls — dome height, dome thickness, ripple speed

## Night Falls Hard

Show dusk arriving across a landscape, the fog and dark creeping in, and the moment the creatures wake and begin to hunt.

### Dusk Line Crawl

A long shadow line creeps across the valley at dusk. Behind it the colour drains from the trees and the sky turns from gold to bruised violet.

*observed · landscape · transition*<br>
Suggested methods — shadows, fields, color<br>
Controls — shadow speed, line softness, horizon tint

### Fog Bank Arrival

A low grey fog rolls down from the ridge and fills the hollows. Treetops stick out of the mist while the lower trunks vanish from sight.

*observed · landscape · sustained*<br>
Suggested methods — volumes, scattering, depth<br>
Controls — fog density, bank speed, ground height

### Torch Glow Cutoff

At night a torch carves a bright hole into the darkness. Its edge stays hard and the shadows beyond it stretch into long wedges across the ground.

*designed · scene · reactive*<br>
Suggested methods — lighting, shadows, masking<br>
Controls — torch radius, flicker rate, cut edge

### Eyes at the Tree Line

Pairs of pale eyes open one at a time along the tree line. Each pair blinks as the torchlight sweeps past and closes once the light lands on it.

*imagined · scene · reactive*<br>
Suggested methods — sprites, lighting, noise<br>
Controls — eye count, blink rate, spacing

### Stars Blink Out

As a storm front arrives, the stars wink out from the horizon upward. A dark cloud bank swallows the last bright points in one slow sweep.

*observed · landscape · transition*<br>
Suggested methods — particles, lighting, depth<br>
Controls — star count, fade speed, cloud drift

### Night Wolf Trail

A line of pale prints appears on the damp path each night. Each print lights for a moment, then fades as the next one appears further along the trail.

*designed · landscape · loop*<br>
Suggested methods — trails, shadows, motion<br>
Controls — trail length, step spacing, ground glow

### Monsters Pour from Caves

At dusk, dark openings in the hillside exhale shapes that pour down the slope. The shapes spread across the valley floor and gather at the edge of the campfire glow.

*imagined · landscape · once*<br>
Suggested methods — particles, displacement, motion<br>
Controls — spawn count, swarm speed, hole width

### Light Eats the Night

A dark disc slides across the sun at dusk and turns the sky blue-black. A ring of pale light forms around its edge while the warmth of the world slowly drains away.

*imagined · planetary · transition*<br>
Suggested methods — lighting, depth, color<br>
Controls — shade radius, eclipse speed, ring width

## Tools Giving Way

Show durability wearing down on a tool, a sharp break when it fails and the shards that scatter when it gives out.

### Durability Bar Flicker

A tool's durability bar sits in the corner and blinks red once it drops low. Each tick of wear shortens the bar a notch and its colour sinks toward orange.

*designed · screen · reactive*<br>
Suggested methods — typography, color, animation<br>
Controls — bar length, flicker rate, warning threshold

### Handle Crack Creep

A thin crack creeps along a wooden handle after many swings. Each new strike widens it a little and a pale line shows where the grain is splitting.

*observed · object · sustained*<br>
Suggested methods — fracture, growth, lighting<br>
Controls — crack length, creep speed, grain depth

### Blade Nick Bloom

A steel blade takes a hard hit and a small notch bursts from the edge. Tiny bright flecks fly off and the new gap catches the light in a thin white line.

*observed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — nick count, chip size, edge flash

### Tool Shatter Shower

A pickaxe breaks at the head and its shards scatter across the ground. Each piece spins once, bounces on the stone and lies still.

*observed · object · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — shard count, spin speed, fall distance

### Mended Seam Glow

A repaired tool shows a faint glowing seam where the crack was filled. The seam brightens as the repair finishes and fades slowly into the grain.

*designed · object · transition*<br>
Suggested methods — lighting, fields, texture<br>
Controls — seam width, glow strength, fade time

### Wood Chewed Through

A wooden shaft wears through in a slow ring of notches. Each notch pulls fibres loose and the head drops away as the last strands snap.

*observed · object · once*<br>
Suggested methods — displacement, fracture, texture<br>
Controls — bite depth, chunk size, fiber count

### Rust Creeps the Steel

A steel tool left out in the rain grows brown patches around its edges. The patches spread outward, speckle the blade and deepen into pits over time.

*observed · object · sustained*<br>
Suggested methods — color, growth, texture<br>
Controls — rust spread, patch count, pit depth

### Last Swing Overheat

Pushing a tool past its limit makes the head glow and shimmer like hot air. The metal bends the light in wavering bands until it cools into a dull ash grey.

*imagined · object · reactive*<br>
Suggested methods — color, lighting, distortion<br>
Controls — heat glow, shimmer width, overheat rate

## Block Break Cracks

Trace how a block of stone, wood or dirt takes damage in stages, with cracks across its faces and a hollow opening where it gives way.

### Stage One Hairline

A cube of stone takes its first hit and a faint hairline crosses one face. The line runs straight across the corner and stops at the edge.

*observed · object · once*<br>
Suggested methods — decals, fracture, texture<br>
Controls — crack count, crack length, face count

### Crack Stage Ladder

Each strike advances the block through a ladder of cracks that spread from the struck face. Every stage adds more branches until the surface looks like broken glaze.

*designed · object · sustained*<br>
Suggested methods — decals, fracture, color<br>
Controls — stage count, crack density, dust count

### Corner Chip Lift

A corner of the block pops out in a small wedge and falls away. The gap shows a darker interior face that casts a sharp shadow across the ground.

*observed · object · once*<br>
Suggested methods — fracture, displacement, shadows<br>
Controls — chip size, lift height, shadow depth

### Crumbling Dirt Rain

Loose dirt on a block face slides away in small grains with each hit. The falling grains leave a fresh pale patch that shows the layers beneath the surface.

*observed · object · reactive*<br>
Suggested methods — particles, displacement, trails<br>
Controls — grain count, fall speed, pile height

### Wall Hollow Reveal

A cracked block tears open and reveals a hollow chamber behind its face. Light from the entrance slides across the inside walls as the opening grows wider.

*designed · scene · transition*<br>
Suggested methods — masking, depth, lighting<br>
Controls — hole width, reveal speed, inner glow

### Wood Grain Split

A wooden log splits along its grain with a clean sideways crack. Splinters peel off in long curls and the freshly split faces show pale rings.

*observed · object · once*<br>
Suggested methods — fracture, texture, trails<br>
Controls — split count, grain width, splinter length

### Glass Web Block

A clear block shows cracks as glowing radial webs that bend the light beneath. Each strike spreads a new web of lines that refracts the view behind the block.

*imagined · object · reactive*<br>
Suggested methods — fracture, refraction, lighting<br>
Controls — web spread, lens shift, crack glow

### Mined Block Lattice

A solid cube breaks into a lattice of smaller cubes and the outer cells drop away. Only the inner frame remains, hanging in the air as a skeleton of the original block.

*imagined · object · transition*<br>
Suggested methods — geometry, fracture, depth<br>
Controls — lattice scale, cell count, cell drop
