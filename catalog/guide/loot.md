[All domains](../README.md) · [Source data](../domains/loot.json) · [Contribution guide](../../CONTRIBUTING.md)

# Treasure, Loot and Crafting

Chests spring open, coins pour and gear gains light as treasure is found, combined, upgraded and hoarded.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Chest Openings](#chest-openings)
- [Coin Showers](#coin-showers)
- [Rarity Glows and Beams](#rarity-glows-and-beams)
- [Item Drops](#item-drops)
- [Gem Sparkle](#gem-sparkle)
- [Crafting Benches](#crafting-benches)
- [Upgrade and Enchant Sequences](#upgrade-and-enchant-sequences)
- [Legendary Forges and Dragon Hoards](#legendary-forges-and-dragon-hoards)

## Chest Openings

Lids lift, locks release and the dark inside a chest starts to glow as its reward is revealed.

### Lid Hinge Ratchet

A brass latch clicks open and the lid rises in ratcheted steps. Warm light spills across the stone floor, stretching a bright wedge that slides toward the viewer.

*observed · object · once*<br>
Suggested methods — animation, meshes, lighting<br>
Controls — hinge count, lid angle, light spill

### Mimic Tongue Unrolls

A chest seems to hesitate, then a dark tongue of cloth unrolls from under the lid to taste the air. When a coin pouch drifts near, the tongue snaps back and the lid slams shut.

*inferred · object · reactive*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — tongue length, snap speed, jaw gap

### Chest Half Buried in Dune

A wooden chest lies half buried in a dune. Sand pours from the crack along its lid in a thin golden curtain that thickens as the lid lifts clear of the crest.

*observed · landscape · sustained*<br>
Suggested methods — fluids, particles, masking<br>
Controls — dune slope, pour rate, lid clearance

### Vault Dial Sequence

Three brass dials spin in turn across a vault door, each one clicking into its notch. When the last notch locks, a thin ring of light runs around the frame and the bolts slide back.

*designed · scene · transition*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — dial count, tumbler gap, glow delay

### Chest Opening in Reverse

A chest that was already opened closes itself, its lid running backward through the same gold seams. Each tarnished hinge takes back its shine, and a coin rises out of the open hand that spent it.

*imagined · object · transition*<br>
Suggested methods — time, meshes, particles<br>
Controls — rewind span, seam count, lid memory

### Lid Opens Into a Room

The lid of a small brass chest swings up and becomes the wall of a hall. The camera slides through the gap into a room where every item the chest ever held sits on its own lit shelf.

*imagined · scene · transition*<br>
Suggested methods — depth, camera, masking<br>
Controls — lid width, room depth, shelf count

### Gold Seam Ribbon

A tight ribbon of gold thread slips loose from a box and unwinds in one spiral that tugs each buckle open in turn. When the last buckle pops, the ribbon lifts into a bright bow and dissolves into dust.

*designed · object · once*<br>
Suggested methods — ribbons, lighting, animation<br>
Controls — seam count, ribbon width, unwind time

### Cabinet of a Thousand Drawers

A cabinet of thousands of tiny drawers slides open in rolling waves, each drawer lit from inside by a different gem color. The waves reverse and close the drawers from the bottom up, leaving one drawer still glowing.

*imagined · scene · loop*<br>
Suggested methods — instancing, animation, depth<br>
Controls — drawer count, pull speed, stack height

## Coin Showers

Coins fall, bounce, roll and stack, changing their sound and sparkle as the pile grows and spills over.

### Coin Shower Arc

A handful of gold coins flies up from a broken jar and hangs at the top of its arc. They tumble back down together, catching the light on every turn until they strike the floor in a glittering spray.

*observed · scene · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — coin count, arc height, spin rate

### Coin Stack Slump

A tall column of coins leans, one edge at a time, as the lower coins slide out from beneath. Each coin that drops rings with a bright glint before the stack settles into a wider, lower heap.

*observed · object · sustained*<br>
Suggested methods — meshes, geometry, shadows<br>
Controls — stack height, slump rate, bevel depth

### Coin Sinking Through Reef Light

Coins sink through a shallow reef where the water is clear green and bright. Each coin falls more slowly than the last, halting in midwater and hanging like a ring of gold plankton lit from above.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, refraction, particles<br>
Controls — depth bands, drift speed, silt density

### Coin Gravity Flip

Gravity reverses over a treasure room and a shower of coins streams upward into a bright ceiling. When the field fades, the coins fall back onto a pile that was already waiting on the ceiling.

*imagined · scene · transition*<br>
Suggested methods — motion, fields, animation<br>
Controls — flip height, coin count, fall delay

### Coin Slot Rings

Each coin dropped into a slot strikes a small meter and throws a ring of spark flecks. Stronger strikes scatter wider rings that fade out before the next coin ring lands.

*designed · screen · reactive*<br>
Suggested methods — audio, particles, motion<br>
Controls — pitch step, burst size, ring decay

### Silver Coin Confetti

A shower of silver coin symbols drops across a results screen and each one flips to show its face. The faces wash away in the order they landed, leaving an empty scoreboard behind.

*designed · screen · once*<br>
Suggested methods — particles, color, masking<br>
Controls — confetti count, coin tilt, fade delay

### Mint Press Stamp

A stamping press comes down on a blank disc of metal and a bright flash throws off a fan of hot flakes. The disc lifts clear, showing a freshly raised profile bordered by a fine rim of scale.

*observed · object · once*<br>
Suggested methods — displacement, particles, lighting<br>
Controls — press depth, blank size, flash count

### Tide of Coins

A tide of gold coins rolls in across a cold planet, each wave curling over the horizon as a bright crest of metal. The coins ebb back in silence and leave thousands of round craters glowing in the dusk.

*imagined · planetary · loop*<br>
Suggested methods — fluids, instancing, lighting<br>
Controls — tide height, coin size, wave period

## Rarity Glows and Beams

Rarity shows as color, rays and pulse rate, so a rare item can be read at a glance from across a room.

### Rarity Ladder Glow

Five item tiles sit in a row, each glowing a little more strongly than the one before it. The strongest tile breathes slowly, its halo swelling and easing against the dark background like a held note.

*designed · object · sustained*<br>
Suggested methods — lighting, color, noise<br>
Controls — tier count, glow radius, pulse rate

### Beam From the Crate

A rare crate hits the ground and a tall column of colored light bursts up from its lid. The column narrows to a thin line that stays visible through the dust cloud above the crowd.

*designed · scene · once*<br>
Suggested methods — lighting, volumes, depth<br>
Controls — beam width, rise time, haze density

### Halo Rings Climb the Staff

A staff topped with a gem releases a ring of soft halos that climb toward its tip one after another. Each ring fades as it passes the crystal, and the next one is already rising from the handle.

*designed · object · loop*<br>
Suggested methods — sprites, motion, lighting<br>
Controls — ring count, climb speed, ring spacing

### Prism Shard Beam

A cut gem sits on a velvet tray and throws a narrow beam of rainbow light across the wall. Tilt the stone and the beam swings through the room, splitting into bright fans on every facet.

*observed · object · reactive*<br>
Suggested methods — refraction, scattering, lighting<br>
Controls — facet count, shard angle, beam spread

### Dim Rarity Bloom

A plain gray pouch opens and a faint white glow spills out, turning gold as the contents come into the light. The gold spreads across the table and washes the gray away like paint over dust.

*observed · object · transition*<br>
Suggested methods — color, lighting, depth<br>
Controls — bloom radius, fade speed, tint depth

### Ten-Tier Beam Stack

Above a dragon's cave, ten pale beams stack into a column that climbs past the clouds and into the dark. Each tier is tinted by the rarity it carries, and the far tips bend toward the stars.

*imagined · cosmic · loop*<br>
Suggested methods — lighting, instancing, depth<br>
Controls — tier count, ray length, color shift

### Rarity Tones Made Visible

A player's treasure sings a low chord and every item answers with a ring of colored light drifting from its surface. Each ring takes the hue of its pitch, so the room looks like a chord made of glass.

*imagined · body · sustained*<br>
Suggested methods — audio, lighting, sprites<br>
Controls — note count, ring width, tone shift

### Glow Seen Through Stone

A rare chest sits behind a stone wall and its light seeps through the joints as soft orange bands. The bands widen as the player comes closer and fade to a pinpoint when they walk away.

*inferred · scene · reactive*<br>
Suggested methods — masking, depth, lighting<br>
Controls — wall thickness, glow spread, fade distance

## Item Drops

Loot falls from crates, skies and enemies, and the way each item bounces and settles tells the player its worth.

### Crate Burst Drop

A wooden crate splits along its seams and a fan of bright items spills out in every direction. Each one tumbles, bounces off the floor and comes to rest with its glow turned up.

*observed · object · once*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — crate cracks, drop count, burst speed

### Parachute Supply Pod

A supply pod drifts down under a striped canopy, and its shadow grows across the snow below. When the pod touches down, the canopy collapses over it and a small cloud of powder lifts into the wind.

*observed · landscape · transition*<br>
Suggested methods — motion, shadows, meshes<br>
Controls — canopy size, descent speed, landing dust

### Drops Through Cloud Floors

Loot falls through a stack of cloud floors and each floor catches an item and paints it a new color. By the time the treasure reaches the ground, it is scattered across an entire country of weather.

*imagined · planetary · sustained*<br>
Suggested methods — particles, volumes, depth<br>
Controls — floor count, fall spacing, cloud thickness

### Item Magnet Trails

Coins and gems slide toward a cursor along curved paths, each one leaving a short comet tail that fades quickly. When they merge at the bottom of the screen, the tails fold into a single bright pulse.

*designed · screen · reactive*<br>
Suggested methods — trails, motion, sprites<br>
Controls — pull radius, trail length, snap delay

### Relic Frozen in Descent

A dropped relic strikes a pond and stops midway, sealed inside a bubble of clear ice. Frost creeps inward from the bank through the cracks until the relic is a dim shape under a pane of cloudy glass.

*inferred · object · transition*<br>
Suggested methods — refraction, texture, fields<br>
Controls — ice thickness, fall speed, frost crawl

### Loot Chute Slide

Items slide down a spiral chute, sparkling at each bend and dropping out of a slot at the bottom. A new item enters at the top each time the previous one clears the first curve.

*observed · scene · loop*<br>
Suggested methods — motion, lighting, meshes<br>
Controls — chute curve, speed count, item spacing

### Drop From Another Sky

Treasure falls from a sky made of other skies, each layer a different shade of night. The items cross a field of distant stars, trailing light across the nearest one before sinking into a lake of black glass.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, trails<br>
Controls — item count, fall length, star spacing

### Loot Label Timeline

Name labels for each dropped item appear in the order the items land, pinned above the heap. Each label bounces once and fades, while its item keeps glinting on the floor below.

*designed · screen · once*<br>
Suggested methods — typography, animation, lighting<br>
Controls — item count, bounce delay, label fade

## Gem Sparkle

Facets and cuts catch light in bright glints that travel, flicker and hold, giving each gem its own character.

### Facet Glint Path

A round-cut gem turns on dark cloth and each facet takes its turn flashing white. The glints run around the stone in a ring that never quite meets the first flash.

*observed · object · loop*<br>
Suggested methods — reflection, lighting, motion<br>
Controls — facet count, glint speed, flash width

### Four-Point Star Burst

A tiny four-point star blooms on the corner of a diamond and holds for a heartbeat. Its long rays shrink one at a time until only the bright core is left, and then that goes dark too.

*designed · object · once*<br>
Suggested methods — sprites, animation, color<br>
Controls — star points, twinkle rate, fade time

### Gem Keeping Yesterday's Sun

A pale green gem gives back sunlight a day late, so its sparkle arrives after the sun has moved on. Each facet flashes in the order yesterday's light struck it, leaving a trail of gold across the velvet.

*imagined · object · sustained*<br>
Suggested methods — lighting, time, color<br>
Controls — light lag, decay curve, core hue

### Glint Along a Chain

A glint runs along a gold necklace and hops from link to link as the chain sways. Where two links touch it pauses and sends out a short bright flare that fades in the shadow of the collar.

*observed · body · loop*<br>
Suggested methods — sprites, motion, reflection<br>
Controls — link count, chase speed, link tilt

### Geode Glitter Wall

Torchlight enters a geode and strikes a wall of pale crystals, each one returning a tiny dot of light. The dots drift in and out of focus as the torch moves, forming a field of quiet stars.

*observed · scene · sustained*<br>
Suggested methods — refraction, scattering, noise<br>
Controls — crystal size, cave depth, glitter density

### Gem Dust Halo

A ring worn on a finger throws off glittering dust whenever the hand closes around it. The dust forms a small halo that settles onto the skin and winks out one grain at a time.

*designed · body · reactive*<br>
Suggested methods — particles, fields, lighting<br>
Controls — dust density, ring radius, settle speed

### Light Inside a Diamond

A single ray of light enters a faceted diamond and bounces through a labyrinth of inner mirrors. Each path it takes writes a bright line across the cutaway, and the lines fade in the order the light escapes.

*imagined · micro · sustained*<br>
Suggested methods — volumes, refraction, geometry<br>
Controls — cut depth, ray bounce, inner pattern

### Glass Shard Splash

A gem drops onto a stone floor and bursts into a fan of tiny glass shards. Each shard glints at its own angle as it skids away and then settles into a bright scatter pattern.

*observed · object · once*<br>
Suggested methods — particles, lighting, scattering<br>
Controls — splash count, shard speed, catch angle

## Crafting Benches

Items on a workbench merge, mix and reshape as ingredients meet, fuse and form something new.

### Ingot Fusion Strike

Two ingots lie on a bench and a hammer strikes them together. A hot seam spreads a bright line between the metals until the pieces become one bar with a faint ridge down its middle.

*observed · object · once*<br>
Suggested methods — meshes, particles, lighting<br>
Controls — strike count, fuse seam, spark spread

### Recipe Grid Merge

Three ingredients are dragged into a crafting grid and each sinks into its slot with a soft click. When the last piece lands, the slots glow together and a new item rises from the center cell.

*designed · screen · reactive*<br>
Suggested methods — sprites, motion, typography<br>
Controls — slot count, merge delay, result glow

### Flask Mix Swirl

Three colored liquids pour into a glass flask and start to swirl in a single spiral. The streaks fade one by one until the flask holds a clear and even green.

*observed · object · sustained*<br>
Suggested methods — fluids, ribbons, color<br>
Controls — vial count, swirl speed, tint shift

### Gears Click Home

Loose gears slide into a brass frame and turn until each tooth finds its notch. With a last click they lock together and cast one crisp shadow across the bench.

*observed · object · once*<br>
Suggested methods — motion, meshes, shadows<br>
Controls — gear count, seat depth, snap angle

### Forge Hammer Rhythm

A smith's hammer rises and falls in a steady beat, its shadow stretching across the forge wall at each stroke. Sparks spray in a short fan from every blow and fall back into the coals.

*observed · scene · loop*<br>
Suggested methods — shadows, animation, audio<br>
Controls — strike rate, shadow length, spark size

### Quench Steam Reveal

A glowing blade plunges into a tub of water and a wide wall of steam rushes up around it. As the vapor clears, the metal shows a new color, a dark bluish sheen running down its length.

*observed · object · once*<br>
Suggested methods — fluids, volumes, lighting<br>
Controls — quench depth, steam width, blade glow

### Parts Remember Their Shape

Loose screws and wire scraps float above a bench and remember the device they used to be. As they reconnect, each part slides back through its past until a finished watch ticks in midair.

*imagined · scene · transition*<br>
Suggested methods — particles, feedback, time<br>
Controls — part count, memory span, merge depth

### Lattice Built From Starlight

A workbench of pale light is drawn across the night sky and each ingredient becomes a small star that the lattice pulls toward its center. When two stars touch, their light combines into a new constellation shaped like a tool.

*imagined · planetary · sustained*<br>
Suggested methods — geometry, lighting, instancing<br>
Controls — beam count, lattice spacing, star weight

## Upgrade and Enchant Sequences

Upgrades add layers of light and symbols that climb through an item, then settle into a finished glow.

### Socket Ring Climb

Three empty sockets sit around a ring of light, each waiting for a gem. As each gem lands the ring climbs one notch and a brighter arc of color spreads around its rim.

*designed · object · sustained*<br>
Suggested methods — sprites, motion, lighting<br>
Controls — socket count, climb speed, ring spacing

### Runic Etch Sequence

A blade is inscribed one stroke at a time and each rune cuts a thin line that fills with light. When the last rune is finished the whole pattern flares and sinks into the metal.

*designed · object · once*<br>
Suggested methods — typography, displacement, lighting<br>
Controls — glyph count, etch depth, ink glow

### Cloak Sheen Spread

A silver sheen runs down a cloak from collar to hem and the fabric brightens in its wake. Behind the sheen the cloth dims back to ordinary weave, leaving the enchantment in the hem.

*designed · body · transition*<br>
Suggested methods — fields, color, depth<br>
Controls — sheen width, spread speed, hem glow

### Level Tick Card

A number on an item card climbs one step at a time while a small badge pops in front of it. Each step flashes a bright tick and the card border warms by a shade.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — tick count, pulse width, badge size

### Upgrade Light Pillar

A column of white light rises from the upgraded weapon and fills the room for one heartbeat. The column thins into a ring of motes that rolls outward across the floor and settles on the walls.

*designed · scene · once*<br>
Suggested methods — volumes, lighting, particles<br>
Controls — pillar width, rise height, spark count

### Enchant Thread Weave

Glowing thread is woven through the fabric of a cape one pass at a time. Each new strand pulls the shimmer tighter until the whole panel hums with a steady pale blue.

*observed · object · sustained*<br>
Suggested methods — ribbons, geometry, lighting<br>
Controls — thread count, weave tightness, glow speed

### Enchantment That Grows Outward

A runic seed sinks into a sword hilt and sends up silver roots that branch along the blade. At each joint a small bloom opens, and when the last bloom closes the roots fold back into the metal.

*imagined · object · loop*<br>
Suggested methods — growth, fields, ribbons<br>
Controls — root count, bloom rate, fruit size

### Upgrades Stacked as Memories

Each upgrade a weapon has ever received becomes a translucent layer, and the layers stack like pages in a book. Thumbing through them replays every earlier shape of the blade, each one fading as the newest layer settles on top.

*imagined · abstract · transition*<br>
Suggested methods — time, feedback, depth<br>
Controls — layer count, echo delay, recall speed

## Legendary Forges and Dragon Hoards

Legendary gear is forged in enormous heat, and dragons guard hoards that glitter, slide and drift through their caves and skies.

### Mountain Forge Strike

A hammer the size of a hill comes down on a black peak and the mountain splits into bright orange seams. Sparks climb out of the fissures and fall back as slow embers across the valley.

*designed · landscape · once*<br>
Suggested methods — displacement, particles, lighting<br>
Controls — strike force, crack count, spark spread

### Hoard Slide Avalanche

A heap of gold on a cave slope gives way and a slow avalanche of coins pours down the incline. The leading edge fans across the floor as a glittering wave that buries a dropped helmet and then stops.

*observed · scene · once*<br>
Suggested methods — fluids, particles, displacement<br>
Controls — slide angle, pile depth, roll speed

### Dragon Warmth on Gold

A sleeping dragon exhales slowly over a heap of gold and each coin takes on a warm red shimmer. The glow spreads across the pile in a wave that rises and falls with every breath.

*observed · scene · sustained*<br>
Suggested methods — lighting, reflection, color<br>
Controls — coin count, glow reach, breath cycle

### Legendary Blade Hum

A long blade rests on a stand and a slow bright hum pulses along its edge. Each pulse lights a rune and leaves a faint silver ring hanging in the air.

*designed · object · loop*<br>
Suggested methods — sprites, lighting, audio<br>
Controls — rune count, hum pitch, halo spacing

### Forge Built From a Lost Star

Inside a dead star a smith hammers a blade made of its last light, and each strike sends out a ring of colored fire. The rings expand through the cooling shell until they reach its dark outer crust.

*imagined · cosmic · sustained*<br>
Suggested methods — fields, lighting, depth<br>
Controls — core temperature, ring count, shell depth

### Dragon Hoard as Weather

A dragon hoard lifts off the mountain and becomes a storm of gold that circles the peak in a long, slow vortex. Each coin catches sunlight as it passes, and the storm sheds coins onto the valley below like rain.

*imagined · planetary · loop*<br>
Suggested methods — particles, fluids, scattering<br>
Controls — coin count, storm pattern, drift speed

### Sword Folds Into Its Sheath

A sword folds up into a sheath, each fold closing with a bright snap of light along its seam. Once folded the sheath becomes a compact amulet that glows faintly in an open palm.

*designed · object · transition*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — fold count, blade length, flare time

### Hoard Under Glacier

A glacier sits over a dragon hoard and golden coins glow faintly through the blue ice like fish in a frozen pond. Each summer the ice thins and the glow grows bright enough to be seen from the valley road.

*imagined · landscape · sustained*<br>
Suggested methods — refraction, volumes, lighting<br>
Controls — ice depth, coin count, sun angle
