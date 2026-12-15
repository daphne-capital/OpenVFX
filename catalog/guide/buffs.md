[All domains](../README.md) · [Source data](../domains/buffs.json) · [Contribution guide](../../CONTRIBUTING.md)

# Buffs, Auras and Status Boosts

Show temporary gains in speed, strength and endurance as trails, glows, pulses and timers that fade when the boost ends.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Haste Trails](#haste-trails)
- [Strength Glows](#strength-glows)
- [Regen Auras](#regen-auras)
- [Level-Up Bursts](#level-up-bursts)
- [Rage Modes](#rage-modes)
- [Invulnerability Shimmer](#invulnerability-shimmer)
- [Buff Timers](#buff-timers)
- [Imagined Empowerments](#imagined-empowerments)

## Haste Trails

Speed leaves a visible record behind a fast mover, fading in steps as the boost wears off.

### Afterimage Sprint

A sprinter's body splits into fading copies that trail each stride. Every copy holds its pose for a heartbeat before dissolving into the track.

*observed · body · loop*<br>
Suggested methods — trails, motion, fields<br>
Controls — trail spacing, fade steps, stretch amount

### Wind-Cut Ribbon

A slim ribbon of light is pulled behind a fast sword tip. It cools from white to blue along its length and frays into thin threads at the end.

*designed · object · sustained*<br>
Suggested methods — ribbons, motion, color<br>
Controls — ribbon width, tail length, hue shift

### Footprint Lamps

Each footfall of a hasted runner leaves a glowing print on the path. The prints dim in the order they were left, and each new step brightens the last one.

*designed · scene · reactive*<br>
Suggested methods — decals, trails, time<br>
Controls — echo spacing, echo life, ground tint

### Speed Line Burst

Radial streaks rush inward from the screen edge as a speed surge begins. The streaks gather around a sharp center, then vanish as the frame settles back.

*designed · screen · once*<br>
Suggested methods — motion, distortion, masking<br>
Controls — line count, focus radius, burst speed

### Clockwork Gait Trail

Light ribbons unspool from each ankle in turning rings like geared wheels. The rings pick up speed with every stride and snap into a clean wake behind the runner.

*imagined · body · loop*<br>
Suggested methods — ribbons, geometry, color<br>
Controls — gear count, trail tempo, spoke spacing

### Dash That Folds Space

A running figure leaves a crease in the horizon, and the landscape folds like paper behind it. The creases flatten out one by one until the plain returns to its normal length.

*imagined · landscape · transition*<br>
Suggested methods — depth, distortion, motion<br>
Controls — fold count, crease speed, horizon lag

### Hasted Mirror Stutter

A hand swung across polished metal leaves delayed reflections that lag behind it. Each stutter shows a frozen copy, and the copies blur together as the hand slows.

*observed · object · reactive*<br>
Suggested methods — reflection, time, noise<br>
Controls — stutter rate, ghost offset, jitter depth

### Night Track Streaks

Track lights in a night stadium smear into long streaks behind a sprinting athlete. The streaks sit in the lanes they crossed and fade slowly after the runner passes.

*observed · scene · sustained*<br>
Suggested methods — trails, sprites, lighting<br>
Controls — lane width, streak length, light spill

## Strength Glows

Power gathers inside a body or object as warm light that swells, pulses and settles into a steady hold.

### Knuckle Ember

Light gathers beneath the skin of each knuckle, warm and flickering. The glow spreads along the forearm and brightens with every clenched beat.

*designed · body · sustained*<br>
Suggested methods — lighting, color, noise<br>
Controls — glow radius, ember count, pulse rate

### Hammer Flare Ring

A heavy hammer head flashes orange as its strength swells. On the next swing a ring of brightness leaves its face and fades along the handle.

*designed · object · once*<br>
Suggested methods — fields, lighting, depth<br>
Controls — head glow, ring speed, handle fade

### Muscle Map Glow

Faint lines of light trace the fibers under the skin, each one brighter than the last. The lines run in waves that climb toward the shoulders when power surges.

*imagined · body · sustained*<br>
Suggested methods — sdf, lighting, depth<br>
Controls — fiber count, glow depth, wave speed

### Tensioned Cable Bloom

A taut steel cable warms from grey to gold along its length as load is added. Heat shimmer bends the air around its tight center and widens as the tension grows.

*observed · object · sustained*<br>
Suggested methods — lighting, refraction, fields<br>
Controls — cable tension, glow width, shimmer speed

### Gauntlet Core Pulse

A glowing core sits in the palm of a gauntlet and beats at a steady rhythm. Each beat sends a bright band across the metal plates and dims the seams between them.

*designed · object · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — core size, pulse period, rim hue

### Forge Arm Shadow

A blacksmith's arm moves across a glowing forge wall and throws a dark silhouette. When the arm lifts a hammer the wall flares and the silhouette stretches over the anvil.

*observed · scene · reactive*<br>
Suggested methods — lighting, shadows, fields<br>
Controls — forge glow, shadow length, flicker rate

### Stone Vein Light

Light seeps along hairline cracks in a boulder held in a stance of effort. The veins brighten inward from the surface until the rock glows solid gold from its core.

*imagined · object · sustained*<br>
Suggested methods — volumes, fracture, lighting<br>
Controls — vein density, light depth, crack spacing

### Weight Lift Halo

A bar rises over a lifter's shoulders while a warm halo rings the body. As the weight settles into a steady hold, the halo tightens into a thin line on the floor.

*designed · body · transition*<br>
Suggested methods — lighting, depth, masking<br>
Controls — halo width, hover height, settle time

## Regen Auras

Slow pulsing auras mark an ongoing restoration of power, drawn as rings, motes, roots and soft color.

### Pulse Ring Halo

A soft green ring rises from the feet of a figure at a steady beat. Each ring grows wider, thins and dissolves before the next one leaves the ground.

*designed · body · loop*<br>
Suggested methods — sprites, lighting, fields<br>
Controls — ring spacing, pulse period, halo radius

### Aura Motes Spiral

Tiny gold motes drift upward around a standing figure in a slow spiral. They brighten near the chest and fade as they rise above the shoulders.

*designed · body · sustained*<br>
Suggested methods — particles, motion, color<br>
Controls — mote count, drift speed, ascent height

### Tide Aura

A translucent sheet of light rises and falls around a figure like a slow tide. Each crest carries a faint ripple across the aura's surface before it recedes.

*imagined · body · loop*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — tide height, wave count, surface glow

### Pond Ring Glow

Rain falls on a still pond and each drop lifts a pale green ring. Rings pass through one another, brighten where they cross, and fade into the reflected sky.

*observed · landscape · loop*<br>
Suggested methods — fluids, reflection, lighting<br>
Controls — drop rate, ring spread, reflect fade

### Bloom Cycle Staff

A small glowing flower opens and closes around a standing staff in a steady cycle. Each opening releases a short fan of motes that drift away from the wood.

*designed · object · loop*<br>
Suggested methods — growth, color, sprites<br>
Controls — petal count, open rate, glow hue

### Breath Lantern Aura

A figure is wrapped in a dim cloud of light that swells and contracts with each breath. At its widest the cloud thins into a lace of gold filaments before it tightens again.

*imagined · body · loop*<br>
Suggested methods — volumes, noise, lighting<br>
Controls — lantern glow, breath period, fog density

### Silver Root Halo

Silver roots spread outward from a standing figure into the stone floor and glow softly. Each root brightens as the aura passes and dims before the next pulse arrives.

*imagined · scene · sustained*<br>
Suggested methods — growth, lighting, depth<br>
Controls — root depth, glow spread, branch count

### Rhythm Glyph Row

A row of small glyphs beneath a figure's name lights up one by one in a steady rhythm. Each lit glyph fades as the next one takes over the beat.

*designed · screen · loop*<br>
Suggested methods — typography, animation, color<br>
Controls — glyph count, beat rate, glow width

## Level-Up Bursts

A sudden surge of light and motion marks a rise in power, then settles into a readable afterglow.

### Ground Ring Rise

A bright ring spreads across the ground around a hero's feet. Pillars of light lift from its edge and fade into a warm column around the body.

*designed · body · once*<br>
Suggested methods — lighting, fields, depth<br>
Controls — ring radius, pillar count, afterglow time

### Sigil Shard Burst

A bronze sigil at the chest of a figure splits into shards that fly outward in a halo. Each shard leaves a small gold trail, and the trails fade in the order they launched.

*designed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — shard count, spread radius, burst delay

### Stat Ladder Pillars

Stepped bars of light rise from the ground in a row, each one filling to a new height. The top rung flashes white and then settles into a steady golden column.

*designed · scene · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — rung count, pillar height, fill speed

### Chest Sunrise

A small sunrise swells from a point of light at the chest and spreads over the shoulders. Brightness runs from white at the center to amber at the rim before the glow settles.

*designed · body · once*<br>
Suggested methods — lighting, depth, color<br>
Controls — glow radius, rise speed, fade time

### Rune Scatter Circle

Glyphs lift from the ground and spin into a circle above a rising hero. Each glyph flips to show a new number, then drops away as a shower of light particles.

*imagined · scene · once*<br>
Suggested methods — particles, typography, refraction<br>
Controls — rune count, scatter radius, hover time

### Spiral Plate Escalation

Concentric spiral plates unfold from a sword hilt in a single sequence. Each plate turns a half step past the last and locks into place with a brief flash.

*imagined · object · once*<br>
Suggested methods — fields, geometry, time<br>
Controls — plate count, spiral tightness, echo spacing

### Sky Crown Descent

A soft crown of light drops from a field of glowing dust and encircles the hero's head. The outer ring fades first, leaving the inner ring to hover for a moment.

*imagined · cosmic · once*<br>
Suggested methods — volumes, lighting, depth<br>
Controls — crown width, hover height, afterglow time

### Level Number Wipe

A bold level number scales up across the screen and wipes away a plain panel. The number holds for a beat, shrinks into a corner, and the normal interface fades back in.

*designed · screen · transition*<br>
Suggested methods — typography, masking, color<br>
Controls — glyph scale, hold time, wipe speed

## Rage Modes

Aggressive states push a body or object toward a hotter, faster and more volatile look.

### Crimson Vein Surge

Dark red lines flare along the arms and neck of a figure in rapid bursts. The lines dim and brighten together with each heartbeat.

*designed · body · sustained*<br>
Suggested methods — lighting, color, noise<br>
Controls — vein count, surge rate, heat tint

### Iron Helm Vents

A helm vents hot orange steam from its slits in rhythmic puffs. Each puff carries a faint red rim as it rises, then thins into the surrounding air.

*designed · object · sustained*<br>
Suggested methods — volumes, fluids, lighting<br>
Controls — vent count, plume height, glow band

### Red Frenzy Smear

Each strike leaves a red smear across the frame and bends the background toward the attacker. The smear pulls back into a sharp outline as the rage fades.

*designed · scene · reactive*<br>
Suggested methods — motion, distortion, color<br>
Controls — smear length, tint strength, recovery time

### Cracked Glaze Aura

A statue's surface flushes red as cracks of light spread across its glaze. Each new crack glows brighter than the last before cooling to a dull ember line.

*imagined · object · reactive*<br>
Suggested methods — fracture, lighting, texture<br>
Controls — crack count, glow depth, crack spread

### Heat Storm Spiral

A red vortex of embers rises around a figure standing on bare rock. The spiral tightens each beat, throws sparks outward at the top, then re-forms below.

*designed · landscape · loop*<br>
Suggested methods — fields, particles, animation<br>
Controls — vortex radius, ember count, spin rate

### Magma Seam Climb

The cracked ground fills with slow magma as rage builds. The glowing seams climb toward the horizon and cool into dark plates when the state ends.

*imagined · landscape · transition*<br>
Suggested methods — fluids, fracture, lighting<br>
Controls — crack width, flow rate, cool time

### Roar Echo Hall

A roar bursts out in rings of red that bounce off the walls of an empty hall. Each echo returns dimmer and shifted toward violet before dissolving into the stone.

*imagined · scene · once*<br>
Suggested methods — reflection, depth, color<br>
Controls — echo count, fade rate, shadow tint

### Mask Break Flare

A mask breaks into hot shards and reveals a bright inner glow underneath. The shards fall away and the face beneath gleams with a steady red light.

*designed · body · once*<br>
Suggested methods — fracture, lighting, particles<br>
Controls — mask cracks, flare width, shard count

## Invulnerability Shimmer

A protective layer shows as a moving sheen that bends light and flashes on each impact, never breaking the outline of the figure.

### Bubble Sheen Pass

A thin bubble of light slides across a figure, bending the background as it passes. Its sheen brightens at the rim and fades slightly across the chest.

*designed · body · sustained*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — sheen width, bubble radius, edge light

### Shield Ripple Lattice

A flat shield shows a diamond lattice of light that ripples when a blow lands. Each ripple spreads from the impact point and dies away at the rim.

*designed · object · reactive*<br>
Suggested methods — distortion, lighting, fields<br>
Controls — lattice spacing, ripple speed, rim glow

### Glass Armor Sheen

A clear glass-like film over a figure reflects the moving room. A bright band slides across it and tilts a little with every step.

*observed · body · loop*<br>
Suggested methods — refraction, reflection, lighting<br>
Controls — sheen angle, surface curve, flicker rate

### Field Dome Flicker

A translucent dome covers a camp and flickers whenever wind or sunlight touches it. Shadows cast on the ground fade in step with each flicker.

*designed · scene · reactive*<br>
Suggested methods — shadows, lighting, geometry<br>
Controls — dome radius, flicker rate, edge width

### Hex Bead Mesh

A net of hexagonal lines covers a staff and brightens in a slow loop. Each hexagon lights in sequence from the tip toward the grip.

*designed · object · loop*<br>
Suggested methods — meshes, lighting, sdf<br>
Controls — hex size, pulse period, line brightness

### Quartz Ray Wall

A wall of faceted quartz bends torch light into thin colored rays. The rays bend more where the wall is thick and fade in the shadows behind it.

*imagined · scene · sustained*<br>
Suggested methods — refraction, depth, color<br>
Controls — wall thickness, tint depth, ray count

### Phase Ghost Skin

A figure's outline shifts a few inches out of step with its body. The copy falls back into place piece by piece until the skin holds steady.

*imagined · body · transition*<br>
Suggested methods — displacement, fields, time<br>
Controls — phase offset, skin fade, flicker count

### Pale Dome Eclipse

A pale shell of light slides over a planet and dims its sunlight. The shadow spreads across a dark landscape as the shell settles onto the horizon.

*imagined · planetary · transition*<br>
Suggested methods — shadows, lighting, compositing<br>
Controls — eclipse speed, corona width, shade depth

## Buff Timers

Durations become readable forms, such as rings that drain, sand that sinks and tags that fall away as time runs out.

### Drain Ring Clock

A thin ring around a buff icon empties clockwise as its duration runs down. The ring turns from gold to red as it nears zero and then goes dark.

*designed · screen · sustained*<br>
Suggested methods — geometry, animation, color<br>
Controls — ring width, drain rate, warn threshold

### Sand Column Timer

A glass column of glowing sand sinks slowly as the buff runs out. The stream at the neck narrows as the last seconds pass.

*designed · object · sustained*<br>
Suggested methods — particles, volumes, fluids<br>
Controls — sand level, stream width, tube height

### Stacked Charge Tags

Small tags sit in a row above a unit and slide off one by one. Each departing tag takes its glow with it, leaving the remaining tags pulsing brighter.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, sprites<br>
Controls — tag count, stack gap, fade delay

### Expiring Edge Glow

A figure's outline pulses brighter as the buff nears its end and dims to nothing. The outer glow fades first, leaving the core lit for one last heartbeat.

*designed · body · transition*<br>
Suggested methods — lighting, fields, color<br>
Controls — edge width, fade speed, heartbeat rate

### Timer Tile Wall

A wall of square tiles shows the remaining time of many buffs at once. Each tile flips in a wave, shows a fresh number and dims in turn as its clock ends.

*imagined · scene · loop*<br>
Suggested methods — instancing, lighting, texture<br>
Controls — tile count, flip period, tile glow

### Watch Face Arc

A pocket watch face glows while its second hand sweeps a faint luminous arc. Each tick flashes a tiny light across the glass before the arc resets.

*observed · object · loop*<br>
Suggested methods — animation, lighting, time<br>
Controls — beat rate, tick width, ring radius

### Runic Countdown Chain

A chain of glowing links hangs from a belt and shortens one link at a time. Each broken link crumbles into light, and the last one snaps off in a bright flash.

*imagined · object · transition*<br>
Suggested methods — typography, fracture, time<br>
Controls — link count, break speed, chain tension

### Clockface Expiry

A full clockface of buff hands sweeps around and stops at zero. The hands dissolve into a pale disc that keeps the outline of each stopped hand.

*designed · screen · once*<br>
Suggested methods — geometry, motion, masking<br>
Controls — hand count, sweep speed, fade radius

## Imagined Empowerments

Stage larger and stranger boosts that reshape a figure or world through imagined forms and sustained transformations.

### Mirror Twin Surge

A reflected copy of a figure pulls free of a still mirror and takes one step forward. The copy brightens with a rush of power and slides back into the glass when the boost ends.

*imagined · body · reactive*<br>
Suggested methods — reflection, displacement, lighting<br>
Controls — twin offset, surge speed, mirror tint

### Lantern Shoulder Crown

Two cold lanterns hover above a figure's shoulders and pulse together in a steady rhythm. Each lantern throws a thin beam across the floor that wavers with the rhythm.

*imagined · body · sustained*<br>
Suggested methods — lighting, volumes, animation<br>
Controls — lantern count, beam length, hum rate

### Grown Coral Armor

Pale coral branches grow from a figure's forearms into a bright armor over several seconds. The branches glow along their edges and lock together with a quiet pulse of light.

*imagined · body · transition*<br>
Suggested methods — growth, texture, lighting<br>
Controls — coral spread, bloom speed, sheen width

### Star Map Body

A figure's silhouette fills with slowly turning stars and faint constellations. The stars drift across the body and gather into one bright cluster at the heart.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — star count, drift speed, constellation glow

### Gold Leaf Cloak

Thin sheets of gold leaf swirl up from a figure's feet and wrap a shimmering cloak around the body. Each leaf catches the light, turns once, and settles into the folds of the cloak.

*imagined · body · once*<br>
Suggested methods — particles, fields, color<br>
Controls — leaf count, swirl height, settle time

### Sundial Shell

A stone sundial around a figure stretches into a bright shell and holds its shadow in midair. The shadow slides around the shell and sinks into the stone when the boost ends.

*imagined · object · transition*<br>
Suggested methods — shadows, time, lighting<br>
Controls — dial spokes, shadow speed, shell glow

### Ink Vine Sigil

A sigil of black ink grows across the screen as a figure gains strength. Its vines curl back on themselves, glow faintly gold, and fade into the page.

*imagined · screen · reactive*<br>
Suggested methods — typography, growth, trails<br>
Controls — vine length, ink darkness, curl rate

### Glass Heartlight

A glass vessel set at the chest of a figure gathers light and throws thin rays along its arms. The rays tighten into a steady beam while the boost holds.

*designed · body · sustained*<br>
Suggested methods — refraction, lighting, volumes<br>
Controls — glass thickness, ray count, core glow
