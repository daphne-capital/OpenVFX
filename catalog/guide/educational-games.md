[All domains](../README.md) · [Source data](../domains/educational-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Educational Games and Learning Apps

Feedback, progress and in-world play cues that reward correct answers, build daily streaks and nudge learners gently after a wrong answer.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Answer Stars](#answer-stars)
- [Daily Streak Fire](#daily-streak-fire)
- [Glowing Letter Paths](#glowing-letter-paths)
- [Number Line Hops](#number-line-hops)
- [Flashcard Flips](#flashcard-flips)
- [Progress Maps](#progress-maps)
- [Typing Tutor Feedback](#typing-tutor-feedback)
- [Science Sim Play](#science-sim-play)

## Answer Stars

Stars that pop, stack and bloom when a learner gets an answer right, from a single sparkle to a full sky.

### Answer Sparkle Ring

A right answer makes a chunky gold star pop from its button and throw a ring of tiny sparkles outward. The ring widens until its edge fades, leaving the star steady in the middle.

*designed · object · once*<br>
Suggested methods — particles, lighting, trails<br>
Controls — spark count, ring radius, fade time

### Glitter Drop in Water

A pinch of glitter dropped into a clear glass of water sinks in a slow twinkling column. Each flake catches the light on its way down and settles into a bright heap at the base.

*observed · object · once*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — flake count, sink speed, settle glow

### Star Jar Fill

Each correct answer drops a small star into a glass jar on the desk. The stars stack into a glowing pile that presses softly against the glass until the jar reaches its painted line.

*designed · scene · sustained*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — jar height, star size, fill rate

### Answer Constellation

Every correct answer lights one more star in a dark night sky, and thin lines of light join it to its neighbors. Once enough stars are linked, the whole pattern slowly turns into a picture drawn across the sky.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, particles, motion<br>
Controls — star count, line glow, picture reveal

### Gentle Wobble Nudge

A wrong answer makes its card sway side to side twice with a soft amber glow. The wobble stays small and slow, then the card settles back in place, inviting one more try.

*designed · object · once*<br>
Suggested methods — displacement, lighting, animation<br>
Controls — wobble width, wobble count, glow warmth

### Half Star Partial Credit

A star that is only partly earned fills to exactly the fraction the learner got right. The unfilled part stays pale until a soft golden edge sweeps across and locks the fill in place.

*designed · object · transition*<br>
Suggested methods — masking, color, animation<br>
Controls — fill fraction, edge sharpness, fill speed

### Star Shower Multiplier

A run of correct answers multiplies the sparkle, and each extra hit adds another layer of falling stars. The shower thickens across the scene until a wrong answer lets it thin out again.

*designed · scene · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — combo count, shower density, fall speed

### Seed of Light

A correct answer wakes a seed of light that grows into a spiraling crystal tree within a few seconds. Each branch ends in a sparkle that breaks free and drifts back toward the learner.

*imagined · scene · transition*<br>
Suggested methods — growth, particles, motion<br>
Controls — seed speed, branch count, drift speed

## Daily Streak Fire

Flames that ignite, grow, flicker and cool as a daily learning streak builds, pauses or breaks.

### Streak Ember Ignite

On the first day of a streak a small blue spark lands on a wooden stick and catches. The flame climbs in three quick steps, each one a little taller and warmer than the last.

*designed · object · transition*<br>
Suggested methods — lighting, particles, animation<br>
Controls — ember count, flame height, ignite time

### Flame Gains a Layer

Reaching a seven day streak adds a second tongue of flame that curls around the first. The two tongues lean toward each other, then lift into one brighter crown.

*designed · object · once*<br>
Suggested methods — lighting, motion, color<br>
Controls — tongue count, curl radius, bloom time

### Idle Flame Breath

When no lesson has been finished today, the flame breathes slowly and its color drops toward a muted orange. Each breath is a little dimmer than the last while a faint ember ring keeps glowing.

*designed · object · loop*<br>
Suggested methods — lighting, noise, animation<br>
Controls — flicker rate, dim depth, ember size

### Campfire Streak Circle

A campfire of stacked logs burns steadily, and a spark lifts from it each morning a learner returns. Heat waves wobble the air above the fire and the sparks drift into a slow spiral.

*observed · scene · loop*<br>
Suggested methods — particles, lighting, fields<br>
Controls — log count, ember rise, sway speed

### Streak Freeze Frost

A streak freeze wraps the flame in a pale blue crystal shell that keeps it from going out. Frost creeps up from the base, pausing the flicker until the shell thaws in morning light.

*designed · object · transition*<br>
Suggested methods — texture, refraction, animation<br>
Controls — frost spread, shell thickness, thaw time

### Broken Streak Cool

A missed day lets the flame sink down its stick in a slow dip. A thin curl of steam rises from the cooling ember as the glow fades to one orange pinpoint.

*observed · object · once*<br>
Suggested methods — volumes, particles, lighting<br>
Controls — sink depth, steam height, ember dim

### Weekly Hearth Ring

Seven small flames sit around a round hearth, one for each day of the week. Each finished day lights its flame, while the empty days keep a dim dotted outline that glows faintly.

*designed · screen · sustained*<br>
Suggested methods — sprites, lighting, geometry<br>
Controls — flame spacing, glow pulse, gap dim

### Ash Walk Relight

A returning streak begins as a ring of gray ash in which a flame walks backward, relighting each missed day in reverse order. The walk ends on the newest flame, which flares brightly before settling to a steady glow.

*imagined · scene · transition*<br>
Suggested methods — time, particles, lighting<br>
Controls — day spacing, rewind speed, relight glow

## Glowing Letter Paths

Traced strokes that light up along the pen, wobble with shaky hands and settle into clean glowing lines.

### Glow Stroke Follows Pen

A pen tip drags a soft blue glow along a dotted letter outline. The trail brightens where the stroke is steady and dims in fast jerks, leaving a smooth light path behind the hand.

*designed · object · reactive*<br>
Suggested methods — lighting, trails, motion<br>
Controls — pen speed, trail length, glow radius

### Dotted Path Ignites

Each dot along the letter's path lights as a finger passes over it. A ripple of gold runs from the newest dot back toward the start, then the whole line settles into a soft steady glow.

*designed · screen · reactive*<br>
Suggested methods — sprites, lighting, animation<br>
Controls — dot spacing, ripple speed, hold time

### Stroke Wobble Shimmer

A shaky stroke makes the glow wobble and split into faint parallel strands. A steady stroke pulls those strands back together into one clear line that hums with warm light.

*designed · object · reactive*<br>
Suggested methods — distortion, lighting, noise<br>
Controls — wobble width, shimmer rate, fade delay

### Glass Letter Glow

A glass letter fills with light from a bulb hidden in its stem. As the lamp warms, the glow spreads through the glass in a steady gradient and gathers at the sharp corners.

*observed · object · sustained*<br>
Suggested methods — volumes, refraction, scattering<br>
Controls — glass thickness, glow warmth, corner bloom

### Sand Stroke Ripple

A finger drawn through a tray of fine sand leaves a clean groove. Light catches the bright ridges on either side, and the sand slides back slowly to close the gap behind the hand.

*observed · object · once*<br>
Suggested methods — displacement, lighting, motion<br>
Controls — groove width, ridge glow, fill delay

### Mirror Trace Symmetry

A traced letter throws a faint mirror image across a bright line. The reflected glow trails a beat behind the hand and shows where the other half of the shape should appear.

*designed · scene · reactive*<br>
Suggested methods — reflection, lighting, geometry<br>
Controls — mirror axis, echo delay, echo fade

### Star Thread Sky Sign

Finished letters lift from the page as threads of light and knot together into a glowing sky sign. Each strand carries the exact stroke the learner traced, tying the letters into one bright line.

*imagined · scene · transition*<br>
Suggested methods — ribbons, lighting, time<br>
Controls — thread count, join speed, settle glow

### Light Writes Back

A traced letter sends glowing motes out across the desk, and they fly back carrying the stroke's shape. Each returning mote blinks the shape onto the page in a new color until the letter glows in a ring of echoes.

*imagined · scene · loop*<br>
Suggested methods — particles, feedback, trails<br>
Controls — echo count, return speed, trail life

## Number Line Hops

Jumps along a drawn number line that arc, land, bounce and rewind so distance and order can be seen.

### Hop Arc Over Gaps

A small round figure hops along a drawn number line and leaves a glowing arc over each gap. Each landing gives a soft bounce on the tick mark, and the arc hangs in the air briefly before fading.

*designed · scene · once*<br>
Suggested methods — motion, trails, lighting<br>
Controls — hop height, arc width, landing glow

### Long Jump Distance

A jump between two far-apart ticks stretches the arc into a wide rainbow with its shadow sliding along the line below. The landing sends a ripple that passes each tick in turn as it travels.

*designed · scene · once*<br>
Suggested methods — motion, shadows, displacement<br>
Controls — jump length, shadow offset, ripple speed

### Backward Hop Rewind

A hop to a smaller number runs its arc in reverse and pulls the glowing trail back toward the start. The figure lands on the earlier tick and the arc turns into a faint dotted line.

*designed · scene · reactive*<br>
Suggested methods — motion, time, trails<br>
Controls — rewind speed, trail fade, return height

### Stepping Stone Pond

Flat stones stand in a shallow pond at even spacing. Each landing sends a ring of ripples across the water, and the rings meet in the gaps and pile into a crisp pattern.

*observed · landscape · sustained*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — stone gap, ring spacing, ripple fade

### Number Line Bridge

A bridge of planks arches over a long number line, each plank marked with a tick. A warm light sweeps along the planks and pauses on the ones that mark the learner's answer.

*designed · landscape · loop*<br>
Suggested methods — geometry, lighting, shadows<br>
Controls — span length, arch height, light sweep

### Spring Tick Launch

A coiled spring pressed at one tick launches a small weight to the chosen mark and stops with a short wobble. The compression before the jump tilts the whole rail for an instant.

*observed · object · once*<br>
Suggested methods — animation, motion, displacement<br>
Controls — coil compression, launch height, wobble decay

### Tick Lights Walk

Ticks along the number line light up one after another as a figure passes, leaving a warm trail of lit marks. Each lit tick shows its digit briefly before fading back to a pale dot.

*designed · scene · sustained*<br>
Suggested methods — lighting, typography, sprites<br>
Controls — tick spacing, light trail, digit fade

### Hill Range Hop

A number line bends upward into hills, each tick a small peak the figure leaps across. When the target sits behind the last peak, the path folds into a loop and the land flattens back into a line.

*imagined · landscape · transition*<br>
Suggested methods — geometry, depth, distortion<br>
Controls — hill height, fold speed, path length

## Flashcard Flips

Cards that turn, stack and sort, showing each answer as a physical flip with paper weight and shadow.

### Card Flip Reveal

A flashcard lifts a little, then turns over on its edge to show the answer on its back. The card throws a soft shadow that slides across the table and settles as the paper lands flat.

*designed · object · once*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — flip speed, lift height, shadow length

### Mastered Pile Stack

Cards the learner has mastered slide onto a neat stack, each adding a thin bright edge. The stack leans slightly under its own weight as the edges catch the light.

*designed · object · sustained*<br>
Suggested methods — geometry, shadows, depth<br>
Controls — stack height, edge shine, card gap

### Card Turn Cascade

A row of cards flips in a rolling wave, each one turning as the previous card reaches halfway. The wave repeats in a slow loop, a soft cascade of pale faces and bright backs.

*designed · scene · loop*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — card count, wave speed, turn angle

### Dealt Deck Fan

A deck of cards fans out from a thumb, each corner lifting to show the next face in turn. The fan's shadow grows across the felt as the cards open in a smooth arc.

*observed · object · once*<br>
Suggested methods — geometry, shadows, motion<br>
Controls — fan angle, corner lift, shadow spread

### Correct Pile Glide

Cards answered correctly glide to one side of the table in a crisp line, while the rest slide the other way. The split sends a faint ripple across the surface between the two piles.

*designed · scene · reactive*<br>
Suggested methods — motion, depth, lighting<br>
Controls — split gap, glide speed, ripple width

### Question Grid Peek

Cards in a grid turn face up for a moment, then flutter back down with a soft motion. The grid holds its shape as each card reveals its question and hides it again.

*designed · screen · reactive*<br>
Suggested methods — geometry, masking, lighting<br>
Controls — peek time, grid gap, flutter amount

### Window Behind the Card

A flashcard turns over and its back opens into a small window onto a room that unfolds around the learner. Each new wall bears one more answer until the room folds shut and the card lies flat.

*imagined · scene · transition*<br>
Suggested methods — depth, camera, geometry<br>
Controls — window depth, unfold speed, room scale

### Ink Ripple Letters

A card's printed letters ripple like ink on water when the learner reads them aloud. Each letter sinks into the paper and resurfaces as a small shape, rising one at a time to the surface.

*imagined · object · reactive*<br>
Suggested methods — typography, distortion, fluids<br>
Controls — ink depth, ripple speed, surface time

## Progress Maps

Routes that unlock, climb and fill in as a learner moves through units, with landmarks and gentle pauses.

### Path Unlock Reveal

A dim trail across a paper map brightens one segment at a time and pushes mist back from each stop. The newest segment lights up in gold as the path reaches the next landmark.

*designed · landscape · transition*<br>
Suggested methods — masking, lighting, motion<br>
Controls — segment count, mist pull, path speed

### Landmark Badge Drop

A badge drops onto a map pin and bounces twice, sending a faint halo outward. The pin turns from grey to full color as the badge settles into its socket.

*designed · object · once*<br>
Suggested methods — geometry, lighting, animation<br>
Controls — drop height, bounce count, badge glow

### Route Mountain Climb

A winding route climbs a painted mountain, and a small figure traces each switchback in turn. The trail behind it glows softly while a flag at the summit waves over the finished slope.

*designed · landscape · sustained*<br>
Suggested methods — depth, motion, lighting<br>
Controls — slope angle, trail glow, summit height

### Island Hop Chain

Small islands sit on a blue sea, linked by dotted ferry lines. A ship sails from island to island in a loop, and each completed island rises a little out of the water.

*designed · landscape · loop*<br>
Suggested methods — geometry, ribbons, motion<br>
Controls — island count, ferry speed, rise height

### Fog Lifts Over Units

A thick fog covers the far side of a map, its soft edge drifting over the unexplored units. As each unit is finished the fog lifts from its region, leaving a clear island of color behind.

*designed · landscape · transition*<br>
Suggested methods — fields, masking, noise<br>
Controls — fog density, lift speed, edge softness

### Ink Route Bleed

A pen line drawn across a paper map bleeds a little into the fibers. The ink spreads in soft feathered edges as it dries, leaving a crisp dark route beneath the feathering.

*observed · object · sustained*<br>
Suggested methods — fluids, texture, decals<br>
Controls — ink spread, fiber soak, dry time

### Compass Waypoints

A compass rose sits in the corner and its needle swings toward the next waypoint on the map. When the learner moves ahead, the needle lags briefly and then snaps to the new target.

*designed · screen · reactive*<br>
Suggested methods — geometry, typography, lighting<br>
Controls — rose size, pointer lag, waypoint glow

### Map That Grows Up

A flat progress map swells upward as each finished unit rises into a tower of stacked terraces. Roots of light spread beneath the paper and join the towers into a glowing mesh that spans the whole page.

*imagined · landscape · transition*<br>
Suggested methods — depth, geometry, motion<br>
Controls — root depth, grow speed, crown spread

## Typing Tutor Feedback

Keystroke responses that show accuracy and rhythm through ink, light and motion without harsh alarms.

### Key Press Ripple

Each key press sends a small pale ring outward from the typed letter. A correct key makes a cool blue ring and a wrong key makes a warm amber one, and both fade within a moment.

*designed · screen · once*<br>
Suggested methods — lighting, motion, color<br>
Controls — ring spread, hue shift, fade time

### Letter Lane Scroll

A row of letters slides past a fixed cursor at a steady pace. The next letter glows as it nears the cursor, and the lane eases slower when the learner's rhythm falters.

*designed · screen · sustained*<br>
Suggested methods — typography, motion, masking<br>
Controls — lane speed, lookahead count, cursor width

### Ink Drop Accuracy

Each accurate keystroke drops a bead of ink onto parchment that spreads into a clean round blot. A missed keystroke makes a smaller, paler drop that dries before it spreads.

*designed · object · reactive*<br>
Suggested methods — fluids, color, particles<br>
Controls — drop size, spread speed, hue shift

### Typing Sparks Rhythm

Each keystroke makes a soft click that sends a sparkle upward on the beat. Steady rhythm builds a smooth fountain of sparks, while long pauses let it drip down into a few lazy motes.

*designed · scene · reactive*<br>
Suggested methods — particles, audio, motion<br>
Controls — tempo bands, spark count, pitch rise

### Cursor Heartbeat

A blinking cursor breathes in a slow pulse while the learner pauses, its glow widening with each beat. The moment a key is pressed the pulse quickens and the glow snaps back to a thin line.

*designed · object · loop*<br>
Suggested methods — animation, lighting, time<br>
Controls — pulse rate, glow size, idle fade

### Home Row Glow

Two hands hover over a keyboard with a soft light on each fingertip, brightening over the home row. When a finger drifts toward the wrong key its light flickers and points gently toward the correct one.

*observed · body · reactive*<br>
Suggested methods — lighting, shadows, fields<br>
Controls — finger glow, drift width, fade time

### Mistake Bubble Soften

A wrong letter leaves a small bubble that wobbles and softens into a gentle blur. The blur clears in a few breaths and leaves the next letter in clean focus.

*designed · screen · transition*<br>
Suggested methods — distortion, fluids, masking<br>
Controls — bubble count, soften time, bloom radius

### Glyphs Drift Upward

Each pressed key lets a small glowing glyph float up off the board and drift over the keyboard. The glyphs rearrange into the sentence being copied, then dissolve into a warm shimmer.

*imagined · object · reactive*<br>
Suggested methods — typography, trails, lighting<br>
Controls — glyph speed, drift height, settle time

## Science Sim Play

In-world simulations a learner can nudge, from swinging pendulums and orbits to fluids and warped sheets.

### Pendulum Swing Trails

A brass bob on a thin rod swings back and forth and leaves a fading trail of light along its arc. Lengthening the rod slows the swing and stretches each trail into a wider, lazier curve.

*observed · object · loop*<br>
Suggested methods — trails, motion, lighting<br>
Controls — swing length, bob mass, trail decay

### Orbit Sandbox Tilt

A small planet circles a warm star on an orbit drawn in dotted light. Dragging the orbit wider slows the planet and stretches the dotted path into a long, lazy ellipse.

*designed · cosmic · sustained*<br>
Suggested methods — motion, trails, lighting<br>
Controls — orbit radius, tilt angle, trail length

### Iron Filing Arcs

Iron filings scatter around a bar magnet and line up along invisible curves. Moving the magnet makes the lines slide and bend, and the filings shiver into new arcs before settling again.

*observed · scene · sustained*<br>
Suggested methods — fields, lighting, particles<br>
Controls — magnet pull, arc tightness, settle speed

### Water Flow Valve

A valve in a clear pipe opens and water rushes through in a faster stream. Narrowing the opening slows the flow and bunches the particles into a tight, quick current.

*designed · scene · reactive*<br>
Suggested methods — fluids, particles, geometry<br>
Controls — valve width, flow speed, splash height

### Spring Mass Bounce

A weight hangs from a coil spring and bobs up and down, stretching and squashing the coil as it moves. Its shadow on the table slides in step and shrinks near the top of each bounce.

*observed · object · loop*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — spring stiffness, mass size, bounce decay

### Mass on a Stretched Sheet

A heavy ball sits on a stretched grid sheet and bends it into a deep dip. A lighter marble rolls around the dip in a curving path that follows the bent grid lines.

*designed · landscape · loop*<br>
Suggested methods — geometry, depth, displacement<br>
Controls — sheet tension, ball mass, ripple speed

### Mixing Colored Liquids

Two colored liquids swirl together when a learner pours one into the other. The edges blend into a clear new hue, and the swirl slows as the mixture settles in the glass.

*designed · object · reactive*<br>
Suggested methods — fluids, color, particles<br>
Controls — drop count, swirl speed, hue blend

### Lab Table Spiral

A flat lab table folds upward into a tall spiral of floating planets. Raising the time slider speeds every orbit until the spiral blurs into one glowing ring.

*imagined · cosmic · transition*<br>
Suggested methods — geometry, depth, time<br>
Controls — fold count, time scale, grid spacing
