[All domains](../README.md) · [Source data](../domains/hud.json) · [Contribution guide](../../CONTRIBUTING.md)

# HUD and Diegetic Interfaces

Readouts that live inside the game world, from gauges on armour and cockpit glass to wrist displays and panels a character can read.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Vital Readouts](#vital-readouts)
- [Strike Feedback](#strike-feedback)
- [Maps and Bearings](#maps-and-bearings)
- [Reticles and Locks](#reticles-and-locks)
- [Wrist and Projected Panels](#wrist-and-projected-panels)
- [Cockpit Glass](#cockpit-glass)
- [Inside the Machine](#inside-the-machine)
- [Impossible Readouts](#impossible-readouts)

## Vital Readouts

Show health, stamina and damage drawn as physical gauges that bend, drip and flicker with the body they measure.

### Ink Bar Drains

A gauntlet carries a glass tube of red ink along its forearm. Each blow sends a dark bead racing down the tube while the level falls and leaves a faintly glowing wet rim.

*observed · object · reactive*<br>
Suggested methods — fluids, distortion, lighting<br>
Controls — bleed rate, bar length, glow decay

### Stamina Feather Row

Stamina appears as a row of feathers along the screen edge. Each stride plucks one feather loose, and the row refills by ruffling back into place as the pace eases.

*designed · screen · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — feather count, flutter speed, fade length

### Heart Spark Chain

A chain of small lights forms the health meter. A hit snaps one link open in a bright spark, and the chain closes again with a soft pulse as the character recovers.

*designed · screen · reactive*<br>
Suggested methods — lighting, sprites, motion<br>
Controls — link count, pulse gap, spark reach

### Blood Glass Level

A vial strapped to a soldier's chest shows the remaining health. Each step makes the liquid slosh against the curved glass, bending the bright crescent on the back wall.

*observed · body · sustained*<br>
Suggested methods — refraction, fluids, lighting<br>
Controls — tint depth, slosh rate, rim width

### Armour Cracks Read

A plate of armour shows its health as a web of hairline cracks. When the plate is repaired, the cracks close from the edges inward until the metal shines clean again.

*designed · object · transition*<br>
Suggested methods — fracture, lighting, texture<br>
Controls — crack density, heal time, edge glow

### Mana Pool Ripples

A glowing pool on the floor holds the magic reserve. Each spell sends a ring outward across its surface, and the pool shrinks back toward its centre as the ripple fades.

*designed · scene · loop*<br>
Suggested methods — fluids, reflection, motion<br>
Controls — ripple spacing, drain rate, pool radius

### Dying Lantern Meter

A lantern at the character's belt shows health as a flame. Low health makes the flame shrink, flicker and retreat toward the wick while the glass darkens around the sputtering core.

*observed · object · sustained*<br>
Suggested methods — volumes, lighting, noise<br>
Controls — flame height, flicker rate, glass tint

### Starling Health Count

A flock of starlings wheels above a distant ridge to show the remaining health. Each lost bird drops out of the formation and falls behind the hills while the rest keep circling in the sky.

*imagined · landscape · loop*<br>
Suggested methods — particles, motion, depth<br>
Controls — flock size, wing rate, pull distance

## Strike Feedback

Show damage numbers, hit markers and impact text rising from the places that were struck, in forms that read at a glance.

### Numbers Off the Wound

A blow lands on a shoulder and a red number bursts from the wound. It climbs, shrinks and breaks into small droplets that drift away before the next strike rings out.

*observed · body · reactive*<br>
Suggested methods — typography, motion, particles<br>
Controls — digit size, rise height, spray count

### Hit Marker Collapse

A small white cross at the centre of the screen snaps closed on a hit. Its four arms collapse inward into a single bright tick that holds still for a moment before dimming away.

*designed · screen · once*<br>
Suggested methods — geometry, motion, animation<br>
Controls — marker size, snap time, ring count

### Crit Shatter Text

A critical hit prints its damage in gold letters. The number cracks along its strokes, each fragment flying apart with a bright glint before the whole word disappears.

*designed · screen · reactive*<br>
Suggested methods — typography, fracture, lighting<br>
Controls — letter gap, shard count, glint speed

### Armour Glance Ticks

A sword glances off a steel helm and throws three short sparks that fan away from the blow. Each spark dies at its own length, and the helm flashes once where the edge slid across.

*observed · object · once*<br>
Suggested methods — sprites, motion, depth<br>
Controls — tick count, deflect angle, spark length

### Ring of Chip Damage

A shield collects damage from repeated strikes as a spreading ring of chipped paint. Each new hit adds a grey notch at the rim, and the old notches sink into the wood beneath the paint.

*observed · object · sustained*<br>
Suggested methods — decals, fracture, texture<br>
Controls — chip radius, crack speed, edge depth

### Heal Numbers Climb Back

A green figure rises above a wounded knight as the healing spell lands. Each number floats upward and softens, and the scattered figures gather into one warm number above the head.

*designed · body · transition*<br>
Suggested methods — typography, motion, fields<br>
Controls — digit count, climb speed, glow tint

### Blocked Hit Ripple

A blow strikes a raised shield and a pale ring pushes out across its face. The ring bounces off the rim and folds back into the centre, where a single bright tick holds before fading.

*observed · object · once*<br>
Suggested methods — displacement, sprites, lighting<br>
Controls — ripple width, wave count, block glow

### Light Lag Numbers

A damage number is written on a distant star, and its light reaches the viewer only after the blow lands. The digits arrive one by one across the dark sky, each slightly older than the last.

*imagined · cosmic · once*<br>
Suggested methods — lighting, time, typography<br>
Controls — lag distance, digit spacing, dim time

## Maps and Bearings

Put terrain, routes and compass marks inside the world where a traveller or a machine can read them.

### Minimap Sewn on Sleeve

A map is stitched across a traveller's sleeve in faint blue thread. As the wearer turns, the embroidered streets rotate beneath the cuff while a single red stitch marks the current position.

*designed · body · sustained*<br>
Suggested methods — texture, geometry, lighting<br>
Controls — thread density, map radius, marker glow

### Compass Needle Scratched

A compass needle is scratched into the brass rim of a pocket watch. Each slow swing of the watch drags the needle across the dial, and it settles pointing north once the scratches catch the light.

*observed · object · loop*<br>
Suggested methods — decals, motion, lighting<br>
Controls — needle length, swing arc, scratch depth

### Route Chalk on Walls

An alley wall fills with arrows that a runner chalks one after another. Each new mark appears where the runner passes, and the earlier arrows wash away in the rain as the runner reaches the corner.

*observed · scene · once*<br>
Suggested methods — decals, masking, texture<br>
Controls — chalk width, arrow spacing, wash rate

### Ground Ribbon Trail

A glowing ribbon rises from the ground to mark the route ahead of a hiker. At every fork it splits into two thinner ribbons, and the chosen path brightens as the hiker walks it.

*designed · landscape · loop*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — ribbon width, pulse speed, fork count

### Star Chart Overlay

A dark star chart covers the screen and draws constellations as thin lines between points. As the player turns the view, the chart slides into the real sky and its lines align with the stars.

*designed · screen · transition*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — grid spacing, fade time, star count

### Drowned Survey Stakes

Survey stakes stand in a flooded field, each carrying a painted measure above the surface. Bent by the water's refraction, their numbers shift and rise as the tide creeps up the tall stakes.

*observed · landscape · sustained*<br>
Suggested methods — refraction, meshes, fluids<br>
Controls — stake height, waterline depth, tilt angle

### Map Folding Itself

A paper map folds itself into a small square on a table. When it closes, the square reopens as a larger map showing the room the folder stands in, and then the cycle begins again.

*imagined · object · loop*<br>
Suggested methods — geometry, time, animation<br>
Controls — fold count, unfold speed, paper scale

### Map Scale of Old Sea

A coastline inked across a whole planet dries and cracks as its oceans drain. Its outline slowly lifts into the shape of a continent that no map has yet recorded.

*imagined · planetary · transition*<br>
Suggested methods — fluids, texture, depth<br>
Controls — coast width, drift speed, ink fade

## Reticles and Locks

Show how a targeting mark tightens, slides and locks onto something in the world.

### Reticle Breathing Ring

A thin ring surrounds the crosshair and expands with each breath of the sniper. As the breath pauses, the ring shrinks inward in four small steps until it touches the crosshair.

*designed · screen · loop*<br>
Suggested methods — geometry, motion, animation<br>
Controls — ring radius, breath period, tick count

### Lock Sweep on a Drone

A drone crosses a grey sky while a box of corner brackets chases its outline. When the brackets close, the box turns red, hugs the drone's shape and flashes once before going still.

*designed · object · once*<br>
Suggested methods — sprites, motion, lighting<br>
Controls — sweep speed, box size, lock flash

### Eye Tracker Lattice

A pale grid appears over a passing face in the first-person view. Where the gaze settles, the grid tightens around the eyes, and cells at the edge dim as the glance moves away.

*designed · body · reactive*<br>
Suggested methods — geometry, lighting, fields<br>
Controls — lattice cell, gaze width, dim time

### Hunter Mark Rising

A hunter's glowing mark floats above a deer's head and then sinks onto its body. As the arrow leaves the bow the mark flattens into a ring on the hide and drops away when the shot lands.

*observed · body · reactive*<br>
Suggested methods — lighting, distortion, motion<br>
Controls — mark height, pulse speed, ring tilt

### Target Ring Through Glass

A targeting ring rests on a window pane, offset from the thing behind it. As the viewer leans closer, the ring slides through the glass and comes to rest over the target inside.

*designed · object · transition*<br>
Suggested methods — refraction, geometry, depth<br>
Controls — glass thickness, ring offset, shift speed

### Fog Lock Unrolled

A fog bank over a valley hides a distant tower until a lock is placed. The mist clears in a ring around the tower, and the cleared ring grows outward to swallow the surrounding fog.

*observed · landscape · sustained*<br>
Suggested methods — volumes, fields, masking<br>
Controls — fog depth, lock radius, bloom speed

### Mark Seen Through Time

A reticle placed on a moving car leaves echoes at its earlier positions. Each echo replays the car's path a little slower, so the viewer watches the mark catch up with its own history.

*imagined · scene · loop*<br>
Suggested methods — time, geometry, depth<br>
Controls — past offset, echo count, loop length

### Locked on the Other Side

A targeting bracket in a mirror world snaps around an object that stands behind the viewer. The bracket bends through a corridor of light until it lands on the object's back, and the object turns to face it.

*imagined · abstract · once*<br>
Suggested methods — shadows, refraction, fields<br>
Controls — corridor length, warp depth, snap speed

## Wrist and Projected Panels

Show small holographic displays that float from a wearer's hand, forearm or wrist and respond to touch.

### Wrist Map Unfold

A wrist display unfolds from a thin band into a wide holographic map. Its panels swing outward like paper leaves until the wearer's hand rests flat on the projected surface.

*designed · body · transition*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — panel scale, unfold speed, edge glow

### Fingertip Dial

A holographic dial floats above a wrist display. Each fingertip drag turns the dial, and the ticks beneath the finger brighten one by one as they pass the light.

*designed · body · reactive*<br>
Suggested methods — geometry, motion, fields<br>
Controls — dial radius, turn speed, tick count

### Palm Bolts of Light

Thin light bolts run from the palm to the wrist and back. A slow pulse travels along each bolt, and when it reaches a fingertip a small glyph forms there and then vanishes.

*designed · body · loop*<br>
Suggested methods — particles, lighting, trails<br>
Controls — bolt count, pulse period, arc width

### Projection on Sleeve Fabric

A display projects a small clock onto a jacket sleeve. Each fold of the fabric bends the projected numerals, and the digits settle flat again when the arm straightens.

*observed · body · sustained*<br>
Suggested methods — texture, lighting, displacement<br>
Controls — weave scale, glow depth, wrinkle width

### Crossed Panel Haze

Two holographic panels overlap in the haze above a worn watch. Where they cross the light doubles, and the shared region dims whenever one panel is dragged past the other.

*inferred · body · reactive*<br>
Suggested methods — volumes, refraction, compositing<br>
Controls — haze width, panel offset, dim rate

### Pale Notes from Breath

Each breath pushes faint text out of a wrist display into the air. The words drift in the cold and fade one by one, each leaving a trail that the next breath carries away.

*designed · body · reactive*<br>
Suggested methods — particles, fields, motion<br>
Controls — dust count, breath radius, drift speed

### Glove Screen Reflection

A glove shows a faint display in a reflective band across its curved back. As the hand flexes, the band slides across the knuckles and its ghost image lags behind the real one.

*inferred · body · loop*<br>
Suggested methods — reflection, depth, lighting<br>
Controls — glove curve, pulse speed, ghost offset

### Palm That Writes Weather

A palm holds a small panel that writes the weather above its skin in slow frost. The frost forms clouds that thicken toward the wrist, then melt back into the palm as the hand closes.

*imagined · body · sustained*<br>
Suggested methods — growth, particles, sprites<br>
Controls — cloud size, frost spread, ink depth

## Cockpit Glass

Show how instruments, warnings and horizons appear on vehicle glass without blocking the view ahead.

### Horizon Sliding Under Glass

A thin horizon line hangs across a cockpit windscreen. When the nose dips, the line slides up the glass and settles to match the real horizon seen through the cloud.

*designed · screen · sustained*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — horizon tilt, band width, glass height

### Warning Lamp Pulse

A grid of warning lamps stays dark through a quiet climb. A sudden fault lights one lamp in amber, its label fading in and then pulsing once before the pilot silences it.

*designed · screen · once*<br>
Suggested methods — lighting, motion, typography<br>
Controls — lamp count, flash time, label size

### Radar Blip Ring

A radar sweep crosses a dark display and leaves each contact glowing briefly. Each contact fades as the sweep passes it, and a new contact appears in its place when the sweep returns.

*designed · screen · loop*<br>
Suggested methods — sprites, geometry, lighting<br>
Controls — sweep speed, blip size, ring gap

### Throttle Fuel Gauge Drain

A fuel gauge fills with light along a curved tube. Pushing the throttle forward makes the glow drain faster, and the lit band shrinks toward the needle as it swings.

*designed · object · reactive*<br>
Suggested methods — fluids, lighting, motion<br>
Controls — needle swing, drain rate, glow band

### Canopy Frost Reticle

Frost grows across a cockpit canopy and blocks the view. A glowing reticle melts a clear circle wherever the pilot breathes or touches the glass, and the cleared ring slowly refreezes.

*observed · screen · sustained*<br>
Suggested methods — texture, lighting, fields<br>
Controls — frost width, clear radius, melt rate

### Engine Heat Shimmer

Heat rising from a jet exhaust bends the dials on the panel behind it. The gauges waver in a slow loop, and the needles stay steady wherever the shimmer thins.

*observed · object · loop*<br>
Suggested methods — refraction, distortion, lighting<br>
Controls — shimmer height, pulse rate, gauge tilt

### Night Vision Wash

The cockpit display switches from daylight to a green night tint. A grainy wash spreads from the glare shield across the panel, and bright displays dim until they match the dark cabin.

*designed · screen · transition*<br>
Suggested methods — color, noise, lighting<br>
Controls — tint depth, grain size, switch time

### Dashboard Under Storm

Rain on the windscreen spells out the instrument values a moment before the gauges move. Each gust pulls the falling drops into lines that trace the needles' next positions across the glass.

*imagined · object · reactive*<br>
Suggested methods — particles, fields, time<br>
Controls — rain density, gust speed, glow delay

## Inside the Machine

Draw interfaces that sit in the world as parts of walls, consoles and tools that characters use every day.

### Terminal Wall Panel

A wall terminal scrolls green text while a technician works. The lines drift past in a steady loop, and when the technician presses a key the nearest line flashes and steadies.

*designed · scene · loop*<br>
Suggested methods — typography, lighting, motion<br>
Controls — glyph size, scroll rate, screen width

### Flip Clock on Gate

A departures board clicks one flap at a time as a train is announced. The changing letters ripple across the board in turn until the last flap lands on the new destination.

*observed · object · once*<br>
Suggested methods — meshes, animation, lighting<br>
Controls — flap count, flip delay, panel width

### Read Through the Glass Case

A museum case holds a curved readout that is visible only from one angle. The glare of the glass hides the text when the viewer moves, and the words sharpen again once the angle lines up.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — case thickness, glare width, label scale

### Dial on a Wrench

A torque wrench carries a small dial that lights as the handle turns. Each tug swings the needle past a glowing band, and the needle lags behind the wrench before settling at the final mark.

*observed · object · reactive*<br>
Suggested methods — meshes, motion, lighting<br>
Controls — dial size, turn angle, needle lag

### Hologram Shelf Index

A library shelf projects floating tabs above each book spine. A tab rises when a hand passes near, its light cycling slowly while the others stay pinned low against the wood.

*designed · scene · loop*<br>
Suggested methods — sprites, depth, lighting<br>
Controls — tab count, hover lift, glow cycle

### Pipe Gauge Fill

A gauge built into a steel pipe shows a fill line in clear liquid. Each surge makes the liquid run up the glass and fall back, leaving a bright line of foam along the rim.

*observed · object · sustained*<br>
Suggested methods — fluids, lighting, volumes<br>
Controls — fill level, glass width, surge speed

### Signal Printed on Skin

A nurse's glove shows a line of data as a fine light on the back of a patient's hand. Each heartbeat thickens the line, and the figures fade once the sensor pad is pulled away.

*observed · body · reactive*<br>
Suggested methods — decals, fields, lighting<br>
Controls — ink density, pulse width, fade delay

### Rooms That Report Themselves

A hallway wall reads out the names of the rooms beyond it before the doors open. Each name lingers a little longer than the door that follows, until the wall repeats the whole sequence in reverse.

*imagined · scene · transition*<br>
Suggested methods — typography, geometry, time<br>
Controls — room count, hall width, echo delay

## Impossible Readouts

Imagine displays that answer to senses, clocks and scales that no human interface could reach.

### Interface Under the Eyelid

A closed eyelid holds a faint display that shows how deep the sleeper is. The numbers glow brighter as breath slows, and they blur whenever a dream pulls the eyes quickly to one side.

*imagined · body · sustained*<br>
Suggested methods — lighting, time, noise<br>
Controls — dream depth, glow speed, blink delay

### Tide Clock on the Cliff

A cliff face carries a clock whose hand is the tide itself. Each rising wave moves the hand one notch along the stone, and the marks sink back under the water as the sea draws away.

*imagined · landscape · loop*<br>
Suggested methods — fluids, time, geometry<br>
Controls — tide height, cycle length, hand width

### Heartbeat Ring Around a Star

A distant star shows a ring of light that pulses with its heartbeat. Each beat sends a thin halo outward through the dark, and the halos bunch together at the edges of the frame.

*imagined · cosmic · loop*<br>
Suggested methods — sprites, time, depth<br>
Controls — pulse period, ring count, star brightness

### Health Scored in Stone

A planet's surface records its wounds as cracks that become lines of rock layers. Each impact grows a new seam across the crust, and the seam hardens into a stripe of pale stone over the ages.

*imagined · planetary · transition*<br>
Suggested methods — fracture, time, texture<br>
Controls — crack length, age rate, grain depth

### Mood Gauge Over Water

A lake displays a mood reading as the hue of its surface. A breeze turns the colour cooler and darker across the reflection, and the water settles into one clear hue when the wind drops.

*imagined · landscape · reactive*<br>
Suggested methods — fluids, reflection, color<br>
Controls — surface width, ripple speed, hue shift

### Blink-Rate Clock

A cloud of dust motes around an eye counts its blinks by settling into a ring. Each blink adds one bright mote to the circle, and the ring shakes apart when the lid stays open too long.

*imagined · micro · reactive*<br>
Suggested methods — particles, time, motion<br>
Controls — blink count, dust size, sweep speed

### Sound Read as Stone Ring

A spoken word makes a stone circle grow rings of light at its own pitch. Each syllable adds a ring, and the rings stack into a fixed pattern that holds for a moment after the voice ends.

*imagined · abstract · once*<br>
Suggested methods — ribbons, audio, geometry<br>
Controls — ring count, pitch spacing, ripple decay

### Gravity Gauge Balances

A beam balance sits in a room that is slowly tilting toward one wall. Each weight on the pan slides into place as the floor leans, and the scale settles level once the room stops moving.

*imagined · scene · transition*<br>
Suggested methods — motion, shadows, geometry<br>
Controls — weight width, tilt angle, lean speed
