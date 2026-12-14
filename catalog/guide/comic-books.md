[All domains](../README.md) · [Source data](../domains/comic-books.json) · [Contribution guide](../../CONTRIBUTING.md)

# Comic Book Style

Ink dots, sound words, broken gutters, popping balloons and page turns that carry the rhythm and loud punctuation of printed comics.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Dot Screen Tones](#dot-screen-tones)
- [Sound Word Bursts](#sound-word-bursts)
- [Broken Panel Borders](#broken-panel-borders)
- [Speech Balloon Pops](#speech-balloon-pops)
- [Crackle Energy Dots](#crackle-energy-dots)
- [Ink Motion Lines](#ink-motion-lines)
- [Splash Page Reveals](#splash-page-reveals)
- [Page Turn Reveals](#page-turn-reveals)

## Dot Screen Tones

Printed dot screens that turn light into tone, shift with the viewer and let motion push ink into paper.

### Dot Dawn Sky

A flat sky is printed from tiny dots that swell toward the sun. Each ring of dots flips from dark ink to bare paper at its own angle as the dawn rises.

*imagined · scene · sustained*<br>
Suggested methods — sprites, color, procedural<br>
Controls — dot pitch, angle shift, tone ramp

### Dots Under a Thumb

Pressing a finger on a dot-screened print crushes the dots beneath it into a smooth gray patch. When the finger lifts, the dots spring back one ring at a time, moving outward from the contact.

*observed · object · reactive*<br>
Suggested methods — masking, color, texture<br>
Controls — dot size, press depth, paper shine

### Dots on a Plain Wall

A streetlight shines through a perforated screen and prints a dot pattern onto a plain wall. Each time a tram passes, the dots slide sideways and bunch into a darker field.

*observed · scene · loop*<br>
Suggested methods — shadows, texture, lighting<br>
Controls — dot spacing, tram speed, bunch depth

### Dot Ramp Stairway

A staircase steps from pale dust into solid black, and each tread is printed with a larger dot than the one below. When a viewer climbs, the dots at the top merge into one ink field.

*designed · object · transition*<br>
Suggested methods — geometry, color, instancing<br>
Controls — dot count, ramp steps, solid edge

### Screen Lens Blur

A magnifier held over a dot-screened page reveals a sharp picture beneath its rim. Moving the glass slides the dot grid underneath, and the picture refocuses as the dots resolve into one scene.

*designed · screen · reactive*<br>
Suggested methods — distortion, masking, depth<br>
Controls — lens radius, dot pitch, focus depth

### Dot Burial

A snowfield is printed in dots that sink into the paper as a dusk ink floods across. The snow grain shrinks to fine specks, leaving a plain page with only the nearest footprints still printed.

*imagined · landscape · transition*<br>
Suggested methods — particles, displacement, color<br>
Controls — grain size, sink rate, ink depth

### Ocean Dot Swell

A sea of dots rises and falls like a printed swell, each dot growing as a wave crest passes beneath it. The next wave returns on the beat and shrinks the dots back to paper in its trough.

*imagined · landscape · loop*<br>
Suggested methods — displacement, procedural, color<br>
Controls — wave height, dot spacing, tide period

### Misprint Ghost

A second color plate lands a few millimeters off the first. Where the two dot screens overlap, a muddy third color appears, and a faint ghost of the mismatched plate lingers beside the outline.

*inferred · object · once*<br>
Suggested methods — masking, color, decals<br>
Controls — plate offset, ghost tint, ink spread

## Sound Word Bursts

Sound words that burst out of impacts, stretch around frames and take shapes that match the noise they make.

### Thwack Bloom

The word THWACK blooms outward from a punch, its letters flaring from the impact point. Jagged edges pulse once, then the word freezes and sheds small splinters that settle beneath it.

*designed · screen · once*<br>
Suggested methods — typography, particles, displacement<br>
Controls — word scale, burst count, settle time

### Word Chipped from Brick

A sound word is struck into a brick wall, each letter chipped out and left as a dark outline. Chalk dust puffs from every chipped stroke until the lettering is finished and the wall is still.

*designed · scene · once*<br>
Suggested methods — fracture, decals, texture<br>
Controls — chip depth, letter width, dust puff

### Wobbly Sound Word

A sound word jitters in place, bending each stroke a little further on every beat. Its outline softens into a loud smear, then snaps back to sharp letters before the next wobble starts.

*designed · screen · loop*<br>
Suggested methods — typography, distortion, animation<br>
Controls — wobble rate, stroke bend, blur amount

### Sound Words Grow from Leaves

Sound words sprout from a bare tree as the wind strikes it, unfolding like leaves on the branches. Each word loosens a petal of ink that drifts away and reveals the next word growing underneath.

*imagined · landscape · sustained*<br>
Suggested methods — growth, typography, instancing<br>
Controls — leaf count, word length, bloom rate

### Stamp Rebound

A rubber stamp of a sound word lands on a page and bounces up, leaving an inked outline. Ink soaks into the paper grain in a ring, and the stamp lifts away in one quick rebound.

*observed · object · once*<br>
Suggested methods — typography, texture, displacement<br>
Controls — stamp force, ink spread, rebound speed

### Caption Drop Impact

A caption falls onto a figure's shoulder and each letter bounces once against the shadow below it. The bounces shorten and the letters press together until the word settles into a single heavy line.

*designed · body · reactive*<br>
Suggested methods — typography, compositing, shadows<br>
Controls — drop height, bounce count, letter spacing

### Orbiting Sound Words

Sound words orbit a glowing planet, each one tilting its letters as it passes the dark edge. Once per orbit the words merge into one enormous syllable that spans the horizon before splitting apart again.

*imagined · planetary · loop*<br>
Suggested methods — typography, trails, instancing<br>
Controls — word count, orbit speed, letter tilt

### Word Unspelling Backward

After the impact fades, a sound word unspells itself backward letter by letter. Each reversed letter becomes a small hollow ring that hangs over the original spot until the word is gone.

*imagined · screen · transition*<br>
Suggested methods — typography, time, feedback<br>
Controls — reverse speed, letter ring, rebuild delay

## Broken Panel Borders

Gutters and frame lines that crack, bleed or stretch when a figure or an effect pushes through them.

### Frame Cracked by Fist

A punch lands on a panel and the black border splits along a jagged line. Each piece of frame slides slightly off its neighbor, and the picture inside spills through the gap.

*designed · screen · once*<br>
Suggested methods — masking, fracture, compositing<br>
Controls — crack count, frame gap, shard drift

### Hero Leaps the Gutter

A figure jumps the white gutter between two panels, with legs crossing the border into the next frame. The gutter bends under the landing foot and springs straight again once the figure is standing.

*designed · scene · transition*<br>
Suggested methods — masking, compositing, depth<br>
Controls — leap height, gutter width, frame overlap

### Border Bleeding Inward

Ink from the outer border seeps inward one dark tendril at a time. Where the tendrils meet the picture, they turn the inner art into a rough line drawing that keeps growing.

*imagined · screen · sustained*<br>
Suggested methods — masking, noise, color<br>
Controls — bleed rate, edge wobble, ink tint

### Panel Stack Tumble

A stack of rectangular panels tips over like dominoes, each one landing with its border slightly off true. The pictures inside keep their own perspective as the frames fall past the camera.

*designed · object · once*<br>
Suggested methods — geometry, motion, depth<br>
Controls — tilt angle, stack gap, tumble speed

### Torn Frame Reveal

A tear runs along the edge of a panel and pulls the frame away to show blank paper beneath. The torn fibers stay visible at the seam as the picture behind the frame slides into place.

*designed · screen · transition*<br>
Suggested methods — masking, displacement, texture<br>
Controls — tear length, paper fiber, reveal speed

### Border Pulled Taut

A wide horizon line stretches like rubber under a sudden pull from inside the frame. When the pull ends the line snaps back and shivers, leaving the scene cut into two uneven halves.

*imagined · landscape · reactive*<br>
Suggested methods — geometry, distortion, displacement<br>
Controls — pull strength, rubber give, snap speed

### Hand-Drawn Border Wobble

A hand-drawn border wavers with each breath of the artist, its corners drifting a few millimeters in and out. The wobble slows as the next panel begins and holds steady at the new edge.

*inferred · object · loop*<br>
Suggested methods — geometry, noise, motion<br>
Controls — breath rate, edge jitter, corner drift

### Nested Frames to the Stars

Panels fold inside one another like nested frames that stretch toward a distant star. Each frame holds the one before it, and the outer edge carries the whole picture away into the dark.

*imagined · cosmic · loop*<br>
Suggested methods — geometry, depth, instancing<br>
Controls — frame count, fold angle, zoom rate

## Speech Balloon Pops

Speech balloons that swell, pop and scatter their letters when a voice grows too loud for its outline.

### Balloon Scrap Burst

A speech balloon swells with its own words until the outline snaps and bursts into a ring of paper scraps. The letters fall as tiny confetti and leave a clean, empty tail behind.

*designed · object · once*<br>
Suggested methods — particles, masking, displacement<br>
Controls — swell size, burst count, scrap drift

### Tail Stretch Snap

A speech tail stretches from a shouting mouth toward a listener far across the room. When the voice stops, the tail snaps back into the balloon and leaves a few curled ribbons drifting down.

*designed · body · reactive*<br>
Suggested methods — ribbons, displacement, motion<br>
Controls — tail length, snap speed, curl count

### Balloon Chain Pop

A chain of speech balloons pops in sequence across a crowded room, each burst setting off the next. Their paper scraps drift down together and form a slow snowfall over the tables.

*designed · scene · sustained*<br>
Suggested methods — sprites, particles, lighting<br>
Controls — balloon count, pop gap, snow density

### Whisper Balloon Dissolve

A whisper balloon with dashed edges fades into the page as the speaker turns away. Its outline breaks into dots that drift off until only a thin dashed trace remains on the paper.

*observed · object · transition*<br>
Suggested methods — color, masking, noise<br>
Controls — edge fade, dot spread, ink loss

### Shout Balloon Overflow

A shouted line stretches past the edge of its balloon and pushes the outline outward, letter by letter. When the volume drops the outline draws back, and the overflowing letters are trimmed away.

*designed · screen · reactive*<br>
Suggested methods — typography, displacement, masking<br>
Controls — letter overflow, edge stretch, shout volume

### Balloon Eaten by Light

A bright exclamation burns through a speech balloon and turns its paper outline into glowing motes. The motes curl upward and gather again as a larger balloon above the speaker's head.

*imagined · scene · transition*<br>
Suggested methods — lighting, fields, particles<br>
Controls — light intensity, absorb rate, motes lift

### Pop Bubble Shell

A tiny soap-bubble speech balloon holds a miniature conversation that turns inside its clear skin. When the bubble pops, its air draws a thin ring of smoke inward toward the sealed letters.

*imagined · micro · once*<br>
Suggested methods — fluids, volumes, geometry<br>
Controls — shell thickness, pop speed, inner void

### Balloon Choir Orbit

Speech balloons circle a glowing word as thousands of voices chant together. Every pulse of the word bursts a few balloons into light, and fresh ones bloom in their place.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, trails<br>
Controls — balloon count, orbit radius, pulse period

## Crackle Energy Dots

Crackling dots that hop between outlines, gather into charge and release it in a single flash.

### Dot Crackle Ring

A ring of bright dots crackles around a raised fist, each dot hopping to the next with a small spark. The ring gathers charge over several beats before flashing outward in a single burst.

*designed · object · loop*<br>
Suggested methods — particles, lighting, trails<br>
Controls — ring radius, dot count, crackle rate

### Static Dot Cling

Static dots cling to the edge of a metal rod and scatter light as they flicker. When the rod is touched, the dots leap off in one wave and fall away from the tip.

*observed · object · sustained*<br>
Suggested methods — particles, lighting, noise<br>
Controls — dot density, static hold, flicker rate

### Dotted Current Path

A thin river of dots runs along a wire where a current arcs between two poles. Dots hop across each gap and leave short streaks that fade within seconds.

*observed · scene · sustained*<br>
Suggested methods — fields, particles, trails<br>
Controls — path length, spark gap, drift speed

### Energy Dot Flood

A flood of glowing dots pours across an empty plain and covers every surface in tiny bright specks. The flood thins toward the far horizon and leaves a dark line of untouched ground.

*designed · landscape · sustained*<br>
Suggested methods — particles, fields, color<br>
Controls — flood depth, dot size, wash speed

### Crackle Shield Edge

A shield of crackling dots forms around a raised arm and deflects incoming specks. Where a dot strikes the shield it breaks into smaller crackles that fly back out in an arc.

*designed · body · reactive*<br>
Suggested methods — particles, distortion, lighting<br>
Controls — shield radius, crack rate, spark depth

### Dot Cloud Reversal

A cloud of energy dots gathers into a glowing point at the center of the page, then drains back to the edges. Every dot retraces its path in reverse, so the burst ends exactly where it began.

*imagined · abstract · transition*<br>
Suggested methods — particles, feedback, time<br>
Controls — reverse rate, cloud density, hold time

### Crackle Inside a Pearl

Crackling dots run in loops inside a translucent pearl and leave a bright tail as they bounce off its shell. Their glow pulses through the surface and lights the pearl from within.

*imagined · micro · loop*<br>
Suggested methods — particles, volumes, refraction<br>
Controls — pearl radius, dot speed, shell glow

### Spark Quilt Grid

Each cell of a flat grid holds one crackling dot, and the dots flash in a wave that crosses the field. Every flash hands a spark to its nearest neighbor, building a bright lattice that never repeats.

*imagined · abstract · sustained*<br>
Suggested methods — instancing, color, procedural<br>
Controls — cell count, grid pulse, spark jitter

## Ink Motion Lines

Speed marks and tapered strokes that show action on a still page and then fade into the scene.

### Tapered Ink Strokes

Tapered ink strokes sit beside a moving hand, each thick at its start and needle-thin at its end. The strokes stay in place as the hand moves on, then fade in order from the oldest.

*designed · object · sustained*<br>
Suggested methods — ribbons, motion, color<br>
Controls — stroke taper, stroke count, fade order

### Radial Burst Lines

Straight lines radiate from a punch point like the spokes of a wheel. The spokes draw outward over three frames, then thin into hairlines and vanish from the page.

*designed · scene · once*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — line count, burst radius, line taper

### Delayed Ink Lines

A dancer's motion lines show where she was three beats ago, not where she is now. The lines hang in the air and step forward one at a time to meet her.

*imagined · body · loop*<br>
Suggested methods — ribbons, trails, time<br>
Controls — delay frames, line spacing, fade rate

### Wind Ink Comb

Long ink strokes comb through a field of grass in the direction of the wind. The strokes bend around each stalk and stay behind after the grass has straightened again.

*observed · landscape · sustained*<br>
Suggested methods — ribbons, fields, distortion<br>
Controls — comb spacing, gust speed, line curve

### Vertical Drop Lines

Short vertical lines mark a heavy object falling toward a page. They tighten as the object accelerates, then flatten into a single dark bar at the moment of impact.

*designed · object · reactive*<br>
Suggested methods — motion, masking, geometry<br>
Controls — drop height, line gap, landing shake

### Shadow Stripe Smear

A runner's shadow becomes a wedge of parallel dark stripes across the pavement. The stripes wobble with each step and blur wherever the runner's feet land.

*inferred · scene · loop*<br>
Suggested methods — shadows, motion, masking<br>
Controls — stripe width, shadow lag, blur depth

### Impossible Line Lattice

A lattice of motion lines spreads across the night sky, each line marking an orbit it has not yet traced. Every line stretches forward until it meets its neighbor and locks into a grid.

*imagined · cosmic · sustained*<br>
Suggested methods — ribbons, geometry, instancing<br>
Controls — lattice density, line length, pulse rate

### Ink Lines That Bend Time

Motion lines loop back on themselves and show one gesture repeated in a folded ribbon. As the ribbon straightens, the repeated gestures line up into a single frozen moment.

*imagined · screen · transition*<br>
Suggested methods — time, trails, feedback<br>
Controls — bend rate, ghost count, hold time

## Splash Page Reveals

Full-page pictures that fill the frame, then open detail by detail for a dramatic pause.

### Splash Frame Expansion

A small panel grows until one hero picture fills the whole page. The edges of the old panel slide outward and vanish as the new scene takes over the full frame.

*designed · screen · transition*<br>
Suggested methods — masking, depth, lighting<br>
Controls — fill speed, panel width, glow spread

### Rim-Lit Splash

A full page lights up along the rim of a figure's silhouette in one dramatic stroke. The rest of the page stays dark until the outline fills with color and the shape becomes a figure.

*designed · scene · once*<br>
Suggested methods — lighting, shadows, color<br>
Controls — rim width, light angle, glow length

### Detail Peel Inset

Small inset details lift off a splash page as the reader's cursor passes over them. Each inset floats above the picture and casts its own shadow until it settles back down.

*designed · screen · reactive*<br>
Suggested methods — masking, depth, motion<br>
Controls — peel depth, detail count, lift speed

### Cathedral Sky Splash

A full-page landscape stretches so high that its clouds become a cathedral ceiling. Light beams pour through the cloud gaps and fall across the reader's view of the valley.

*imagined · landscape · sustained*<br>
Suggested methods — depth, scattering, lighting<br>
Controls — ceiling height, glow density, beam count

### Sunset Splash Page

A full-page sunset fills the frame with one gradient of orange and violet. Thin cloud bands stretch across the scene and flatten into dark strips near the horizon.

*observed · landscape · sustained*<br>
Suggested methods — lighting, color, scattering<br>
Controls — sun angle, horizon tint, cloud band

### Hero at the Edge

A figure stands at the edge of a splash page with one foot cut off by the frame. The cut edge folds outward and shows ground beyond the page margin, as if the picture continues past the paper.

*designed · body · once*<br>
Suggested methods — compositing, depth, masking<br>
Controls — stance width, edge crop, ground fold

### Page as Window

The whole page becomes a window onto a planet, and the reader slides their view across its curved surface. The page edges fall away while the planet keeps turning beneath the frame.

*imagined · planetary · loop*<br>
Suggested methods — camera, depth, feedback<br>
Controls — window size, view shift, slide rate

### Splash Pane Fall

A splash page breaks into rectangular panes that fall away in layers and reveal the next full-page scene. Each pane lands on the one below at a slightly different angle.

*designed · scene · transition*<br>
Suggested methods — fracture, particles, compositing<br>
Controls — shard count, fall speed, pane depth

## Page Turn Reveals

Page corners that lift, curl and flip to reveal the next scene with shadows sliding across the turn.

### Corner Lift Curl

A page corner lifts and curls over, showing the bright reverse face beneath. The curl widens as the reader turns the page and flattens once the new page lies open.

*observed · object · transition*<br>
Suggested methods — masking, depth, displacement<br>
Controls — peel radius, shadow gap, paper bow

### Page Flip Stack

A stack of thin pages flips one at a time, each sheet sliding over the last. The shadow of every flipped page falls onto the next in a shrinking fan.

*observed · object · once*<br>
Suggested methods — geometry, depth, shadows<br>
Controls — sheet count, fan angle, flip speed

### Turn Reveals Hidden Panel

A page turn exposes a secret panel tucked behind the old one. The turning page cuts across the reveal, and the hidden image widens from its edge as the turn completes.

*designed · screen · transition*<br>
Suggested methods — masking, compositing, time<br>
Controls — reveal width, turn angle, hidden depth

### Paper Ghost Through Page

Thin paper lets the printed image on the page below bleed through faintly. The ghost sharpens as the top page lifts and fades again once it lies flat.

*inferred · object · sustained*<br>
Suggested methods — refraction, scattering, color<br>
Controls — ghost opacity, fiber spread, bleed depth

### Turn Wind Gust

A quick turn blows a gust across the page, lifting loose dust and bending nearby paper edges. The gust passes and the sheets settle back into order one by one.

*designed · scene · reactive*<br>
Suggested methods — fields, particles, displacement<br>
Controls — wind strength, sheet speed, dust count

### Accordion Page Reveal

A page folds into a long accordion that opens with each turn and collapses again. Every fold reveals one more row of the next scene until the whole picture is visible.

*imagined · object · loop*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold count, fold width, loop rate

### Backward Page Return

Turning a page backward pulls the last scene back onto the stack. The previous page reappears one panel at a time, reversing its own reveal.

*imagined · screen · reactive*<br>
Suggested methods — time, feedback, compositing<br>
Controls — rewind speed, page hold, ghost depth

### Endless Page Stack

The camera drifts through an endless stack of pages, each one turning as the camera passes it. The stack has no end, and every turned page shows a new scene inside the same frame.

*imagined · abstract · sustained*<br>
Suggested methods — instancing, depth, camera<br>
Controls — page spacing, stack height, camera drift
