[All domains](../README.md) · [Source data](../domains/fighting-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Fighting Game Effects

Short feedback moments that make a close exchange readable, from contact flashes and frozen frames to round banners and health bars that drain after a knockout.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Contact Flashes](#contact-flashes)
- [Combo Counters](#combo-counters)
- [Super Cut-ins](#super-cut-ins)
- [Round Announcements](#round-announcements)
- [Block Feedback](#block-feedback)
- [KO Slow Motion](#ko-slow-motion)
- [Health Bar Drains](#health-bar-drains)
- [Imagined Mechanics](#imagined-mechanics)

## Contact Flashes

Brief bursts and frozen frames that confirm each landed strike and give it physical weight.

### Spark Fan

A fist meets a guard and a fan of bright sparks bursts from the contact point. The sparks travel in a fixed arc and fade in order from the nearest outward.

*designed · screen · once*<br>
Suggested methods — particles, lighting, trails<br>
Controls — spread angle, spark count, fade time

### Hitstop Pulse

On a landed strike the whole frame locks for a few beats while both fighters hold their poses. A pale tint washes across the screen, then the motion restarts at full speed.

*designed · screen · once*<br>
Suggested methods — time, color, motion<br>
Controls — freeze length, flash tint, shake amount

### Impact Ring

A ring of bent air expands from the point where a kick lands. The ring thins as it travels outward and fades before it reaches the far edge of the fighter's outline.

*designed · object · once*<br>
Suggested methods — distortion, refraction, displacement<br>
Controls — ring width, ring speed, fade distance

### Sweat Flick on Contact

A real fighter's head snaps sideways and sweat flies off in a thin spray. The droplets catch the stage lights, arc away from the impact and fall in a loose line.

*observed · body · once*<br>
Suggested methods — particles, motion, fluids<br>
Controls — flick angle, droplet count, drop speed

### Heavy Limb Judder

A struck limb shivers in a fast jitter for a few frames. The jitter widens near the joints and eases back into the pose the fighter held before contact.

*designed · body · sustained*<br>
Suggested methods — displacement, noise, motion<br>
Controls — shake width, shake rate, settle time

### Counter Starburst

A counter hit throws a star-shaped burst in a brighter color than ordinary contact. Its points hold their place for an instant, then snap back into a plain spark.

*designed · screen · once*<br>
Suggested methods — sprites, color, lighting<br>
Controls — burst points, starburst size, hold time

### Whiff Ghost

A missed attack leaves a thin afterimage of its arc behind the attacker. The ghost fades from the striking end inward until only the empty swing remains in the air.

*designed · body · transition*<br>
Suggested methods — trails, feedback, depth<br>
Controls — ghost length, fade speed, ghost count

### Glove Seam Flash

A fine line of light runs along the seam of a glove at the moment of contact. The line splits into two thin threads that vanish before the fabric settles back.

*designed · micro · once*<br>
Suggested methods — lighting, trails, masking<br>
Controls — seam width, flash length, fade curve

## Combo Counters

Numbers, meters and trails that track a chain of connected hits as it grows, scales and finally drops.

### Combo Count Column

Each connecting hit adds a digit to a column at the edge of the screen. The new number rolls up from below and pushes older digits higher until the column snaps back to zero.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, color<br>
Controls — hit count, tick speed, column gap

### Damage Scale Meter

A thin bar under the counter shrinks in steps as the chain grows. Each step darkens the bar a shade, and the bar refills to full when the chain ends.

*designed · screen · reactive*<br>
Suggested methods — color, geometry, motion<br>
Controls — scale width, drop rate, scale steps

### Juggle Height Arc

A thin arc traces the airborne path of a struck opponent. The arc lengthens with every hit and fades slowly after the last juggle ends.

*designed · scene · sustained*<br>
Suggested methods — trails, lighting, depth<br>
Controls — arc height, trail length, fade rate

### Combo Ribbon

Each new hit pulls a bright ribbon across the edge of the screen. The ribbon ripples with every strike and folds back on itself once the chain stops.

*designed · screen · sustained*<br>
Suggested methods — ribbons, motion, depth<br>
Controls — ribbon width, wave speed, fold count

### Beat Counter Ring

A ring around the counter pulses on every hit, brightening sharply and decaying before the next strike. A steady chain reads as a visible rhythm, and a missed beat breaks the glow into dim dots.

*designed · screen · loop*<br>
Suggested methods — motion, lighting, time<br>
Controls — pulse rate, flash decay, ring radius

### Chain Drop Warning

When a chain is about to drop, the counter's color drains from its edges inward. The number holds its last value until the fade completes, then the column collapses into dots.

*designed · screen · transition*<br>
Suggested methods — color, typography, masking<br>
Controls — fade start, hold time, collapse speed

### Floating Hit Numbers

A small number appears beside each struck opponent and grows slightly larger with every hit. The numbers drift upward and stack into a leaning column that topples when the chain ends.

*designed · body · reactive*<br>
Suggested methods — typography, particles, motion<br>
Controls — number scale, drift height, stack gap

### Ghost Timer Wedge

A faint clock wedge shows how long the chain has before it drops. Each new hit refills the wedge from the top, and when it empties the counter breaks into small dots.

*designed · screen · reactive*<br>
Suggested methods — masking, time, geometry<br>
Controls — wedge angle, refill speed, shatter count

## Super Cut-ins

Interrupt the action with a short, stylized close-up that sells a special move before the play resumes.

### Diagonal Panel Slice

A diagonal panel slides across the frame and reveals a close-up of the fighter. A sharp line of light runs along its edge and splits the background into two tones.

*designed · screen · once*<br>
Suggested methods — masking, motion, lighting<br>
Controls — slice angle, panel speed, edge glow

### Silhouette Freeze

The attacker freezes as a flat silhouette against a bright backdrop. A second copy of the pose slides in with an offset and fills the outline before the silhouette breaks apart.

*designed · body · once*<br>
Suggested methods — shadows, masking, color<br>
Controls — offset distance, hold time, fill speed

### Super Zoom Flash

The view pushes toward the fighter as the super begins, and a white flash erupts from the body's outline. The zoom then eases back to the normal framing over a few beats.

*designed · screen · once*<br>
Suggested methods — camera, motion, lighting<br>
Controls — zoom depth, flash size, ease time

### Ink Wipe Transition

A black ink wash spreads from a corner of the frame and wipes the last shot away. The wash carries a bright rim, and the new scene appears in the clear area it leaves behind.

*designed · screen · transition*<br>
Suggested methods — masking, displacement, color<br>
Controls — wipe speed, ink rim, reveal edge

### Stage Fade Out

The stage behind the fighter fades into a plain backdrop of drifting lines. The floor lights go out last, and the fighter steps forward into the empty space until the play resumes.

*designed · scene · transition*<br>
Suggested methods — depth, masking, lighting<br>
Controls — fade order, floor glow, clear depth

### Super Echo Trail

Three afterimages trail the fighter's limbs for the length of the super. Each echo lags a few frames behind the last and fades faster than the one before it.

*designed · body · sustained*<br>
Suggested methods — trails, feedback, motion<br>
Controls — echo count, echo lag, echo fade

### Meter Shard Burst

A full meter bar cracks into shards that spin outward from the bottom of the screen. The shards glow briefly, then drop away to reveal the empty gauge beneath them.

*designed · screen · once*<br>
Suggested methods — fracture, lighting, motion<br>
Controls — shard count, spin speed, glow time

### Move Name Plate

A bold plate bearing the move's name slams across the middle of the frame. Its edges wobble for a moment before the plate lifts away and the action resumes.

*designed · screen · once*<br>
Suggested methods — typography, motion, displacement<br>
Controls — plate width, settle wobble, hold time

## Round Announcements

Mark the start, pause, end and score of each round with brief on-screen signals.

### Round Number Drop

A large round number drops in from above, shrinks slightly and is nudged into place. It holds for an instant, then fades into the arena behind the fighters.

*designed · screen · once*<br>
Suggested methods — typography, motion, depth<br>
Controls — number scale, drop height, settle time

### Countdown Gate

Three bars close in from the frame edges, one beat apart. When the last bar meets the center, a bright line sweeps across and the bars slide open to start the round.

*designed · screen · sustained*<br>
Suggested methods — masking, motion, lighting<br>
Controls — gate count, beat gap, gate glow

### Start Word Burst

The word that opens the bout bursts from the center in a radial flash. Each letter lands half a beat after the last and leaves a faint ghost of itself behind.

*designed · screen · once*<br>
Suggested methods — typography, particles, lighting<br>
Controls — letter gap, burst radius, ghost count

### Arena Light Sweep

Overhead lamps switch on one row at a time across the arena floor. The last row lands on the fighters, and their shadows snap into place beneath them.

*designed · scene · once*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — lamp gap, sweep speed, shadow length

### Victory Halo

The winner's outline pulses with a slow rim light while the crowd lights flicker. The pulse slows over time and stops once the victory line settles on screen.

*designed · body · loop*<br>
Suggested methods — lighting, color, depth<br>
Controls — halo width, pulse rate, fade delay

### Double Knockout Split

On a double knockout the round title splits down the middle and each half slides toward a side. A thin divider remains, and the scoreboard flips to a shared mark.

*designed · screen · transition*<br>
Suggested methods — masking, typography, shadows<br>
Controls — split gap, slide speed, divider width

### Score Tile Flip

Each new round point flips over like a card on a hinge and locks into a new face. The flipped tile leaves a dark slot in the scoreboard until the next point arrives.

*designed · screen · once*<br>
Suggested methods — typography, motion, geometry<br>
Controls — hinge height, flip speed, slot depth

### Last Seconds Pulse

The round timer swells slightly each second during its final ten seconds. Its color steps from white toward red, and the digits blur a little at their edges.

*designed · screen · loop*<br>
Suggested methods — typography, time, color<br>
Controls — digit swell, color steps, blur edge

## Block Feedback

Show a defended hit as a clear but quieter response, from a guard flash to a shimmer held while blocking.

### Guard Flash

A blocked strike throws a brief flat-colored flash across the guarding arm. The flash is dimmer than a clean hit and leaves a short shiver along the edge of the glove.

*designed · object · once*<br>
Suggested methods — lighting, sprites, particles<br>
Controls — flash dimness, flash length, shiver width

### Shield Ring

The attack meets a translucent shell in front of the defender, and a ring of bent light rolls outward. The ring fades fast so the defender stays clearly visible behind it.

*designed · body · once*<br>
Suggested methods — refraction, distortion, depth<br>
Controls — ring speed, ring thickness, fade rate

### Chip Dust Puff

A small puff of gray dust rises from the guard when a weak hit is blocked. The dust is light, drifts sideways and fades before it reaches the top of the frame.

*designed · body · once*<br>
Suggested methods — particles, fields, masking<br>
Controls — puff size, drift angle, fade height

### Guard Crack

A web of pale lines runs out from a blocked strike across the guard's surface. The lines spread for a beat, then close up and leave a faint seam where the block landed.

*designed · body · once*<br>
Suggested methods — fracture, lighting, trails<br>
Controls — crack count, spread speed, seam fade

### Pushback Ripple

A blocked strike pushes a visible ripple through the dust on the floor in front of the defender. The ripple travels back toward the attacker, and the dust settles into lines.

*designed · scene · reactive*<br>
Suggested methods — displacement, fields, depth<br>
Controls — ripple width, return speed, dust settle

### Parry Window Blink

A narrow vertical band lights up at the moment a parry lands. The band is brightest at its center and shrinks to a single thin line as the parry window closes.

*designed · screen · reactive*<br>
Suggested methods — masking, color, time<br>
Controls — band width, flash peak, collapse time

### Shield Shimmer

A held block shimmers with fine noise along its outline. The shimmer slows the longer the block is held, and it splits into two loose halves when the guard is released.

*designed · body · loop*<br>
Suggested methods — distortion, noise, lighting<br>
Controls — shimmer speed, grain size, break delay

### Stun Glow

A stunned defender shows a steady dim glow along the arms for as long as they cannot move. The glow slowly dims and flickers in its last frames before control returns.

*designed · body · sustained*<br>
Suggested methods — color, lighting, feedback<br>
Controls — glow dim rate, flicker count, arm spread

## KO Slow Motion

Stretch the final moments of a knockout with slowed motion, lingering trails and a slow fade into the result.

### Last Hit Crawl

The final strike slows the whole arena to a crawl while color drains in from the edges. Motion resumes at full speed as the loser begins to fall.

*designed · screen · once*<br>
Suggested methods — time, color, motion<br>
Controls — crawl speed, desaturation, resume delay

### Falling Afterimage

A falling fighter leaves a stretched trail of afterimages that lengthen as the fall slows. The trail thins from the feet upward and disappears once the body reaches the floor.

*designed · body · sustained*<br>
Suggested methods — trails, motion, feedback<br>
Controls — trail length, fade start, image count

### Dust Halo Hang

Dust kicked up by the knockout hangs in a glowing halo while the arena moves at a fraction of normal speed. Each particle wakes in turn as the tempo returns to normal.

*designed · scene · sustained*<br>
Suggested methods — particles, fields, time<br>
Controls — halo radius, wake delay, drift speed

### Ring Out Drop

A fighter pushed off the edge falls through a slow column of light past the stage lines. The lines blur sideways as the drop lengthens and the column narrows to a point.

*designed · scene · transition*<br>
Suggested methods — lighting, motion, depth<br>
Controls — drop length, stage blur, light column

### Lens Bulge Hit

The camera lens bulges briefly around the point of the final blow and then settles flat again. The bulge slides across the frame as the fighter lands on the floor.

*designed · screen · once*<br>
Suggested methods — refraction, distortion, camera<br>
Controls — bulge size, bulge speed, settle time

### Spotlight Narrow

The bright arena gradually darkens until one spotlight rests on the downed fighter. The spotlight then widens back to full stage as the count begins.

*designed · scene · transition*<br>
Suggested methods — lighting, masking, depth<br>
Controls — spot radius, dim speed, floor glow

### Knockout Stamp

A large stamped word fills the frame and hangs at a slant. The letters snap level and the tint drains away as the round pauses for the result.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — stamp tilt, hold time, tint fade

### Frozen Final Frame

The last frame holds still and gains a fine film grain as the arena goes quiet. A thin band of color slides down the still image and the scene resumes once it clears.

*designed · screen · once*<br>
Suggested methods — time, texture, color<br>
Controls — pause length, grain amount, tint depth

## Health Bar Drains

Give each hit a readable trail on the health bar, from delayed ghost strips to a final shatter.

### Delayed Ghost Strip

A pale strip stays behind a shrinking health bar and waits a few beats after each hit. Then the strip slides down to match the new value before the bar settles.

*designed · screen · reactive*<br>
Suggested methods — masking, motion, time<br>
Controls — hold time, drain speed, strip tint

### Segment Sweep Drain

The health bar breaks into segments, and each one empties from the right in a short sweep. The segments fall away in order from the front as the damage lands.

*designed · screen · reactive*<br>
Suggested methods — geometry, color, motion<br>
Controls — segment count, sweep speed, drop gap

### Red Overflow Wave

After a heavy hit a thick red wave spills off the top of the bar and runs along its edge. The wave thins as it travels and leaves the bar a shade darker behind it.

*designed · screen · sustained*<br>
Suggested methods — fluids, color, motion<br>
Controls — wave height, run speed, thin rate

### Bar Hairline Crack

A hairline crack runs across the health bar after a large hit. The crack widens and dims the upper half of the bar before the drain begins below it.

*designed · screen · once*<br>
Suggested methods — fracture, lighting, color<br>
Controls — crack length, dim amount, spread time

### Low Health Heartbeat

As the bar nears empty its color pulses slowly from warm orange to deep red. The pulse quickens over the last few percent and stops for good at zero.

*designed · screen · loop*<br>
Suggested methods — color, lighting, time<br>
Controls — pulse rate, warm tint, deep red

### Heal Refill Wave

A bright band fills the empty part of the bar from the left and locks into place. The band thickens while it rises and vanishes once the refill reaches full.

*designed · screen · transition*<br>
Suggested methods — fluids, motion, color<br>
Controls — fill speed, band thickness, lock delay

### Chip Tick Marks

Small tick marks above the bar shrink in place to show the damage taken since the last hit. Each tick drops out with a short stutter as the new total settles.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, typography<br>
Controls — tick spacing, stutter rate, tick drop

### Drain Shatter

When the bar reaches zero its outline breaks into glass shards that fall away below the frame. The empty frame keeps its shape for a moment before the last shard is gone.

*designed · screen · once*<br>
Suggested methods — fracture, particles, motion<br>
Controls — shard spread, fall speed, frame hold

## Imagined Mechanics

Invented fighting rules rendered as legible visual moments, each with a clear trigger, change and ending.

### Memory Stance

A fighter who blocks a strike leaves a glowing copy of that pose hanging in the air. Each copy lasts a beat, and a repeat of the same attack makes the old copy flicker brighter.

*imagined · body · reactive*<br>
Suggested methods — trails, feedback, time<br>
Controls — copy count, copy hold, repeat glow

### Gravity Pocket

A heavy throw bends the arena floor into a bowl that draws both fighters toward its center. When the pull releases, the bowl springs flat and both fighters bounce off its rim.

*imagined · scene · transition*<br>
Suggested methods — fields, distortion, depth<br>
Controls — pocket depth, pull speed, rim height

### Clock Rewind Strike

A single landed hit runs the round timer backward, and its digits unroll upward in a steady column. Once the timer reaches the value it held before the strike, the count moves forward again.

*imagined · screen · once*<br>
Suggested methods — time, typography, motion<br>
Controls — rewind length, digit unroll, resume pause

### Mirror Bout

A special stance splits each fighter into a reflection that copies every pose one beat late. The reflection fades if its fighter strays too far from the mirror line.

*imagined · body · sustained*<br>
Suggested methods — reflection, compositing, depth<br>
Controls — reflect delay, drift limit, fade rate

### Ink Echo Counter

A counter sends ink from the defender's guard across the frame. The ink retraces the path of the incoming strike in reverse before it soaks into the floor.

*imagined · screen · reactive*<br>
Suggested methods — particles, fluids, feedback<br>
Controls — ink reach, echo speed, soak time

### Wind Momentum Ribbons

Wind pours across the arena and bends colored ribbons to show each fighter's momentum. The ribbons twist harder as momentum builds and go slack when both fighters stop moving.

*imagined · landscape · loop*<br>
Suggested methods — ribbons, fields, noise<br>
Controls — gust strength, twist rate, slack time

### Orbit Lock

Two fighters circle a shared point of light while a ring of dust turns around them. Each completed orbit adds spin to the ring until it breaks into separate glowing arcs.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — orbit count, ring speed, arc break

### Hidden Force Map

A thermal-style overlay shows where a fighter's force travels. The brightest zone sits at the contact point and cools along each limb as the force spreads through the body.

*inferred · body · sustained*<br>
Suggested methods — fields, color, depth<br>
Controls — spread rate, hot zone size, cooling rate
