[All domains](../README.md) · [Source data](../domains/soulslike.json) · [Contribution guide](../../CONTRIBUTING.md)

# Soulslike and Metroidvania

Visual rules for rest points and fog thresholds and lost currency and timed parries and healing sips and map reveals and passages that open as a player grows stronger.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Checkpoint Rest](#checkpoint-rest)
- [Spilled Currency](#spilled-currency)
- [Fog Gates](#fog-gates)
- [Parry and Stagger](#parry-and-stagger)
- [Healing Flask](#healing-flask)
- [Map Reveal](#map-reveal)
- [Ability Gated Doors](#ability-gated-doors)
- [Shortcut Unlocks](#shortcut-unlocks)

## Checkpoint Rest

Show a quiet resting point waking and restoring the player while the world around it resets in a readable order.

### Kindled Brazier

Touching a stone brazier draws a thin thread of light up from its base. The flame catches, swells into a warm dome and settles into a slow, steady pulse.

*designed · object · sustained*<br>
Suggested methods — particles, lighting, noise<br>
Controls — glow radius, flicker rate, ember count

### Rest Dome Breath

Around the lit brazier a translucent dome breathes in and out at a resting pace. Its edge brightens each time a wave of warm color crosses the paving stones and fades back into the dark.

*designed · scene · loop*<br>
Suggested methods — volumes, lighting, fields<br>
Controls — dome height, pulse period, warmth tint

### Restoring Rings

Three thin gold rings spiral outward from the kindled flame and fold inward until they touch the ground. Each one leaves a faint trail that dissolves as the rings lock flat.

*designed · object · once*<br>
Suggested methods — sprites, lighting, trails<br>
Controls — ring count, spin speed, settle time

### Embers Return to the Hand

Lost sparks drift away from the player and slip back in curving streaks. The figure gathers a glow along its outline and stands fully lit when the last ember sinks in.

*designed · body · transition*<br>
Suggested methods — particles, trails, lighting<br>
Controls — ember count, return speed, arc height

### Motes Reform the Hollows

When the player rests, scattered motes drift back toward distant hollows and knit into silhouettes. Each silhouette hardens from a faint outline into a full figure within a few seconds.

*designed · scene · reactive*<br>
Suggested methods — particles, growth, masking<br>
Controls — mote count, reform speed, spawn radius

### Lamp That Remembers Visitors

A rest lamp keeps a faint afterimage of every traveler who has sat beside it. Each cycle the old silhouettes drift across its glow, then fade as newer visitors take their place.

*imagined · object · loop*<br>
Suggested methods — feedback, lighting, trails<br>
Controls — memory length, visitor count, afterimage fade

### Warmth Poured Into Silk

Warm light pours from the rest point into long silk ribbons draped over the body. Each ribbon hangs taut, then sways loose as the warmth spreads through the fabric and cools to gold.

*imagined · body · sustained*<br>
Suggested methods — ribbons, fluids, lighting<br>
Controls — ribbon count, pour rate, silk tension

### Lantern Over a Cold Valley

Across a cold valley a single lantern washes the ridge in amber and stretches long shadows of rocks down the slope. The far hills sink slowly into blue night while the rest point holds steady.

*designed · landscape · sustained*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — lantern reach, shadow length, horizon dim

## Spilled Currency

Show the currency a fallen player leaves behind as it spills and glows until it is reclaimed or lost.

### Coins Scatter on Stone

When a fallen player's coins hit the floor they bounce, scatter and skid across the stone. They slide together into a low heap that catches the light.

*observed · object · once*<br>
Suggested methods — particles, decals, fluids<br>
Controls — coin count, spill spread, slide speed

### Pool Pulse Beacon

The dropped pool sends a slow vertical shaft of pale light into the air. Every few seconds the shaft brightens and draws a thin line of motes back toward its center.

*designed · object · loop*<br>
Suggested methods — lighting, sprites, depth<br>
Controls — beacon height, pulse period, glow radius

### Reclaim Stream

As the player walks back to the pool, a stream of coins lifts from the floor and funnels into the body. The stream narrows as it nears the chest and vanishes there.

*designed · body · transition*<br>
Suggested methods — particles, trails, motion<br>
Controls — stream speed, curve tightness, absorb time

### Pool Dissolving Into Dust

When the pool is lost to a second death, its glow dims and the surface breaks into drifting dust. Grains lift one by one from the edge inward until only a dull stain remains on the floor.

*designed · object · transition*<br>
Suggested methods — particles, masking, noise<br>
Controls — fade time, dust speed, grain size

### Coin Mote at the Heel

A dropped coin follows the player as a small glowing mote that drifts one step behind. When the player takes damage, the mote loses its shape and hangs in midair until it is caught.

*imagined · body · reactive*<br>
Suggested methods — particles, fields, feedback<br>
Controls — mote speed, lure radius, debt glow

### Pool That Mirrors the Shop

A dropped pool shows a faint reflection of a distant shop counter in its still surface. Each time the balance grows, its ripples turn gold and the reflected counter brightens in turn.

*imagined · scene · sustained*<br>
Suggested methods — reflection, distortion, color<br>
Controls — reflection depth, ripple rate, gold tint

### Coins Sink Through Paving

When the pool is lost, its coins sink through the paving in slow spiraling motes. Hairline cracks shine for a moment where they vanished and then go dark along the seams.

*designed · scene · once*<br>
Suggested methods — particles, decals, depth<br>
Controls — sink speed, crack glow, coin count

### Coin Tide Along Cracks

A coin pool seeps across cracked stone and creeps along the seams like a slow tide. Each surge leaves a glittering edge that retreats and returns on a steady beat, as if breathing.

*imagined · landscape · loop*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — tide height, surge period, seep glow

## Fog Gates

Show a thick mist marking a threshold that parts to admit the player and closes behind them.

### Mist Wall Drawn Back

A dense white wall of fog stands across a stone archway. As the player approaches, it draws back in ribbons and leaves a clear doorway with the mist pressed to either side.

*designed · scene · transition*<br>
Suggested methods — volumes, masking, fields<br>
Controls — gate width, parting speed, mist density

### Fog Sealing Behind

Once the player steps through, mist slides in from both pillars and seals the gap. Its leading edge rolls over itself as it fills the arch from the floor upward.

*designed · scene · transition*<br>
Suggested methods — volumes, fields, motion<br>
Controls — close delay, fill speed, wall curl

### Rolling Boundary Mist

A low bank of fog hugs the ground beside a path and rolls forward in slow billows. Its edge stays crisp where lantern light touches it and turns soft where the shadows fall.

*observed · landscape · sustained*<br>
Suggested methods — volumes, scattering, noise<br>
Controls — roll height, drift speed, edge softness

### Frost Tracery on Iron

Frost creeps across an iron gate in branching lines as the fog thickens behind the player. Each line catches a pale glint before it settles into a lattice across the bars.

*designed · object · once*<br>
Suggested methods — growth, decals, lighting<br>
Controls — tracery spread, frost depth, flash time

### Fog That Hears Footsteps

Mist stirs in rings that expand with each footstep near it. The rings collide and gather into a thin gate that opens only when the rhythm of the steps matches its pattern.

*imagined · scene · reactive*<br>
Suggested methods — fields, distortion, audio<br>
Controls — ring spacing, ring speed, lock pattern

### Veil Between Two Rooms

Two rooms share one curtain of mist, and passing through the veil slides the whole view sideways. The far room appears in front of the player and slides back into place once the veil closes.

*imagined · scene · transition*<br>
Suggested methods — refraction, displacement, depth<br>
Controls — veil thickness, shift depth, room offset

### Threshold Screen Wash

Crossing a fog gate drains the screen toward silver, and a thin ring of light marks the threshold. The color returns from the edges inward as the ring fades out over the next second.

*designed · screen · transition*<br>
Suggested methods — color, compositing, post<br>
Controls — wash strength, desaturation, ring width

### Lock of Turning Mist

A ring of mist turns around a lock-shaped gate, its arms meshing like gears. Each turn drops one arm into a notch, and the gate holds until every arm has clicked into place.

*imagined · object · loop*<br>
Suggested methods — fluids, geometry, trails<br>
Controls — lock teeth, spin rate, mist thickness

## Parry and Stagger

Show a timed defensive flash, the stagger it causes and the brief opening that follows a clean parry.

### Parry Spark Flash

Two blades meet at the instant of a perfect parry and throw out a short white star of sparks. The flash burns at full brightness for a single frame before fading along the sharp edges of the weapons.

*designed · object · once*<br>
Suggested methods — sprites, lighting, motion<br>
Controls — flash size, flash duration, spark count

### Guard Ring Sweep

A thin ring of light sweeps outward from the shield to mark a successful block. It expands past the figure's outline and fades before it reaches the ground.

*designed · body · once*<br>
Suggested methods — geometry, lighting, animation<br>
Controls — ring radius, ring thickness, ring speed

### Stagger Shiver

A staggered figure shudders in a tight shake that spreads from the chest outward. The rhythm slows over about a second as the body steadies and returns to its stance.

*designed · body · reactive*<br>
Suggested methods — displacement, distortion, motion<br>
Controls — shiver amp, shiver period, recover time

### Plate Cracks on Impact

A plate of armor cracks along a short line when the stagger lands. Thin fissures fan out and a few chips jump free before the plate hangs crooked on its strap.

*observed · object · once*<br>
Suggested methods — fracture, decals, particles<br>
Controls — crack count, chip size, spread angle

### Held Impact Frame

On a perfect parry the whole screen freezes for an instant and a pale edge wraps inward. The image returns with a brief brightening as the vignette fades back to normal.

*designed · screen · once*<br>
Suggested methods — time, post, lighting<br>
Controls — freeze length, vignette strength, blur amount

### Ripple of Turned Energy

A parried strike throws its energy back as a wide ripple through the air. The ripple bends through nearby grass and returns as a smaller second wave that bounces off the attacker's shadow.

*imagined · scene · once*<br>
Suggested methods — ribbons, displacement, fields<br>
Controls — ripple count, wave speed, return delay

### Bell Note Parry

A parry rings like a struck bell, and the screen's colors shift outward in a ring of tinted bands. Each band brightens for a moment and then dims in the order the ring's sound would fade.

*imagined · screen · once*<br>
Suggested methods — audio, color, post<br>
Controls — note pitch, tint width, glow decay

### Opening After the Clash

After a parry the defender's arm lifts into a wide glowing arc that holds the moment open. A faint trail traces the arc, and a bright seam shows along the shoulder line before it closes.

*designed · body · transition*<br>
Suggested methods — motion, lighting, trails<br>
Controls — opening width, fade speed, trail length

## Healing Flask

Show a restorative drink being sipped and drawing color back into the body while the flask grows lighter.

### Flask Cap Turn

A small flask cap twists free and pops a little way up with a soft glint. A pale cloud of light rises from the open neck and hangs briefly in the air.

*designed · object · once*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — cap turn speed, pop height, seal tilt

### Sip Ribbon of Light

A thin bright ribbon of liquid rises from the flask to the figure's lips and sinks into the body. The ribbon thins and dissolves as the shoulder begins to glow.

*designed · body · once*<br>
Suggested methods — ribbons, lighting, fluids<br>
Controls — ribbon width, sip speed, glow tint

### Color Returning to the Body

The grey silhouette gives way to color in a wave that runs from chest to fingertips. Each band lands and holds for a moment before the next one passes.

*designed · body · transition*<br>
Suggested methods — color, lighting, masking<br>
Controls — recolor speed, fade edge, warmth level

### Flask Level Drop

The liquid inside the flask drops one notch, and a small meniscus wobbles against the glass. The surface settles into a flat line that now sits visibly lower than before.

*observed · object · transition*<br>
Suggested methods — fluids, depth, animation<br>
Controls — level drop, meniscus wave, glass radius

### Charge Pips Dimming

A row of small pips on the screen dims one at a time as each sip is taken. The last lit pip pulses slowly until the flask is refilled at a rest point.

*designed · screen · sustained*<br>
Suggested methods — sprites, color, animation<br>
Controls — pip count, dim speed, pulse rate

### Flask Refill From Pollen

A cloud of golden pollen drifts into an open flask and slowly condenses into liquid. The liquid rises to the rim while the stray grains sink to the bottom and dissolve.

*imagined · object · transition*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — refill speed, grain size, rise height

### Heartbeat Rings in the Drink

The liquid in the flask trembles in rings timed to a slow pulse. Each ring reaches the glass and rebounds inward, meeting the next ring to form a bright spot that rests at the center.

*imagined · object · loop*<br>
Suggested methods — fluids, feedback, lighting<br>
Controls — beat rate, ripple spacing, glow decay

### Sip Warmth Carried by Wind

After a sip, a faint warm mist leaves the player and drifts across a cold field. It bends the grass as it passes and glows softly where the light of the sky falls on it.

*designed · landscape · sustained*<br>
Suggested methods — particles, fields, scattering<br>
Controls — warmth spread, drift speed, grass bend

## Map Reveal

Show rooms and corridors appearing on the map as the player explores and marking where the known world ends.

### Room Outline Draw In

A newly found room appears on the map as a thin outline that draws in from its doorway. The corners brighten in order, and the outline locks into a solid border with a brief shimmer.

*designed · screen · once*<br>
Suggested methods — geometry, trails, lighting<br>
Controls — outline speed, corner glint, lock time

### Unseen Rooms in Shade

Unexplored rooms stay dark on the map while nearby known rooms glow faintly. When the player passes a doorway, the dark tile lifts into pale light that spreads outward from the entrance.

*designed · screen · reactive*<br>
Suggested methods — masking, color, compositing<br>
Controls — shade depth, light spread, edge glow

### Fog Burning Off the Map

Gray fog covering the map burns away in a soft circle around the player's marker. The edge of the circle crackles with fine grains as it sweeps outward and stops at the walls of the known area.

*designed · screen · transition*<br>
Suggested methods — masking, noise, particles<br>
Controls — burn radius, edge grain, sweep speed

### Route Line Pulse

A thin route line runs from the player's marker to a chosen goal and pulses along its length. Each pulse travels to the goal and starts again from the marker at a steady interval.

*designed · screen · loop*<br>
Suggested methods — trails, lighting, motion<br>
Controls — pulse speed, route width, pulse interval

### Map Paper Unrolling

A parchment map unrolls from the top of the screen with soft curled edges. Its folded creases flatten one by one before the grid settles into view.

*observed · screen · once*<br>
Suggested methods — animation, depth, texture<br>
Controls — unroll speed, curl radius, crease flatten

### Hidden Wall Ink

When the player finds a secret wall, faint ink lines appear along the seam and spread into a complete room. The lines stop at the doorway and take on the same color as the known map.

*designed · screen · reactive*<br>
Suggested methods — masking, decals, color<br>
Controls — ink spread, seam glow, reveal time

### Ghost Trails of Past Routes

Each past route of the player leaves a faint dotted ghost on the map. Old ghosts fade over time while the newest route glows brightest, and entering an area refreshes its trails.

*imagined · screen · sustained*<br>
Suggested methods — trails, feedback, color<br>
Controls — ghost count, fade time, newest glow

### Map Redrawn by Footsteps

Walking a corridor draws its walls onto a floating ink sheet in front of the viewer. The lines thicken where footsteps have worn the path, and a fine light follows the explorer along the drawn route.

*imagined · scene · sustained*<br>
Suggested methods — feedback, fields, lighting<br>
Controls — wall thickness, wear depth, trace glow

## Ability Gated Doors

Show locked passages that respond to a newly gained power by lifting, dissolving or unfolding.

### Dash Seal Shatter

A door sealed with a glowing lattice cracks when a dash passes through it. The lattice splinters into shards that drift away and leave an open frame glowing bright along its edges.

*designed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — seal cracks, shard count, shatter delay

### Double Jump Latch

A heavy latch on the door rotates open with a click when the double jump lands on its pad. Each bolt slides back in sequence until the door swings inward on its hinge.

*designed · object · once*<br>
Suggested methods — geometry, animation, motion<br>
Controls — latch count, bolt travel, swing speed

### Frozen Door Thaws

A thick sheet of ice across a doorway thaws under a fire ability. Meltwater runs down the frame and cracks open into a wider gap that catches the warm light.

*designed · object · transition*<br>
Suggested methods — growth, fluids, lighting<br>
Controls — thaw rate, melt runoff, crack width

### Wall Tone Dissolve

A sealed wall answers a particular ability's echo with a deep tone that makes the stone shiver. The wall dissolves from its center outward into fine grit and falls away in one long shudder.

*imagined · object · once*<br>
Suggested methods — audio, displacement, fracture<br>
Controls — tone pitch, grit spread, fall length

### Gate Lock Reads Power

The door's glyphs cycle through colors whenever the player holds an ability near the lock. When a glyph matches the power in hand, the lock lights and the whole gate begins to open.

*imagined · object · reactive*<br>
Suggested methods — color, lighting, fields<br>
Controls — glyph count, scan speed, match glow

### Magnetic Pull Gate

A barred gate with a metal core leans toward the magnet ability and climbs its track in creeping steps. Grinding teeth on the track glint as the gate rises a little at each pull.

*designed · object · sustained*<br>
Suggested methods — fields, geometry, motion<br>
Controls — pull strength, climb step, track glint

### Portcullis Unfolds Upward

A portcullis lifts from its track as a ladder of bars that fold one by one into the ceiling. Each bar rotates out of the way, and a cool light spills through the widening gap.

*observed · scene · transition*<br>
Suggested methods — animation, geometry, depth<br>
Controls — bar count, fold speed, cool light glow

### Wrong Wall Stretches Open

A wall whose color seems wrong reveals a passage when the right power dissolves its illusion. The wall stretches like thin glass and swings open onto a second hall folded inside the first.

*imagined · scene · transition*<br>
Suggested methods — depth, refraction, fields<br>
Controls — stretch amount, pane thickness, second hall depth

## Shortcut Unlocks

Show an old route opening through familiar ground when the player returns with new power and links distant rooms.

### Ladder Folds Down

A rusted ladder folds down from a high ledge when the player returns with the new power. Each rung locks into place and casts bars of shadow down the old shaft.

*designed · scene · transition*<br>
Suggested methods — animation, shadows, geometry<br>
Controls — rung count, fold speed, shade spacing

### Roots Bridge a Hollow

Roots thicken and bend across a hollow to form a bridge when the player comes back from below. They wrap tight around the stone pillars and glow faintly where the path meets the ground.

*designed · landscape · transition*<br>
Suggested methods — growth, ribbons, lighting<br>
Controls — root thickness, bridge speed, joint glow

### Old Wall Cracks Open

A wall that once stood solid splits along a faint line the player noticed earlier. Dust falls in a slow curtain and a sunlit corridor shows through the widening gap.

*designed · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — crack line, dust fall, gap width

### Shortcut Lamp Chain

Lamps along a new shortcut light in sequence from the far end toward the player's door. The chain repeats each cycle until the route is clear, then the lamps settle into a steady glow.

*designed · scene · loop*<br>
Suggested methods — lighting, trails, motion<br>
Controls — lamp spacing, chase speed, lamp glow

### Reverse Time Footprints

The player's old footprints rise from the floor and rewrite themselves as a path ahead. Each print glows and carries a faint echo of the earlier walk, reconnecting two rooms the player has already crossed.

*imagined · body · transition*<br>
Suggested methods — time, trails, feedback<br>
Controls — print count, rewind speed, echo length

### Wind Tunnel Carved by Return

A gust of returning wind carves a curved tunnel through sand toward a sealed room. Grains swirl along the carved walls and settle into smooth ridges that mark the way behind the wind.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, particles, fields<br>
Controls — tunnel radius, grain flow, ridge smoothing

### Overlay of Two Halls

The old room's layout fades over the new one, and the lines slide into alignment beneath the player. The walls shimmer for a second before turning solid and locking the shortcut in place.

*imagined · screen · transition*<br>
Suggested methods — compositing, distortion, geometry<br>
Controls — overlay opacity, line shimmer, align time

### Stone Bridge From Light

A thin line of light crosses a chasm from one ledge to the other. It thickens into a stone span whose edges settle into solid masonry as the line fades out.

*designed · landscape · once*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — line width, span time, mortar glow
