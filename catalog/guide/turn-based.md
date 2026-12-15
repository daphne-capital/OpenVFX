[All domains](../README.md) · [Source data](../domains/turn-based.json) · [Contribution guide](../../CONTRIBUTING.md)

# Turn-Based Battle Presentation

Presentation for turn-based battles from the opening stance through turn order, target choice, damage readouts, decisive hits, victory and party changes.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Opening Stance](#opening-stance)
- [Turn Order Ribbon](#turn-order-ribbon)
- [Target Lock](#target-lock)
- [Numbers in Flight](#numbers-in-flight)
- [Critical Framing](#critical-framing)
- [Victory Fanfare](#victory-fanfare)
- [Party Swap](#party-swap)
- [Imagined Systems](#imagined-systems)

## Opening Stance

Show an encounter beginning from a first glance across open ground to the moment both sides hold their ground.

### Standoff Glance

The camera slides between two lines of fighters across cracked ground and stops on a single pair of eyes just before the first sound.

*designed · scene · once*<br>
Suggested methods — camera, depth, motion<br>
Controls — cut length, pull back, hold time

### Dust Before the Charge

Boots kick a low ribbon of dust across a dry plain. The cloud rolls ahead of the advancing troops and hangs in the air where the clash will begin.

*observed · scene · once*<br>
Suggested methods — particles, displacement, fluids<br>
Controls — cloud height, march speed, wake spread

### Rising Banner Ring

Four banners rise from the corners of a stone courtyard and swing into a spinning ring. Their light trails converge on the central pillar and fold into a crest.

*designed · object · transition*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — banner count, spin speed, ring radius

### Thrown Silhouettes

Each fighter's shadow is flung forward across the floor before the body moves. The shadows lean into position, and then the figures step forward into them one by one.

*designed · body · once*<br>
Suggested methods — shadows, animation, masking<br>
Controls — throw reach, silhouette size, fade delay

### Long Walk Through Fog

Two lines of figures walk toward each other through fog that thins with every step. Each footfall leaves a faint outline that drifts behind until the opposing ranks come fully into view.

*designed · landscape · sustained*<br>
Suggested methods — fields, depth, noise<br>
Controls — fog thickness, walk speed, clearing width

### Frozen Tableau

A bright flash locks every fighter mid-stride while the color drains from the frame. Only the banner above the central figure keeps its saturated hue for a moment.

*designed · scene · once*<br>
Suggested methods — color, masking, post<br>
Controls — freeze time, flash count, desaturation

### Mirror Stance

Two fighters bow low over a still pool. Their reflections lean in first and the surface wrinkles outward only after the real bodies drop into guard.

*observed · body · reactive*<br>
Suggested methods — reflection, distortion, fluids<br>
Controls — ripple spread, stance width, settle time

### Pre-Echo Arena

The empty arena repeats itself a few seconds ahead of the fight, each copy a thinner outline of the next. When the copies line up, the real fighters step into the last echo and the rest vanish.

*imagined · scene · transition*<br>
Suggested methods — time, feedback, trails<br>
Controls — echo count, lead time, fade rate

## Turn Order Ribbon

Show who acts next through a queue that slides and reorders as speeds and delays change in the fight.

### Queue Stream

A vertical stream of portrait tiles drifts upward, each one carrying its fighter's sign. The tile nearest the top brightens and slides out at the moment its turn arrives.

*designed · screen · sustained*<br>
Suggested methods — motion, ribbons, typography<br>
Controls — slot width, scroll speed, gap size

### Speed Swap

When a fighter's speed rises, their tile lifts past a neighbour and the two trade places with a brief shadow. The displaced tile sinks back and dims a shade.

*designed · screen · reactive*<br>
Suggested methods — motion, animation, color<br>
Controls — swap time, lift height, tint strength

### Delay Hourglass

Each waiting fighter sits in a small glass chamber whose sand slowly runs down. When a chamber empties, it flips over and sends its fighter into the current turn slot.

*designed · screen · sustained*<br>
Suggested methods — fluids, motion, lighting<br>
Controls — sand level, drip rate, chamber tilt

### Stacked Order Tiers

Like cards in a fanned hand, the turn tiers rotate in a slow loop. Each tier brightens as it rises toward the front and dims as it sinks behind the rest.

*observed · scene · loop*<br>
Suggested methods — depth, geometry, lighting<br>
Controls — tier spacing, rotation speed, glow hold

### Ripple Order Line

A shallow line of markers stretches across the battlefield. Each ripple runs toward the next acting fighter, and its ring brightens as that fighter's turn arrives.

*designed · landscape · reactive*<br>
Suggested methods — displacement, fields, lighting<br>
Controls — wave count, ripple speed, gap depth

### Interrupt Flash

An interrupt jumps a fighter's tile to the front of the queue. The rest of the stream shrinks into a narrow strip while the new tile slides into the lead position.

*designed · screen · once*<br>
Suggested methods — color, masking, motion<br>
Controls — flash width, shift distance, hold time

### Tick Clock Ring

A ring of ticks around each fighter's badge advances with every passing second of their timer. When the ring closes, the badge pulses and the ring resets to empty.

*designed · object · loop*<br>
Suggested methods — geometry, lighting, animation<br>
Controls — tick count, hand speed, ring radius

### Ordered Cascade

Tiles fall into order like cards dropped onto a table. Each one stops at its row and leaves a brief trail that marks where it landed in the queue.

*observed · screen · sustained*<br>
Suggested methods — trails, motion, depth<br>
Controls — row spacing, fall speed, trail length

## Target Lock

Show a chosen target through reticles and cones that narrow sweep and commit to one fighter or a group.

### Reticle Tighten

Four corner brackets slide inward around a chosen figure until they touch its outline. The frame then dims everywhere except the locked silhouette.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — ring start, ring end, settle time

### Sweep Cone

A translucent cone pans across the enemy line and brightens on each fighter it crosses. It halts on the last figure in its path and collapses to a single point.

*designed · scene · sustained*<br>
Suggested methods — volumes, lighting, masking<br>
Controls — cone angle, sweep speed, fade distance

### Hover Preview Glow

A faint halo grows under a fighter while the pointer rests on them. It sharpens into a ring when the target is confirmed and fades at once if the pointer moves away.

*designed · object · reactive*<br>
Suggested methods — lighting, color, depth<br>
Controls — glow radius, pulse rate, tint depth

### Tether to Ally

A thin thread links a healer to a wounded ally and pulses bright in time with a slow heartbeat. The thread tightens when the target is confirmed and goes slack when it is released.

*designed · scene · loop*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — tether slack, pulse period, thread width

### Area Blast Footprint

A circle of marks appears on the ground beneath a cluster of enemies and grows to full size. Each fighter inside the outline is tinted as the boundary closes around them.

*designed · landscape · once*<br>
Suggested methods — decals, growth, shadows<br>
Controls — footprint radius, ring count, grow time

### Scatter Selection

Several candidate targets are marked by drifting motes. A selection gathers the chosen motes into a single line while the rest fall back to the ground.

*designed · scene · reactive*<br>
Suggested methods — particles, motion, masking<br>
Controls — scatter width, gather speed, pick count

### Line Bounce Target

A bright line leaves the caster and reflects off the walls to strike several enemies in turn. Each bounce leaves a short trail that fades once the final target has been found.

*designed · scene · once*<br>
Suggested methods — trails, reflection, geometry<br>
Controls — bounce count, ray length, hit fade

### Lookahead Lock

A reticle appears on where an enemy will stand a moment later and drifts there ahead of the fighter. When the real figure steps onto the mark, the outline snaps shut around it.

*imagined · scene · transition*<br>
Suggested methods — time, feedback, trails<br>
Controls — lookahead steps, echo spacing, snap time

## Numbers in Flight

Give each damage value an arc and a fade so its size reads at a glance without covering the fight.

### Rising Digit Arc

A damage number pops up from the struck fighter and arcs upward before falling along a shallow curve. Its last digit settles in place and dissolves into the air.

*designed · screen · once*<br>
Suggested methods — typography, motion, depth<br>
Controls — arc height, rise time, fade delay

### Stacked Hit Tally

Repeated hits stack their values into a short column above the target. Each new number rolls up through the column and pushes older entries a notch higher.

*designed · screen · sustained*<br>
Suggested methods — typography, animation, instancing<br>
Controls — stack gap, roll speed, tally max

### Shrinking Scale Count

A number appears large above the target and shrinks in steps until it reaches its final size. Bigger values stop at a larger size, so the eye reads magnitude from scale alone.

*designed · screen · once*<br>
Suggested methods — typography, geometry, motion<br>
Controls — start size, shrink rate, hold time

### Drain Count Down

A health figure counts down from its old value to its new one, one digit at a time. The number shifts from white to red once the count passes the previous total.

*designed · screen · once*<br>
Suggested methods — typography, color, time<br>
Controls — count speed, tint shift, end pause

### Heal Bloom Digits

Restored health spawns a cluster of small digits that drift upward and open outward. Each one carries a faint tint and the cluster dissolves into a single green line.

*designed · screen · once*<br>
Suggested methods — particles, typography, motion<br>
Controls — bloom count, drift speed, fade time

### Glancing Number Wobble

A number sways side to side as a glancing hit shakes the struck fighter. Each swing is smaller than the last until the digits hold a steady line.

*designed · screen · reactive*<br>
Suggested methods — distortion, typography, animation<br>
Controls — wobble amp, settle time, jitter count

### Ink Trail Numbers

A thin ink line pulls a value out of the struck fighter and holds it in the air. The number slides along the line until the trail breaks and lets the digits drop like petals.

*designed · screen · transition*<br>
Suggested methods — trails, typography, motion<br>
Controls — trail length, slide speed, drop spacing

### Echo Counter

A damage value repeats itself a moment later, each copy dimmer and offset by a fraction of a second. The copies gather into a fading column that hangs above the fighter as the running total.

*imagined · screen · sustained*<br>
Suggested methods — typography, feedback, time<br>
Controls — echo delay, repeat count, dim step

## Critical Framing

Mark a decisive blow with a change in pace and focus so the viewer knows the moment matters.

### Time Stutter Hit

The strike slows to a crawl as the frame flicks between two stop-motion poses. The action then snaps back to full speed and the target flies away from the blow.

*designed · scene · once*<br>
Suggested methods — time, motion, post<br>
Controls — stop length, slow factor, resume speed

### Zoom Punch

The camera lunges toward the struck fighter while the background pulls back into a narrow tunnel. It springs out again with a small shake as the hit lands.

*designed · scene · once*<br>
Suggested methods — camera, depth, motion<br>
Controls — zoom depth, ease time, recoil length

### Held Breath Ring

Motes and dust around the struck fighter freeze in midair within a ring. After the hit the ring releases and the particles fall softly toward the ground.

*designed · scene · once*<br>
Suggested methods — particles, time, masking<br>
Controls — hold radius, hold time, drop speed

### Letterbox Snap

Black bars slide in from the top and bottom as the critical is announced. A single word crosses the gap and the bars retreat to reveal the frame again.

*designed · screen · transition*<br>
Suggested methods — masking, motion, typography<br>
Controls — bar height, close time, caption speed

### Desaturate and Restore

Everything except the critical attacker drops to grayscale in an expanding ring. Color returns from the outside inward as the damage number lands in the center.

*designed · scene · once*<br>
Suggested methods — color, post, masking<br>
Controls — fade width, hold time, restore speed

### Focus Racked

Foreground grass blurs and the target snaps into sharp focus as the blow connects. The depth of field then eases back to normal over a short, steady pause.

*designed · scene · once*<br>
Suggested methods — depth, camera, texture<br>
Controls — focus shift, blur depth, rack time

### Shadow Overload

The attacker's shadow doubles and stretches across the ground for a split second. It jitters with the force of the blow and then recoils to match the body again.

*designed · body · once*<br>
Suggested methods — shadows, distortion, animation<br>
Controls — shadow stretch, jitter count, settle time

### Critical Sight Inversion

For a critical blow the colors of the whole arena invert in a pulse that runs outward from the target. The inverted frame holds briefly, then each element returns to its own hue in the order it was struck.

*imagined · scene · transition*<br>
Suggested methods — color, feedback, lighting<br>
Controls — invert speed, pulse count, hue shift

## Victory Fanfare

Resolve a finished battle through light banners and settling dust into a calmer field that marks the winners.

### Banner Unfurl

A long banner unrolls from a tower and catches a gust that ripples down its length. The light on its folds brightens with each wave until the emblem is fully visible.

*designed · scene · once*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — unfurl speed, banner width, ripple count

### Confetti Shower

Paper scraps fall from above the victorious party and flip as they descend. Each scrap catches the light for a moment before it settles on the stones below.

*designed · scene · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — drop count, spin rate, fall speed

### Fallen Dust Settles

Dust raised by the final blow drifts down through slanted light. The air clears in a widening circle from the center of the arena and leaves the winners in sharp focus.

*observed · scene · once*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — settle time, drift speed, clear radius

### Victory Pose Rim Light

A warm rim of light traces the outline of the winning fighter and pulses slowly. The shadow behind them stretches and shrinks with every beat of the light.

*designed · body · loop*<br>
Suggested methods — lighting, shadows, color<br>
Controls — rim width, pulse period, warm tint

### Stadium Tier Wave

Spectators rise in a wave that runs around the stands and back again. Each tier brightens at the crest and the wave dies out on the far side of the arena.

*observed · scene · loop*<br>
Suggested methods — particles, animation, lighting<br>
Controls — wave length, wave speed, tier count

### Trophy Assembly

Loose gears and shards fly in from the edges of the frame and snap into a trophy. The last pieces lock with a soft glow and the whole object turns once before it rests.

*designed · object · transition*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — part count, fly speed, snap time

### Quiet Field After

Smoke thins over the valley and warm light returns to the far hills. The field lies still while the last distant banners slip below the ridge.

*observed · landscape · sustained*<br>
Suggested methods — fields, depth, color<br>
Controls — haze density, horizon tint, fade length

### Standing Chord

The victory chord is drawn as a rising arc of light across the sky. Each note becomes a band of color that spreads over the battlefield and settles into a steady dawn.

*imagined · landscape · transition*<br>
Suggested methods — audio, color, lighting<br>
Controls — note count, band width, settle time

## Party Swap

Move fighters in and out of formation through rotations handoffs and reserved space that keeps the field readable.

### Rotation Carousel

Party members on a turntable platform rotate forward one slot. The incoming member steps to the front as the outgoing one steps back into the reserve ring.

*designed · scene · transition*<br>
Suggested methods — motion, depth, geometry<br>
Controls — ring radius, spin time, gap width

### Tag Handoff

A fighter runs a short arc toward a waiting teammate. A bright thread joins their hands at the moment of contact and the outgoing fighter fades back into the line.

*designed · scene · once*<br>
Suggested methods — motion, trails, lighting<br>
Controls — handoff gap, run speed, pulse length

### Reserve Bench Glow

Benched party members sit in a row of dim slots along the edge of the screen. When one is swapped in, its slot brightens while the others dim by a shade.

*designed · screen · reactive*<br>
Suggested methods — lighting, masking, color<br>
Controls — glow width, slot count, pulse speed

### Gate Passage

A fighter steps through a doorway in the backdrop and emerges in the front row. The edges of the doorway close behind them as their outline fades into the frame.

*designed · scene · once*<br>
Suggested methods — depth, masking, motion<br>
Controls — gate width, pass time, fade distance

### Portrait Shuffle

Portrait cards slide across a grid and swap places through a quick stack and spread. Each card lands in its new slot and the name plate beneath it updates.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, typography<br>
Controls — card count, slide speed, stack depth

### Formation Breathing

A line of allies leans and recovers as wind passes behind them. Their spacing opens and closes in a slow rhythm that matches a steady, easy breath.

*observed · scene · loop*<br>
Suggested methods — animation, displacement, fields<br>
Controls — lean angle, breath period, spacing width

### Mirror Swap Through Glass

Two fighters trade places through a standing sheet of glass. Each reflection steps out the far side a moment before the body passes through, so the swap completes before either figure arrives.

*imagined · scene · transition*<br>
Suggested methods — reflection, refraction, time<br>
Controls — glass tilt, swap delay, pane width

### Summon Column

An ally rises from the floor inside a narrow column of dust and light. The column thins from the top and leaves the new fighter standing in formation.

*designed · scene · once*<br>
Suggested methods — particles, growth, lighting<br>
Controls — column height, rise speed, flash count

## Imagined Systems

Invent battle rules that visualize unfamiliar mechanics like shared turns echoed actions and reversed cost.

### Shared Turn Braid

Three fighters' turns are woven into one braided line that tightens with every action. When one strand pulls harder, the others tilt toward it and loosen their hold.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, motion, feedback<br>
Controls — braid count, weave speed, tug strength

### Reversed Cost Ledger

Damage rises out of the struck fighter as ink that flows up into a ledger page. Each entry returns to its fighter as restored health while the page slowly loses its color.

*imagined · screen · transition*<br>
Suggested methods — typography, fluids, feedback<br>
Controls — ink level, flow speed, ledger width

### Memory Stone Echo

Each ability cast leaves a faint stone that holds its shape for a few seconds. When the same ability is used again, the old stones light up and drift into the new cast.

*imagined · object · reactive*<br>
Suggested methods — time, feedback, particles<br>
Controls — echo length, stone count, fade rate

### Tide of Tempo

The battlefield floods and drains in a rhythm set by the fighters' speeds. Faster allies raise the water to meet their feet while slower ones stand on the drying sand.

*imagined · landscape · loop*<br>
Suggested methods — fluids, time, displacement<br>
Controls — tide height, tempo count, return speed

### Chain Reaction Inversion

A defeat plays out as a chain of glowing links running backward through the fight. Each link unwinds from the fallen fighter back to the attacker that started the sequence.

*imagined · scene · once*<br>
Suggested methods — trails, feedback, color<br>
Controls — link count, reverse speed, link glow

### Stopped Clock Battle

Each acting fighter stands inside a clock face whose hands halt whenever they are struck. The hands start again one at a time in the order the fighters recover their footing.

*imagined · screen · sustained*<br>
Suggested methods — geometry, time, lighting<br>
Controls — clock count, freeze length, hand tilt

### Shadow Vote Board

Allies cast small shadows onto a board in front of the commander to show their chosen target. The shadows merge into one dark shape when the vote is unanimous and split apart when it is not.

*imagined · screen · reactive*<br>
Suggested methods — shadows, color, data<br>
Controls — vote count, shadow tint, board rise

### Rewind Scar Line

A cracked seam in the ground draws itself backward like film running in reverse. The seam stays visible for a moment, then closes into an unbroken surface.

*imagined · landscape · once*<br>
Suggested methods — time, trails, distortion<br>
Controls — scar length, rewind speed, glow hold
