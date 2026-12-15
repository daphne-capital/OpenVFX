[All domains](../README.md) · [Source data](../domains/wearables.json) · [Contribution guide](../../CONTRIBUTING.md)

# Wearables and Smart Devices

Small devices on the wrist, face, ears and fabric turn quiet body signals into rings, pulses and glowing overlays.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Watch Faces and Complications](#watch-faces-and-complications)
- [Fitness Ring Closes](#fitness-ring-closes)
- [Heart-Rate Pulses](#heart-rate-pulses)
- [Smart Glasses Overlays](#smart-glasses-overlays)
- [Glowing Smart Fabric](#glowing-smart-fabric)
- [Earbud Pairing](#earbud-pairing)
- [Imagined Wearables](#imagined-wearables)
- [Quiet Modes and Charging](#quiet-modes-and-charging)

## Watch Faces and Complications

Show how a small round face gathers time, dials and daily status into glanceable rings and corner widgets.

### Ring Dial Sweep

A thin colored arc slides around the watch face as seconds pass. Its leading tip glows bright while the trailing edge fades into the dark bezel.

*observed · object · sustained*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — arc width, sweep speed, glow falloff

### Corner Tile Unfold

A small weather tile unfolds in the corner of the face and its numbers appear one digit at a time. The neighboring step count then slides in and pushes the tile inward.

*observed · object · once*<br>
Suggested methods — animation, masking, typography<br>
Controls — tile count, unfold delay, digit speed

### Dial Color Bloom

A plain black face warms from its center outward as the wearer raises the wrist. Each tick mark catches the new color a moment after the glow reaches it.

*observed · object · transition*<br>
Suggested methods — color, lighting, masking<br>
Controls — hue shift, bloom radius, hold time

### Hand Shadow Drop

The hour hand casts a soft shadow across the dial that lengthens when the light dims. Tilting the watch slides the shadow toward the bezel and back again.

*observed · object · reactive*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — hand length, drop angle, shadow softness

### Sunrise Dial Arc

A small golden disc travels along a curved track across the dial. Each cycle it rises from the left edge, peaks at the top of the arc and sets quietly at the right.

*observed · object · loop*<br>
Suggested methods — lighting, color, trails<br>
Controls — arc span, sun speed, haze depth

### Split Tick Trails

Each press of the crown drops a bright tick onto the outer ring and leaves a short trail behind it. The trails stack around the dial until the lap is reset.

*observed · object · reactive*<br>
Suggested methods — particles, trails, geometry<br>
Controls — split count, tick spacing, trail length

### Alarm Ripple

A soft ring of light spreads outward from the center of the dial with each alarm chime. The rings pass through the hands and bend them slightly before fading near the bezel.

*observed · object · once*<br>
Suggested methods — distortion, lighting, depth<br>
Controls — ripple count, ripple spacing, fade time

### Complication Swap Morph

Holding a finger on the dial lifts its widgets into a slightly larger layout. Dragging one across the face slides the others aside, and releasing it snaps the new arrangement into place.

*designed · object · transition*<br>
Suggested methods — animation, masking, motion<br>
Controls — swap speed, slot count, settle ease

## Fitness Ring Closes

Turn daily activity goals into nested rings that fill, close, stall and celebrate with restrained motion.

### Nested Rings Fill

Three concentric rings draw clockwise from the top, each in its own color and at its own pace. The inner ring finishes last, and its tip lands exactly where the outer ring began.

*observed · object · sustained*<br>
Suggested methods — animation, geometry, color<br>
Controls — ring gap, fill rate, stroke width

### Close Snap Spark

A ring fills to its last sliver and snaps shut with a bright flash at the seam. A few tiny sparks leave the join and drift outward before the ring settles to a calm color.

*observed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — burst count, flash width, settle time

### Streak Flame Flicker

A small flame beside the rings flickers brighter with each consecutive day of goals. On a missed day it dips low and shrinks to a single blue point.

*observed · object · loop*<br>
Suggested methods — animation, lighting, particles<br>
Controls — streak days, flicker rate, ember count

### Drain on a Missed Day

A closed ring loses its color from the end of the arc backward, like a fill draining through a narrow pipe. The ring fades to a gray outline and leaves a faint ghost of the full circle.

*observed · object · transition*<br>
Suggested methods — color, masking, motion<br>
Controls — drain speed, edge softness, ghost opacity

### Ring Rewind Replay

Scrubbing a weekly chart backward unwinds every closed ring at once. Each ring rewinds its arc in reverse, and the filled length sits in a faded trail behind the moving tip.

*designed · screen · reactive*<br>
Suggested methods — time, trails, masking<br>
Controls — scrub speed, trail length, rewind gap

### Goal Stall Pause

A ring stops at ninety-five percent and its glowing tip breathes slowly in place. The tip brightens each time the wearer stands up and walks a few steps.

*observed · object · sustained*<br>
Suggested methods — animation, lighting, geometry<br>
Controls — stall point, breath period, tip glow

### Ring Stack Climb

Several small rings stack like coins at the bottom of the dial, one for each goal. Each loop one ring climbs the stack and closes while the others sink down a step.

*observed · object · loop*<br>
Suggested methods — instancing, depth, geometry<br>
Controls — ring count, stack offset, climb speed

### Badge Constellation

Each finished goal drops a small badge into the night sky of the summary screen. The badges link with thin lines as they land, forming a constellation that holds still until dawn.

*designed · screen · once*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — badge count, star spacing, twinkle time

## Heart-Rate Pulses

Show a steady heartbeat as light, rhythm and color, shifting gently with effort, rest and recovery.

### Pulse Ring Ripple

Each beat sends a faint ring of light outward from the wrist sensor across the skin. The ring grows, thins and fades before the next beat sends another ring out from the same spot.

*observed · body · loop*<br>
Suggested methods — distortion, lighting, depth<br>
Controls — pulse rate, ripple width, fade length

### Waveform Trace on Glass

A bright line draws across the watch screen, rising sharply at each beat and settling flat between them. The trace leaves a fading echo that scrolls to the left edge and disappears.

*observed · object · loop*<br>
Suggested methods — trails, geometry, color<br>
Controls — trace height, scroll speed, echo fade

### Zone Color Shift

As the heart rate climbs past each training zone, the face shifts from cool blue to warm amber. The change spreads from the bezel inward over a few seconds, like a tide coming in.

*observed · object · transition*<br>
Suggested methods — color, lighting, animation<br>
Controls — zone count, spread time, hue gap

### Recovery Glow Dim

During rest the pulse glow slows to a lazy breath and dims by half. The dimming starts at the edges and spreads inward until only a small steady dot remains at the center.

*observed · object · sustained*<br>
Suggested methods — lighting, depth, fields<br>
Controls — dim amount, calm period, center dot

### Sprint Spike Burst

Heart rate jumps during a sprint and the pulse glow flares into a wide halo. Small sparks ride outward along the arms with each stride, matching the cadence of the runner's steps.

*observed · body · reactive*<br>
Suggested methods — particles, lighting, motion<br>
Controls — spike size, halo width, stride cadence

### Sensor Contact Loss

When the sensor loses skin contact, the pulse line breaks into dotted gaps and the glow flickers unevenly. A soft gray veil creeps across the face until contact returns and the trace redraws.

*observed · object · reactive*<br>
Suggested methods — masking, fields, noise<br>
Controls — gap length, flicker rate, veil spread

### Pulse Pendant Glow

A small glass pendant on a chain brightens with each heartbeat and casts a soft colored spot on the collar. The spot shifts a little warmer when the wearer exhales slowly.

*designed · object · loop*<br>
Suggested methods — lighting, refraction, color<br>
Controls — pendant radius, pulse warmth, spot drift

### Missed Beat Notch

A missed beat leaves a sharp notch in the trace and a pale gap in the rhythm. The line pauses for an instant before continuing, and the gap tints gray so it can be found later.

*designed · screen · once*<br>
Suggested methods — geometry, trails, color<br>
Controls — notch depth, pause length, gap tint

## Smart Glasses Overlays

Place small readable panels on the lens edges, keeping them quiet until they matter and fading them when the wearer looks away.

### Lens Corner Glance

A small time panel fades into the upper corner of a lens when the wearer glances up. It holds its place for a few seconds, then slips back toward the frame edge.

*designed · screen · transition*<br>
Suggested methods — lighting, motion, depth<br>
Controls — panel size, hold seconds, edge inset

### Caption Lines Rise

Captions of a spoken phrase rise one line at a time along the lower edge of the lens. The oldest line dims and slips off the top while the newest line holds full brightness.

*designed · screen · sustained*<br>
Suggested methods — typography, masking, motion<br>
Controls — line height, rise speed, fade distance

### Navigation Arrow Bend

A thin arrow at the lens edge bends ahead of each turn. Its tip swings toward the corner before the street comes into view, then holds steady until the wearer passes it.

*designed · screen · reactive*<br>
Suggested methods — geometry, depth, motion<br>
Controls — arrow size, turn lead, stroke width

### Look Away Fade

When the wearer's gaze drifts away from a panel, its border dims and its text turns gray. The panel dissolves into a single thin line along the lens rim until attention returns.

*designed · screen · reactive*<br>
Suggested methods — masking, color, animation<br>
Controls — fade delay, border dim, text grey

### Notification Pebble Drop

A message arrives as a small glowing pebble that drops from the top edge of the lens. It ripples when it lands on the panel and spreads into a faint ring before fading away.

*designed · screen · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — pebble size, ripple count, fade time

### Photo Frame Corners

A camera capture brackets the scene with four bright corner marks that close inward toward the center. A thin white flash rims the frame, and the corners lift away as the photo is saved.

*designed · screen · once*<br>
Suggested methods — masking, geometry, lighting<br>
Controls — corner length, close speed, flash width

### Pulse Badge Lens

A tiny heartbeat trace sits beside the current speed on the lens. Its line grows a little brighter at each beat while the rest of the panel stays calm and steady.

*designed · screen · sustained*<br>
Suggested methods — trails, color, typography<br>
Controls — trace width, beat glow, panel calm

### Lens Dust Writing

Fine dust settles on the lens and draws the words of a note in loose, drifting letters. Each letter hardens into a clear line as the wearer's gaze settles on it.

*imagined · screen · transition*<br>
Suggested methods — particles, typography, fluids<br>
Controls — dust density, letter hold, drift speed

## Glowing Smart Fabric

Show conductive threads that carry light along seams, pick up motion, and fade to a calm woven glow.

### Seam Light Run

A thread of light runs along a jacket seam from the cuff toward the collar. Each stitch flares in turn, and the run ends with a soft pulse at the zipper pull.

*designed · object · sustained*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — run speed, stitch spacing, pulse width

### Sleeve Motion Ripples

When the wearer swings an arm, light rolls down the sleeve in a wave that matches the motion. The brightest point travels slightly behind the wrist and fades into the cuff.

*designed · body · reactive*<br>
Suggested methods — distortion, lighting, trails<br>
Controls — wave height, trail length, cuff fade

### Cold Evening Shift

On a chilly evening the glowing threads shift from bright white to a warm amber. The change creeps along each seam until the whole garment matches the lamplight around it.

*designed · body · transition*<br>
Suggested methods — color, lighting, fields<br>
Controls — hue drift, creep speed, seam count

### Woven Light Chase

A grid of tiny lights woven into a strap chases a slow diagonal pattern. Each light fades as the wave passes over it and comes back on once the pattern moves on.

*designed · object · loop*<br>
Suggested methods — instancing, lighting, motion<br>
Controls — light count, chase angle, fade gap

### Stretch Shimmer

Pulling a glowing panel apart spreads its lights and shows a dimmer layer beneath. Releasing it squeezes the lights back together in a quick bright flash.

*designed · object · reactive*<br>
Suggested methods — refraction, lighting, noise<br>
Controls — stretch gap, under glow, snap flash

### Water Drop Short

A drop of rain lands on a glowing seam and the light flickers at that spot. Dim lines spread outward from the drop, and then the seam relights section by section.

*designed · object · once*<br>
Suggested methods — particles, lighting, fields<br>
Controls — drop size, spread speed, relight time

### Garment Power On

Pressing a tiny button at the collar lights the whole garment in a single wave. The glow runs down both sleeves and across the back before settling to a steady low shine.

*designed · body · once*<br>
Suggested methods — lighting, trails, time<br>
Controls — wave speed, collar glow, settle level

### Weather Lining Memory

Threads in the lining slowly take on the colors of every place the wearer walked that day. By nightfall the whole garment holds a faint map of the afternoon light.

*imagined · body · sustained*<br>
Suggested methods — color, fields, time<br>
Controls — memory length, tint strength, fade rate

## Earbud Pairing

Show two tiny buds find each other, trade a connection and settle into the case with a visible handoff.

### Bud Pairing Bloom

Opening the case lifts a soft light around each bud, and the two lights pulse in turn. A thin thread of light arcs between them and vanishes once they lock together.

*designed · object · once*<br>
Suggested methods — lighting, particles, animation<br>
Controls — bloom size, pulse count, settle time

### Case Lid Glow

As the case lid lifts, a warm light spills from the hinge onto the buds nested below. The glow narrows into a line along the edge as the lid closes fully.

*designed · object · transition*<br>
Suggested methods — lighting, masking, depth<br>
Controls — lid angle, glow width, fade time

### Handoff Between Buds

When a call moves from one bud to the other, a bright dot runs across the gap between them. A light trail follows it and fades into the second bud's glow at the far end.

*designed · object · reactive*<br>
Suggested methods — trails, lighting, motion<br>
Controls — handoff speed, trail length, arc height

### Bud Tap Ripple

A tap on an earbud sends a faint ring across its glossy surface. The ring bends the reflection of the room for a moment, then fades before the next tap arrives.

*designed · object · reactive*<br>
Suggested methods — distortion, lighting, trails<br>
Controls — ring width, tap delay, fade time

### Ear Seal Check

Before playback starts, a faint outline traces the contour of the ear on a small screen and turns solid. A white ring closes around the seal once the bud sits snug and secure.

*designed · body · once*<br>
Suggested methods — fields, lighting, animation<br>
Controls — outline speed, seal ring, settle time

### Low Battery Blink

A low battery warning makes the case light blink twice per cycle. The blink slows and fades as the charge climbs back toward full and the light finally holds steady.

*designed · object · loop*<br>
Suggested methods — lighting, animation, time<br>
Controls — blink rate, blink count, fade length

### Pairing Scan Radar

A thin sweep turns around a small circular display. Each nearby bud blinks as the sweep crosses it, then settles into a steady dot once it is paired.

*designed · screen · loop*<br>
Suggested methods — geometry, fields, lighting<br>
Controls — sweep speed, dot size, lock delay

### Lost Bud Pulse

A misplaced bud on a dark desk sends a faint light ring outward every few seconds. The rings grow closer together as the seeker moves nearer and merge into a steady glow when found.

*imagined · object · loop*<br>
Suggested methods — lighting, trails, distortion<br>
Controls — ring interval, ring reach, merge distance

## Imagined Wearables

Invent devices that could only exist as light and motion, reading the wearer and their surroundings in forms no current device uses.

### Tide Ring Weather

A ring around the wrist fills with a slow silver tide that rises when humidity climbs and drains when the sky clears. Each wave leaves a thin line on the band that hangs in place briefly.

*imagined · object · loop*<br>
Suggested methods — fluids, color, geometry<br>
Controls — tide height, wave period, line life

### Constellation Collar

A thin collar holds a constellation of tiny lights that rearrange to match the wearer's breathing. Lines run between stars that breathe together and pull apart whenever the breath falters.

*imagined · body · sustained*<br>
Suggested methods — instancing, lighting, trails<br>
Controls — star count, breath linking, line reach

### Pocket Dawn

A small disc in a coat pocket opens into a miniature dawn that spills warm light up through the fabric. The glow climbs the lining and breaks through the top seam before settling into a calm morning hue.

*imagined · object · once*<br>
Suggested methods — lighting, volumes, time<br>
Controls — dawn glow, climb speed, hue range

### Lagging Hour Ring

Beside the watch face, a second dial runs slightly behind the first and leaves a faint shadow of its hands. That shadow slides across the bezel until the two dials line up and merge into one clean face.

*imagined · object · transition*<br>
Suggested methods — time, depth, masking<br>
Controls — lag offset, shadow fade, merge speed

### Breath Lattice Band

An elastic band grows a lattice of glowing struts when the wearer inhales, and the struts sink back as the breath leaves. Each new strut hardens in a flash of light and holds its place until the next breath.

*imagined · body · reactive*<br>
Suggested methods — meshes, growth, lighting<br>
Controls — strut count, grow speed, hold time

### Ear Swarm Words

Tiny motes hover around the ear and reshape into a soft cloud that tracks spoken words. Each word lifts a cluster of motes that drifts outward and settles into the shape of the next word.

*imagined · body · sustained*<br>
Suggested methods — particles, noise, trails<br>
Controls — mote count, word lift, settle speed

### Walked Path Mist

A wrist device maps the day's walk as a faint band of mist across a distant valley on its screen. Each step thickens the mist, and at dusk the whole route lifts like a folded sheet into the sky.

*imagined · landscape · transition*<br>
Suggested methods — fields, trails, depth<br>
Controls — route width, mist density, lift speed

### Sound Ribbon Collar

A thin collar lifts ribbons of color from each sound in the room. Loud noises stretch the ribbons wide, while soft voices draw them into fine threads that curl close to the neck.

*imagined · body · reactive*<br>
Suggested methods — audio, ribbons, color<br>
Controls — ribbon width, loudness gain, thread curl

## Quiet Modes and Charging

Show how a device dims, hushes and recharges so the wearer knows its state without a single loud alert.

### Do Not Disturb Dim

Switching on quiet mode softens the watch face from white to a deep warm dark. The hands keep their shape but lose their glow, leaving only a dim dot at the center.

*designed · object · transition*<br>
Suggested methods — lighting, color, masking<br>
Controls — dim level, warm shift, dot hold

### Sleep Face Fade

At bedtime the face dims to a low amber line that breathes once every few seconds. The numbers fade out first, then the hands, until only a thin arc of light marks the hour.

*designed · object · sustained*<br>
Suggested methods — lighting, animation, depth<br>
Controls — breath period, fade order, arc glow

### Charging Ring Fill

A charging ring grows around the edge of the watch as it rests on its charger. The arc fills slowly from the bottom, and a faint green shimmer travels along the fill with each step of charge.

*designed · object · sustained*<br>
Suggested methods — animation, color, geometry<br>
Controls — fill speed, shimmer width, ring gap

### Wrist Tap Echo

A silent alert sends a single soft pulse along the wrist as a band of light. The pulse runs up to the watch face, spreads into a flat glow and fades before the wearer looks down.

*designed · body · once*<br>
Suggested methods — trails, color, lighting<br>
Controls — pulse speed, glow spread, fade delay

### Water Lock Ripple

Covering the face with a wet fingertip locks it, and a bright circle ripples across the glass. Each droplet leaves a small halo that dries away in a fraction of a second.

*designed · object · once*<br>
Suggested methods — distortion, particles, lighting<br>
Controls — ripple count, halo size, dry speed

### Battery Stack Glance

A battery panel lifts out of the face and stacks its cells as small bars. Each bar fills to its level, and the panel settles back into the corner when the glance ends.

*designed · screen · transition*<br>
Suggested methods — typography, motion, geometry<br>
Controls — bar count, fill speed, settle delay

### Sleeve Hush Shadow

Covering the watch with a sleeve dims the face and throws a soft shadow across the lower edge of the glass. Lifting the sleeve again brings the light back with a quick warm sweep.

*designed · object · reactive*<br>
Suggested methods — shadows, masking, depth<br>
Controls — shadow width, dim depth, sweep speed

### Auto Brightness Breath

As the room darkens, the face raises its brightness in small steps with a slow breathing motion. Each step fades in gradually, so the change goes unnoticed until the screen is clearly readable.

*designed · object · sustained*<br>
Suggested methods — lighting, animation, color<br>
Controls — step count, step fade, breath period
