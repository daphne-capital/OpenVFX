[All domains](../README.md) · [Source data](../domains/beat-em-ups.json) · [Contribution guide](../../CONTRIBUTING.md)

# Beat-em-ups and Hack-and-Slash

Side-scrolling brawls and crowd-clearing sweeps turn streets and arenas into fast, readable spectacle of launches, crates and ranked finishers.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Lane and Arrow](#lane-and-arrow)
- [Crate Pantry](#crate-pantry)
- [Juggle Chains](#juggle-chains)
- [Crowd Tide](#crowd-tide)
- [Style Letters](#style-letters)
- [Launch Skyward](#launch-skyward)
- [Borrowed Arms](#borrowed-arms)
- [Slow Finish](#slow-finish)

## Lane and Arrow

Show a side-scrolling street pointing the player onward with arrows, markers and parallax cues that appear only when the path opens.

### Go Arrow Swell

When the last foe on the street falls, a bright arrow rises from the pavement beside the player. It pulses forward three times, then slides off the right edge of the frame.

*designed · screen · reactive*<br>
Suggested methods — typography, motion<br>
Controls — arrow size, pulse rate

### Parallax Signposts

As the camera pans right, signposts in the middle distance slide slower than the storefronts. Each sign swings its pointing arm toward the next block whenever the street bends.

*designed · scene · sustained*<br>
Suggested methods — depth, camera<br>
Controls — parallax depth, sign spacing

### Shutter Gate Wipe

At the end of a block, a row of shutters rolls up from left to right. Each one reveals a glowing arrow, and the next street slides in behind the moving edge.

*designed · screen · transition*<br>
Suggested methods — masking, motion<br>
Controls — wipe speed, gate count

### Dust Drift Compass

Dust kicked up by running feet hangs in the air and drifts toward the open side of the street. The drift keeps pointing the way the brawlers are heading, even after they stop.

*observed · scene · sustained*<br>
Suggested methods — particles, fields<br>
Controls — dust drift, trail length

### Neon Arrow Rain

A column of drifting neon arrows falls slowly above the street, each one landing on the pavement and pointing toward the exit. When the last arrow touches down, the column rises back up and repeats.

*designed · scene · loop*<br>
Suggested methods — particles, instancing<br>
Controls — arrow count, fall speed

### Chalk Route Line

A chalk line appears on the pavement, drawn by an unseen hand from the player toward the exit. The line brightens wherever the next wave of foes is hiding, then fades to a faint dotted trail.

*designed · scene · transition*<br>
Suggested methods — decals, lighting<br>
Controls — line width, glow reach

### Lamp Shadow Pointer

A streetlamp casts a long shadow across the lane. As the sun sinks, the shadow lengthens toward the exit and its tip sharpens into a point that aims at the next gate.

*observed · scene · sustained*<br>
Suggested methods — shadows, time<br>
Controls — lamp angle, shadow length

### Fold Map Street

The street folds itself into a flat sheet of glowing arrows and the player's silhouette slides along the crease. The sheet unfolds at the exit and drops the figure into the next block.

*imagined · abstract · transition*<br>
Suggested methods — geometry, fields<br>
Controls — fold depth, slide speed

## Crate Pantry

Show breakable crates and barrels bursting into food and small rewards, from a lone apple to a feast spilling across the lane.

### Crate Splinter Burst

A wooden crate takes a heavy strike and its slats split outward in a clean fan. An apple and a sack of rice tumble from the cracked box and bounce across the lane.

*designed · object · once*<br>
Suggested methods — fracture, particles<br>
Controls — splinter count, burst force

### Barrel Hoop Pop

A barrel shudders, then its iron hoops pop off one by one and spin away. The staves loosen and a stack of bread rolls drops through the gap.

*designed · object · once*<br>
Suggested methods — meshes, motion<br>
Controls — hoop speed, roll distance

### Melon Crate Splash

A crate of melons cracks open and the fruit bounces across the stones. Each melon bursts into a few sweet droplets that splash in a fan and dry into bright streaks on the ground.

*designed · object · once*<br>
Suggested methods — particles, fluids<br>
Controls — bounce height, juice spread

### Chain Crate Reaction

One smashed crate sends a shockwave along a row of stacked boxes. Each box breaks a fraction of a second later, scattering drumsticks and bags of noodles into the lane.

*designed · scene · reactive*<br>
Suggested methods — instancing, motion<br>
Controls — chain delay, crate count

### Tray of Tiny Dishes

A broken crate releases a tray of tiny dishes that unfolds into a ring orbiting the player. Each dish glows warm as it passes, then the ring folds back into the tray and waits for the next crate.

*imagined · body · loop*<br>
Suggested methods — instancing, lighting<br>
Controls — dish count, orbit radius

### Ingredient Whirl

A burst crate lifts its loose ingredients into a small whirlwind over the lane. Peppers, leaves and noodle curls circle upward, and each one flashes as it passes the player before settling on the pavement.

*designed · scene · transition*<br>
Suggested methods — particles, lighting<br>
Controls — whirl height, spin speed

### Jar Glaze Glitter

A clay jar shatters with a puff of pale dust. Glazed fragments spin away and catch the light, each one flashing for a moment as it turns before dropping onto the stones.

*observed · micro · once*<br>
Suggested methods — fracture, reflection<br>
Controls — shard count, glint rate

### Crumb Trail Lead

Crumbs and sauce drips spill from a split sack and form a ribbon of small glints that leads the player along the lane toward the next crate. The ribbon narrows and widens with each step.

*designed · scene · sustained*<br>
Suggested methods — ribbons, trails<br>
Controls — crumb density, ribbon width

## Juggle Chains

Show an enemy kept aloft through a sequence of strikes, with bounces, tethers and walls that shape each rise and fall.

### Shadow Descent Mark

A dark oval on the pavement shrinks beneath an airborne foe and grows again on each rebound. The oval tracks the rise and fall of the juggle, so the height is readable at a glance.

*designed · scene · sustained*<br>
Suggested methods — shadows, motion<br>
Controls — shadow size, bounce rate

### Ground Bounce Ring

When a juggled foe bounces off the ground, a pale ring ripples outward across the paving. The ring bends the grass and lifts a thin curtain of dust that settles as the foe rises again.

*designed · scene · once*<br>
Suggested methods — displacement, particles<br>
Controls — ring width, dust lift

### Tether Chain Lift

Glowing chain links rise from the player's fist and lash each struck foe upward. The links hang between the two bodies and drop away one by one as the airborne foe falls back to the street.

*imagined · body · reactive*<br>
Suggested methods — ribbons, lighting<br>
Controls — link count, tether glow

### Foe Swap Thread

A thin thread of light stretches from the old foe to the new one when the player switches targets. The thread pulls the second figure into the air, then snaps loose at the top of its rise.

*designed · body · reactive*<br>
Suggested methods — fields, motion<br>
Controls — thread length, pull force

### Rebound Pinball

Juggled foes bounce between invisible walls of the arena in a steady loop. Each rebound leaves a fading arc, and the arcs overlap into a lattice of pale trails that hangs above the street.

*imagined · scene · loop*<br>
Suggested methods — trails, depth<br>
Controls — bounce count, arc fade

### Cloth Snap Upward

Each strike snaps the loose jacket of a falling foe upward into sharp folds. The cloth flaps for a moment, then drops in a straight line as the figure reaches the pavement.

*designed · body · once*<br>
Suggested methods — meshes, motion<br>
Controls — cloth length, snap speed

### Micro Grit Shower

Tiny grains of grit leap from the pavement where a foe's heel lands. They scatter in short arcs that outline the moment of impact before the surface goes still again.

*observed · micro · once*<br>
Suggested methods — particles, displacement<br>
Controls — grain count, scatter arc

### Sky Kick Platform

A thin glass platform appears beneath the airborne foe for each strike, letting it bounce upward one step at a time. The last platform cracks and shatters, and the foe drops through the falling shards.

*imagined · scene · sustained*<br>
Suggested methods — geometry, fracture<br>
Controls — platform count, shatter depth

## Crowd Tide

Sweep through hundreds of foes at once, with dust fans, parting waves and piles that show the crowd giving way.

### Sweep Fan Arc

A wide crescent of light sweeps across the crowd in a single motion. Every figure it touches is pushed outward, and the ground beneath the arc flattens into a dust fan that drifts away.

*designed · scene · once*<br>
Suggested methods — trails, displacement<br>
Controls — arc width, wave speed

### Crowd Parting Tide

Hundreds of small figures roll toward the player like surf. When the sweep cuts through, the flow splits into two banks that wash back and pile against the arena walls.

*designed · landscape · sustained*<br>
Suggested methods — fluids, displacement<br>
Controls — tide height, split width

### Scatter Dust Bursts

Each point where a foe is knocked away bursts into a small dust cloud. The clouds spread across the field and the air grows hazy until the sweep's last figure has landed.

*observed · scene · once*<br>
Suggested methods — particles, volumes<br>
Controls — cloud density, scatter radius

### Lit Silhouettes Flicker

A ring of distant figures flickers on and off in unison as the sweep's light passes over them. Each figure dims as it falls away, and the field of lights keeps pulsing until the next wave arrives.

*designed · scene · loop*<br>
Suggested methods — instancing, lighting<br>
Controls — figure count, flicker rate

### Mounted Wedge Charge

A heavy wedge of armoured runners drives through the crowd. Foes scatter to both sides like leaves in a gust, and the wedge's point leaves a clear lane that closes slowly behind it.

*designed · scene · transition*<br>
Suggested methods — displacement, motion<br>
Controls — wedge width, push force

### Fallen Pile Mounds

Figures knocked to the edge of the sweep pile into soft mounds beside the path. Each mound slowly sinks into the paving while the next wave steps over the top of it.

*designed · scene · sustained*<br>
Suggested methods — decals, displacement<br>
Controls — mound height, sink rate

### Lantern Sea Rise

Each fallen figure releases a paper lantern that lifts off the square. Hundreds of lanterns drift skyward in a slow current until the whole square glows and the sweep's path is marked in light.

*imagined · landscape · once*<br>
Suggested methods — instancing, lighting<br>
Controls — lantern count, rise speed

### Planetary Impact Map

Seen from high above, each foe is a dot in a vast field. The sweep blinks dots out in a bright line across the map, and the cleared path glows and cools to a steady band of color.

*imagined · planetary · transition*<br>
Suggested methods — data, color<br>
Controls — dot count, clear speed

## Style Letters

Rank letters that grade a fight's flow, rising and falling with each combo, shown through flashes, medals and dials.

### Rank Letter Bounce

A large capital letter drops onto the screen, bounces once and settles into place. Sparks rise around its edges, and the letter shrinks into a small badge in the corner of the frame.

*designed · screen · once*<br>
Suggested methods — typography, motion<br>
Controls — letter size, bounce height

### Letter Meter Drain

A thin bar beside the letter empties slowly while no hits land. When it runs out, the letter flickers down one step and the bar refills from the left edge.

*designed · screen · sustained*<br>
Suggested methods — masking, typography<br>
Controls — drain rate, bar width

### Rank Up Split

A higher rank letter rises out of a flash of light, pushing the old letter into two halves that slide apart. Gold confetti falls behind the larger letter as it settles into place.

*designed · screen · transition*<br>
Suggested methods — typography, particles<br>
Controls — split gap, burst count

### Medal Row Shine

Each finished combo adds a small medal to a row along the bottom of the screen. The medals shine in order from left to right, and a fresh one lights up beside the newest letter.

*designed · screen · reactive*<br>
Suggested methods — instancing, lighting<br>
Controls — medal count, shine delay

### Crowd Breath Letter

The rank letter is written in glowing smoke above the arena. Each shout from the crowd lifts a puff that joins the letter's strokes, so a louder crowd draws a bolder and taller mark.

*imagined · scene · reactive*<br>
Suggested methods — audio, volumes<br>
Controls — stroke weight, puff count

### Ink Rank Stroke

A single calligraphic stroke draws a grade across a bare panel. Its tail flicks off a few ink drops, and a final dot lands in the corner as the wet ink dries to a glossy black.

*designed · object · once*<br>
Suggested methods — ribbons, displacement<br>
Controls — stroke speed, ink spread

### Grade Dial Click

A needle sweeps across a circular gauge marked with letter grades. It passes the old grade and clicks into the next one with a snap of light that runs around the rim.

*designed · screen · transition*<br>
Suggested methods — motion, lighting<br>
Controls — needle speed, dial radius

### Ranked Constellation

A grade is written as a constellation above the arena, each star lighting in turn as the combo grows. A higher rank stretches the figure into a wider shape, and the stars fade in a slow loop.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, depth<br>
Controls — star count, grade span

## Launch Skyward

Show air launchers that lift a foe with a rising column, trails, impact marks and arcs that read as one clear beat.

### Uppercut Column

A rising uppercut throws a column of dust and loose gravel beneath the foe. The foe rides the column into the air, and the dust thins into scattered crumbs as the figure climbs out of sight.

*designed · body · once*<br>
Suggested methods — particles, displacement<br>
Controls — column height, lift speed

### Launch Trail Ribbon

A bright ribbon curls up behind the airborne foe as it climbs. The ribbon thins into a faint line that hangs in the sky after the foe passes the top of its arc.

*designed · scene · sustained*<br>
Suggested methods — ribbons, trails<br>
Controls — ribbon width, fade rate

### Ceiling Crack Mark

A launched foe strikes an overhead beam and the impact splits a pale web of cracks across the ceiling. The cracks fade slowly as the foe falls back toward the floor.

*designed · scene · once*<br>
Suggested methods — fracture, decals<br>
Controls — crack spread, fade time

### Floor Ring Ripple

A ring of pressure ripples travels through the painted floor under a rising foe. Lines bend where the ring passes and straighten again behind it, leaving the street as flat as before.

*observed · scene · once*<br>
Suggested methods — displacement, distortion<br>
Controls — ring radius, ripple count

### Arc Shadow Stretch

An illustrative model of the launch shows the foe's shadow stretching across the street as the figure climbs. The shadow narrows at the top of the arc, then lengthens as the foe falls.

*inferred · scene · sustained*<br>
Suggested methods — shadows, geometry<br>
Controls — arc height, sun angle

### Dust Fall Reverse

Dust rising from the launch point falls back in slow curved sheets after the foe is airborne. The sheets retrace the foe's arc in reverse before settling on the stones.

*observed · scene · once*<br>
Suggested methods — particles, fluids<br>
Controls — fall curve, dust count

### Kite Launch Lines

Thin silver lines tie the launched foe to the player's fist and swing the figure in a wide oval. Each loop draws a fading outline, and the outlines stack into a bright coil above the street.

*imagined · body · loop*<br>
Suggested methods — ribbons, motion<br>
Controls — line count, swing radius

### Sky Cut Band

A launcher slices the sky with a horizontal band and the sky beyond the cut is revealed as a second layer of clouds. The upper layer folds down and becomes the next arena as the foe lands.

*imagined · abstract · transition*<br>
Suggested methods — masking, depth<br>
Controls — band height, fold speed

## Borrowed Arms

Show weapons dropped mid-brawl, grabbed in a flash and put to use, with glints, shimmering outlines and echoes at each change of hands.

### Pipe Drop Glint

A steel pipe falls from a rooftop and rings sharply as it lands in the lane. A quick glint slides along its length and marks it as something the player can grab.

*designed · object · once*<br>
Suggested methods — lighting, motion<br>
Controls — drop height, glint count

### Grab Arc Pull

As the player reaches for the dropped weapon, a thin arc of light stretches from the hand to the handle. The weapon snaps into the palm along the arc, and the light vanishes as the grip closes.

*designed · body · transition*<br>
Suggested methods — trails, motion<br>
Controls — arc speed, snap delay

### Weapon Shimmer Outline

Every weapon on the ground carries a soft outline that shimmers at its edge. The outline brightens and pulses slowly until the player comes close enough to pick the weapon up.

*designed · object · sustained*<br>
Suggested methods — lighting, masking<br>
Controls — outline width, pulse rate

### Handle Sparks on Swing

Each swing with a borrowed weapon leaves a row of sparks along its tip. The sparks shift from white to orange as the weapon's wear meter drops, warning that it will soon break.

*designed · body · reactive*<br>
Suggested methods — particles, color<br>
Controls — spark density, wear tint

### Sword in Asphalt Ring

A sword sticks point-first in the asphalt and the ground around its base cracks in a ring. Dust settles as the handle begins to hum, and the hum sets a steady rhythm of tiny sparks.

*designed · object · once*<br>
Suggested methods — fracture, particles<br>
Controls — crack radius, hum rate

### Blade Seam Break

A weakened blade splits along a hairline seam. Its glittering fragments spin outward and dissolve in the air before they reach the ground.

*designed · micro · once*<br>
Suggested methods — fracture, particles<br>
Controls — seam count, fragment life

### Echo Hand Blur

When a weapon changes hands, the former holder's swing lingers as a faint echo of blurred arcs. The echoes fade over several frames and leave the new fighter's swing lit in their place.

*imagined · body · loop*<br>
Suggested methods — trails, time<br>
Controls — echo count, echo fade

### Living Staff Thread

A staff sprouts a bright thread from its tip whenever it strikes. The thread pulls back toward the shaft and weaves into a braided cord that thickens with every hit.

*imagined · object · reactive*<br>
Suggested methods — ribbons, noise<br>
Controls — thread length, braid count

## Slow Finish

Stretch the last blow of a brawl across the arena, with rings, debris and camera moves that linger before the scene resumes.

### Arena Shock Ring

A finisher's shock ring crawls outward across the arena at a fraction of normal speed. Grass bends in its path and the puddles ripple into rings that overlap slowly before the surface is still.

*designed · landscape · once*<br>
Suggested methods — displacement, fields<br>
Controls — ring speed, bend width

### Lingering Debris Hover

Rubble and crate splinters hang in the air as the finisher lands. They turn slowly, each catching a sliver of light, before dropping back to the floor in staggered order.

*designed · scene · once*<br>
Suggested methods — particles, motion<br>
Controls — fragment count, arc slowness

### Pull Back Reveal

After the finisher lands, the view pulls back at a slow, steady pace. The impact point shrinks into a small ring of cleared space while the broken fence line rises into view.

*designed · screen · transition*<br>
Suggested methods — camera, motion<br>
Controls — pull distance, pull speed

### Gold Limb Glow

Light gathers along the striking arm and fills the frame with a warm gold flash. The glow dims back to the normal palette across the slowed beat, leaving the striking limb tinted for an instant.

*designed · body · once*<br>
Suggested methods — lighting, color<br>
Controls — flash width, fade curve

### Finisher Time Ripple

Time slows in a ring that moves outward from the strike. Each falling object enters the ring at its own moment, so the nearest debris hangs longest while the far crowd still moves at normal speed.

*imagined · screen · transition*<br>
Suggested methods — time, displacement<br>
Controls — ripple radius, hang time

### Outline Lattice Hold

During the finisher every foe in the crowd freezes into a lattice of glowing outlines that hangs over the arena. Each outline snaps back into motion in a shuffled order and the lattice dissolves into dust.

*imagined · scene · once*<br>
Suggested methods — geometry, time<br>
Controls — outline glow, release order

### Tail of Light

The finisher's arm leaves a tail of light that hangs in the air for a beat, bending gently as the fist passes through it. The tail fades from the tip back to the shoulder.

*designed · body · sustained*<br>
Suggested methods — trails, lighting<br>
Controls — tail length, fade speed

### Flooded Square Mirror

A finisher lands in a flooded square and the reflection of the crowd ripples in slow motion before the water settles into a mirror.

*designed · scene · once*<br>
Suggested methods — reflection, fluids<br>
Controls — ripple width, settle time
