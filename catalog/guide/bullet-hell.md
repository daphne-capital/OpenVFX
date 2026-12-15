[All domains](../README.md) · [Source data](../domains/bullet-hell.json) · [Contribution guide](../../CONTRIBUTING.md)

# Bullet Hell and Arcade Shooters

Dense bullet patterns, near-miss sparks, screen-clearing bombs, pickups, scrolling starfields and score chains for fast shooters.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Spiral Volleys](#spiral-volleys)
- [Graze Sparks](#graze-sparks)
- [Bomb Clears](#bomb-clears)
- [Power-Up Pickups](#power-up-pickups)
- [Starfield Scroll](#starfield-scroll)
- [Boss Curtains](#boss-curtains)
- [Score Multipliers](#score-multipliers)
- [Imagined Pattern Types](#imagined-pattern-types)

## Spiral Volleys

Bullets leave their source in rotating formations that twist, nest and split into lattices the player must thread.

### Pinwheel Volley

A boss fires a ring of six bullets that each trail a curved tail as the whole ring rotates. Every fourth bullet lags behind and drops out of the spiral, leaving a clean gap for the player.

*designed · screen · loop*<br>
Suggested methods — animation, geometry, trails<br>
Controls — arm count, spin rate, shot gap

### Double Helix Stream

Two interleaved streams of bullets spiral upward from a turret in opposite directions. Their colors swap wherever the strands cross, so each crossing reads as a safe lane.

*designed · screen · sustained*<br>
Suggested methods — trails, geometry, color<br>
Controls — helix pitch, stream speed, strand gap

### Sunflower Seed Burst

A single burst lays its bullets out along a golden-angle seed pattern, each one blooming outward in sequence. The bullets settle into a dense flower of tiny gaps that closes over several seconds.

*designed · screen · once*<br>
Suggested methods — geometry, animation, particles<br>
Controls — seed count, fire angle, bloom speed

### Ripple Lattice

A lattice of bullets sits still until the player's ship crosses it. Each crossing sends a ring of motion outward that bends the neighboring bullets into a moving spiral.

*designed · screen · reactive*<br>
Suggested methods — fields, geometry, distortion<br>
Controls — ring spacing, ripple speed, grid density

### Clockwork Sweep

Bullets are laid out like the hands of a clock, each sweeping through its own arc at a different pace. Where two hands overlap, the bullets pause together and then accelerate in opposite directions.

*designed · scene · loop*<br>
Suggested methods — motion, geometry, time<br>
Controls — hand count, tick rate, sweep width

### Unwinding Curl

A tightly coiled spiral of bullets loosens into a fan as the boss enters its second phase. Each ribbon of bullets straightens in sequence, opening a wide field of safe lanes.

*designed · screen · transition*<br>
Suggested methods — ribbons, motion, fields<br>
Controls — curl tightness, unwind speed, release gap

### Starling Murmur

A cloud of bullets wheels across the field like starlings at dusk, tightening into a dense spiral before pouring apart in soft ripples. A fresh shot slips in at the edge as the cloud shifts shape.

*observed · scene · loop*<br>
Suggested methods — particles, fields, motion<br>
Controls — flock size, turn radius, wave speed

### Nested Orbit Engine

Shells of bullets orbit inside one another, each shell turning on its own axis. Every return to the start opens one shell into a three-dimensional spiral that reaches toward the player.

*imagined · abstract · loop*<br>
Suggested methods — geometry, instancing, motion<br>
Controls — orbit depth, shell count, return period

## Graze Sparks

Small bursts of light reward close passes, showing how near misses are caught, stored and released.

### Spark Fringe

A ship's outline gains a thin fringe of white sparks whenever a bullet passes within a hair of its hull. The sparks trail backward and fall in a thin curtain that hangs in the air for a moment.

*designed · body · sustained*<br>
Suggested methods — particles, lighting, trails<br>
Controls — fringe width, spark rate, fade time

### Near Miss Flick

A bullet grazes a ship's wing tip and a quick flick of bright sparks springs from the contact point. The flick breaks into a small fan of gold shards that spread across the screen.

*designed · object · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — miss distance, flick count, burst radius

### Skimmed Hull Scrape

A bullet skims just past the cockpit glass and leaves a bright scrape across the frame. Each graze shifts the sparks from white to gold as the graze count rises.

*designed · screen · reactive*<br>
Suggested methods — particles, distortion, color<br>
Controls — scrape depth, ember count, color shift

### Thread the Needle

Two bullets close a narrow slot and a streak of sparks races through the opening. The streak thickens as the gap narrows and vanishes once the ship clears the exit.

*designed · screen · reactive*<br>
Suggested methods — trails, particles, fields<br>
Controls — gap width, streak length, fade speed

### Ember Halo

A soft halo of hot embers circles the ship at a fixed distance and pulses with each near miss. Stray embers fall away from the halo and go out before they reach the edge of the screen.

*designed · body · loop*<br>
Suggested methods — lighting, fields, depth<br>
Controls — halo radius, pulse rate, ember life

### Sparkline Tally

Every near miss pushes a small tally of golden digits up from the ship. The digits drift outward in a curving stream and dissolve as the next graze arrives.

*designed · abstract · reactive*<br>
Suggested methods — typography, particles, motion<br>
Controls — tally size, drift speed, count decay

### Raindrop Glints

Sunlight from a passing car catches raindrops on a windshield, and each drop flashes a bright glint as the beam sweeps its edge. The glints scatter in sequence and fade where the rain runs thin.

*observed · micro · loop*<br>
Suggested methods — lighting, particles, refraction<br>
Controls — glint count, flash rate, lens size

### Gravity of Sparks

Sparks shed by near misses hang in midair and curve toward the ship like tiny moons. Each spark that reaches the hull dims and sinks into the skin as a faint warm mark.

*imagined · scene · sustained*<br>
Suggested methods — particles, fields, motion<br>
Controls — pull strength, spark life, orbit radius

## Bomb Clears

Show the full-screen release of a bomb, from the charge that builds to the wave that erases the field and the quiet afterward.

### Charge Before the Wipe

A ship gathers a glowing core while the bullets around it slow to a crawl. When the charge peaks the core splits into a flash that sends a ring rushing outward.

*designed · screen · transition*<br>
Suggested methods — lighting, particles, fields<br>
Controls — charge time, core size, pulse rate

### Shockwave Scrub

A bomb detonates and a broad ring of pressure sweeps across the field. Bullets it touches shatter into fragments that scatter outward and fade in the wake of the wave.

*designed · screen · once*<br>
Suggested methods — distortion, displacement, fields<br>
Controls — ring width, wipe speed, bullet breakup

### Erasure Dissolve

The screen clears in a grainy dissolve that starts at the ship and spreads outward. Bullets turn to dust in the order they were fired, and the last few linger faintly in the dark.

*designed · screen · transition*<br>
Suggested methods — masking, particles, depth<br>
Controls — dissolve speed, edge grain, clear delay

### Blank Frame Flash

A full-screen white flash swallows the whole playfield for one frame and then falls to black. The silhouettes of the bullets remain as faint negative shapes on the emptied field.

*designed · screen · once*<br>
Suggested methods — lighting, compositing, color<br>
Controls — flash length, bloom radius, fade time

### Light Eats Shadows

A bomb's light consumes the shadow of every bullet first, leaving the bullets themselves visible for a moment longer. The shadows regrow in reverse order once the glow ends.

*designed · screen · reactive*<br>
Suggested methods — shadows, lighting, volumes<br>
Controls — shadow length, absorb rate, recover time

### Scattered Crosses

A bomb throws out a cross of glowing blades in four directions, each one clearing a lane before it fades. The lanes close in slowly from the edges as the blades dim.

*designed · screen · once*<br>
Suggested methods — geometry, particles, motion<br>
Controls — cross count, spin speed, spread radius

### Ice Sheet Shatter

A bomb freezes the playfield into a sheet of glass that cracks outward from its center. The shards fall away one at a time, revealing a blank black sky underneath.

*imagined · screen · once*<br>
Suggested methods — fracture, meshes, lighting<br>
Controls — shard count, crack speed, cold glow

### Silent Field Echo

A bomb erases every bullet at once, but their cleared paths replay as faint echoes for several seconds. Each echo travels at a different speed until the field goes truly still.

*imagined · abstract · transition*<br>
Suggested methods — time, feedback, fields<br>
Controls — echo count, lag time, fade length

## Power-Up Pickups

Pickups drift, pulse and change the ship and its fire, showing what they grant and how they are collected.

### Floating Capsule

A capsule drifts across the field, bobbing up and down as its colored core rotates. When the ship touches it the shell breaks open and a band of light wraps around the hull.

*designed · object · loop*<br>
Suggested methods — lighting, animation, motion<br>
Controls — bob height, spin rate, glow pulse

### Weapon Swap Ring

A ring of six colored sigils spins around a pickup, each one stopping in turn as the weapon changes. The last sigil locks in place and the rest fade into the outer edge of the ring.

*designed · object · once*<br>
Suggested methods — geometry, color, lighting<br>
Controls — ring width, swap delay, hue count

### Firefly Pickups

Fireflies blink in loose clusters over a summer meadow, each flash a short pulse of warm light. Clusters that drift into the player's path flare together and then fade in a soft wave.

*observed · scene · loop*<br>
Suggested methods — particles, lighting, fields<br>
Controls — glow period, drift speed, cluster size

### Magnet Pull

When the ship's magnet activates, scattered pickups curve across the playfield toward it. They leave bright trails that converge on the hull and vanish one by one as they arrive.

*designed · screen · reactive*<br>
Suggested methods — fields, motion, trails<br>
Controls — pull radius, pull strength, trail length

### Shield Bloom

A shield unfolds around the ship as a glowing dome that flares briefly whenever a bullet strikes it. The dome thins to a faint rim as its strength drains away.

*designed · body · reactive*<br>
Suggested methods — lighting, fields, depth<br>
Controls — shield radius, bloom speed, hit flash

### Overdrive Pulse

Overdrive floods the screen with a warm tint that pulses with each shot. Bullets fired during the surge leave brighter trails that fade once the surge ends.

*designed · screen · sustained*<br>
Suggested methods — color, lighting, feedback<br>
Controls — pulse rate, tint depth, trail glow

### Crystal Bloom Drop

A pickup cracks open and a cluster of faceted crystals grows from its center in a few heartbeats. Each crystal holds one weapon upgrade and releases it as a small glowing shard when touched.

*imagined · object · once*<br>
Suggested methods — particles, growth, lighting<br>
Controls — crystal count, grow speed, shard length

### Pocket Dimension Cache

A pickup opens onto a smaller playfield tucked inside itself, where upgrades wait in neat rows. The inner field collapses back into the capsule as the ship takes one of them.

*imagined · abstract · transition*<br>
Suggested methods — compositing, depth, masking<br>
Controls — window size, nest depth, pull speed

## Starfield Scroll

Layers of stars, dust and streaks pass at different speeds to show motion, depth and the pace of the level.

### Parallax Drift

Three layers of stars slide past at different speeds, the nearest streaking fastest. When the scroll slows the streaks shorten into points and the whole field settles.

*designed · landscape · loop*<br>
Suggested methods — depth, motion, particles<br>
Controls — layer count, scroll speed, star density

### Warp Stripes

Stars stretch into bright lines radiating from a fixed point at the center of the screen. When the warp ends the streaks collapse back into dots and the field steadies.

*designed · cosmic · transition*<br>
Suggested methods — trails, geometry, motion<br>
Controls — stripe length, warp speed, focus point

### Nebula Dust Veil

A faint nebula of colored dust drifts across the background, lit from behind by distant stars. Thin patches of dust part as the ship passes through them and close again behind it.

*designed · scene · sustained*<br>
Suggested methods — fields, texture, lighting<br>
Controls — veil density, drift speed, glow tint

### Meteor Rain Trail

A shower of meteors streaks across a clear night sky, each one leaving a brief glowing tail. The tails linger after the meteors burn out and fade into the starfield.

*observed · scene · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — shower rate, tail length, flash brightness

### Asteroid Belt Scroll

A dense belt of tumbling rocks scrolls past, each one catching light on a different face. Rocks farther away dim and blur together into a dusty band across the screen.

*designed · cosmic · loop*<br>
Suggested methods — instancing, depth, motion<br>
Controls — rock count, belt width, spin rate

### Twinkle Constellation

Stars in a constellation blink at slightly different rates while faint lines appear between neighbors. Each line brightens as the stars at either end flicker together.

*observed · cosmic · loop*<br>
Suggested methods — lighting, fields, color<br>
Controls — star count, twinkle rate, link brightness

### Starfield Fold

The starfield bends into a curved sheet and its layers fold over one another like pages. Stars on the far side of the fold show through the near ones, then slide back into a flat plane.

*imagined · cosmic · transition*<br>
Suggested methods — geometry, depth, refraction<br>
Controls — fold angle, bend radius, layer gap

### Tide of Light Motes

Glowing motes rise and fall across the screen like a tide, carried by a current nobody can see. Where the tide reaches the bottom edge the motes turn and flow back up the frame.

*imagined · abstract · sustained*<br>
Suggested methods — particles, fields, motion<br>
Controls — mote size, tide period, pull strength

## Boss Curtains

Wide walls of bullets that a boss releases in sheets, showing how they open, close and leave openings for the player.

### Sheet of Rain

A boss releases a wide curtain of glowing bullets that falls across the playfield. A single gap drifts slowly along the curtain and the player moves to stay inside it.

*designed · screen · sustained*<br>
Suggested methods — particles, trails, fields<br>
Controls — curtain width, drop rate, gap position

### Opening Gate

Two bullet walls slide apart from the center of the screen to reveal a narrow corridor. The walls close again in the same order they opened, one segment at a time.

*designed · screen · transition*<br>
Suggested methods — displacement, masking, motion<br>
Controls — gate width, open speed, edge glow

### Folding Drapes

A curtain of bullets hangs like cloth and sways in a slow wave that travels down from the top. Each fold leaves a small pocket of safe space between two ripples.

*designed · screen · loop*<br>
Suggested methods — meshes, fields, lighting<br>
Controls — fold count, sway amplitude, hem glow

### Dense Veil Wall

A thick wall of bullets shimmers and shifts whenever the player fires. Holes open where shots strike it and close again once the firing stops.

*designed · screen · reactive*<br>
Suggested methods — volumes, fields, noise<br>
Controls — wall density, opacity, hole size

### Last Stand Curtain

A nearly defeated boss releases the densest curtain of the fight. Its bullets fall in a tight cluster and break apart into shards that scatter around the ship.

*designed · screen · once*<br>
Suggested methods — particles, geometry, lighting<br>
Controls — bullet count, curtain height, shard drop

### Gilded Scrim

A translucent sheet of gold-edged bullets hangs before the boss and bends the light of the playfield behind it. The shimmer makes the gaps in the sheet appear and vanish in turn.

*designed · screen · sustained*<br>
Suggested methods — lighting, refraction, texture<br>
Controls — scrim depth, shimmer rate, edge gold

### Tidal Wall of Glass

A wall of clear bullets rises and falls like a tide, bending the landscape behind it as it moves. When the wall reaches its highest point a ripple runs along its crest and sweeps the field.

*imagined · landscape · loop*<br>
Suggested methods — refraction, fluids, displacement<br>
Controls — wall height, surge period, glass clarity

### Reflector Bullet Curtain

Each bullet in the curtain is a small mirror that reflects the playfield and the player's ship. Tilting the ship sends the reflections sliding across the wall, opening a gap wherever two mirrors meet.

*imagined · scene · reactive*<br>
Suggested methods — reflection, geometry, depth<br>
Controls — mirror count, tilt angle, reflect depth

## Score Multipliers

Show combo counts, chain bonuses and multiplier meters as they climb, hold and break.

### Chain Ladder

A vertical ladder of score multipliers climbs as the player keeps a chain alive. Each rung lights up in turn, and the top rung flashes when the next step is reached.

*designed · abstract · sustained*<br>
Suggested methods — typography, motion, color<br>
Controls — rung count, climb speed, rung gap

### Combo Counter Burst

A combo counter jumps to a new total with a burst of bright numbers. The digits spread outward and fade as the counter settles into its new size.

*designed · screen · once*<br>
Suggested methods — typography, particles, lighting<br>
Controls — digit size, burst count, fade time

### Multiplier Meter Fill

A horizontal bar fills with a bright tint as the multiplier grows. When the bar reaches its end it breaks into segments that spill over the top edge.

*designed · screen · sustained*<br>
Suggested methods — color, geometry, motion<br>
Controls — meter width, fill rate, tick spacing

### Break the Chain

The chain of links shatters when the ship takes a hit. Each link splits into a bright fragment that spins away while the counter resets to one.

*designed · screen · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — link count, snap speed, shard size

### Coin Shower Bonus

A stack of gold coins showers across the field when the multiplier reaches its peak. The coins bounce off the bottom edge and roll into a neat glinting pile.

*designed · scene · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — coin count, fall speed, spread width

### Interest Gauge

A round gauge on the ship's canopy tracks the current multiplier with a needle that swings on every hit. At the top of its swing the needle clicks and a faint ring pulses outward.

*designed · body · loop*<br>
Suggested methods — geometry, color, animation<br>
Controls — needle speed, dial radius, tick count

### Compounding Spires

Score spires rise from the ground as the multiplier climbs, each one taller than the last. When the chain breaks they collapse in a fast cascade and leave a dim stump on every foundation.

*imagined · landscape · transition*<br>
Suggested methods — geometry, growth, lighting<br>
Controls — spire count, grow rate, peak height

### Counting Tide Pool

A pool of numbers rises and falls with every point scored, carrying glowing digits across its surface. A large combo pulls the whole pool up to flood the frame before it drains back down.

*imagined · abstract · reactive*<br>
Suggested methods — fluids, typography, fields<br>
Controls — pool level, tide speed, ripple count

## Imagined Pattern Types

Invent bullet and effect patterns that no classic shooter has used, each still legible enough to sketch.

### Breathing Lattice

A grid of bullets expands and contracts like slow lungs, opening gaps in its cells on every inhale. Each cell closes at the deepest point of the breath, leaving the player one moment to slip through.

*imagined · screen · loop*<br>
Suggested methods — geometry, fields, motion<br>
Controls — lattice size, breath period, cell count

### Mirror Hatch

Bullets fire from a hatch and rebound off a glowing mirror placed beside the playfield. Each reflection forms a new spiral whenever the ship moves across the hatch.

*imagined · screen · reactive*<br>
Suggested methods — reflection, geometry, masking<br>
Controls — hatch size, mirror angle, open delay

### Gravity Sigil

Bullets drift toward a glowing sigil, curve around it and fall into orbit. As each bullet settles, the sigil brightens and sends a fresh shot into the field.

*imagined · screen · sustained*<br>
Suggested methods — fields, trails, motion<br>
Controls — sigil count, pull strength, drift speed

### Rope of Light Shots

A bullet is drawn out as a long glowing rope that coils and uncoils across the screen. The rope sheds short sparks at each coil and whips back toward its source when the slack runs out.

*imagined · screen · loop*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — rope length, coil count, slack speed

### Shifting Hourglass

Bullets pour through a narrow neck from one half of the screen to the other like sand. As the top empties the flow slows, and the bottom fills into a new pattern.

*imagined · screen · transition*<br>
Suggested methods — time, particles, geometry<br>
Controls — sand count, flow rate, neck width

### Inverted Honeycomb

A honeycomb of bullets forms where the playfield used to be, each cell facing inward. As the ship moves the cells invert one by one, so safe pockets turn into walls.

*imagined · screen · sustained*<br>
Suggested methods — instancing, geometry, depth<br>
Controls — cell size, inversion depth, wall thickness

### Trembling Constellation

Bullets arranged like stars form a constellation whose lines tremble whenever the player hits one. Each tremor runs along the lines until the whole figure shivers and settles.

*imagined · cosmic · reactive*<br>
Suggested methods — particles, lighting, fields<br>
Controls — node count, tremor size, link strength

### Dreamed Corridor of Shots

A corridor of bullets stretches away into depth, and its walls lean inward as the player advances. The far exit opens the moment the walls fold flat, and the corridor dissolves behind the ship.

*imagined · abstract · transition*<br>
Suggested methods — depth, fields, masking<br>
Controls — corridor length, wall slant, exit speed
