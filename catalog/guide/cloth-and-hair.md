[All domains](../README.md) · [Source data](../domains/cloth-and-hair.json) · [Contribution guide](../../CONTRIBUTING.md)

# Cloth, Hair and Soft Bodies

Fabric, hair, fur and jelly all bend, sag and rebound, and each one shows how weight, air and pressure shape a soft thing.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Wind on Cloth](#wind-on-cloth)
- [Capes and Flags](#capes-and-flags)
- [Wet Hair](#wet-hair)
- [Fur and Coats](#fur-and-coats)
- [Wobbling Jelly](#wobbling-jelly)
- [Inflatable Bodies](#inflatable-bodies)
- [Curtains and Ribbons](#curtains-and-ribbons)
- [Squishing Soft Bodies](#squishing-soft-bodies)

## Wind on Cloth

Let a gust travel across fabric and show how weight, weave and pinned edges decide what the wind can shape.

### Sheet on the Line

A bedsheet pegged at two corners bellies out when a gust hits. Its hem snaps back into a sagging curve while the light slides across each new fold.

*observed · object · sustained*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — gust speed, hem weight, fold count

### Rolling Wave Through Linen

A gust rolls down a linen tablecloth in one long swell. Each ridge darkens as it passes, and the cloth settles flat behind the moving wave.

*observed · object · once*<br>
Suggested methods — displacement, time, shadows<br>
Controls — wave length, ripple speed, weave tightness

### Silk Against the Lamp

A silk scarf catches the light and drifts inside the warm pool of a lamp. When a window opens, its sheen flares and the scarf lifts toward the glass.

*observed · object · reactive*<br>
Suggested methods — refraction, lighting, texture<br>
Controls — lamp distance, silk sheen, draft force

### Corner Pinned Flapping

A square of canvas flaps from one pinned corner and folds over itself with each beat. Its shadow ripples across the floor in the same rhythm as the cloth.

*observed · object · loop*<br>
Suggested methods — displacement, shadows, animation<br>
Controls — pin count, wind period, corner stiffness

### Cloth That Reads the Wind

Sensors in a tent wall tilt small flaps toward each incoming gust. The fabric opens exactly where the air pushes hardest and closes again the moment the pressure drops.

*designed · object · reactive*<br>
Suggested methods — sdf, displacement, fields<br>
Controls — vane spacing, fabric stiffness, gust response

### Velvet Drape Sway

A velvet curtain sways slowly as warm air rises from a radiator. Its folds lean back and forth, each one holding a dim, dense shadow before it moves on.

*observed · object · sustained*<br>
Suggested methods — displacement, lighting, texture<br>
Controls — pile weight, draft speed, fold depth

### Ripple Pulled Taut

A tight drum-skin cover on a truck bed shivers when the wind hits. As the anchors loosen, the surface moves from drumlike stillness into a slack and rippling flutter.

*designed · object · transition*<br>
Suggested methods — displacement, meshes, motion<br>
Controls — tension level, wave speed, anchor count

### Wind Under a Tarp

A tarp stretched across a valley breathes with the wind and sends its billows over the ridges. Each fold runs across miles of fabric, then folds back on itself at the far slope.

*imagined · landscape · loop*<br>
Suggested methods — meshes, displacement, fields<br>
Controls — tarp span, gust rhythm, cable slack

## Capes and Flags

Follow a flag or cape as it snaps, folds and carries the motion of its wearer or pole into the air.

### Cape in a Sprint

A runner's cape streams backward and balloons out on each stride. Its trailing edge overshoots, snaps forward and bunches up around the shoulders.

*observed · body · loop*<br>
Suggested methods — displacement, motion, shadows<br>
Controls — stride rate, cape length, billow height

### Flag on a Still Pole

A flag hangs limp against its pole until a breeze arrives. The fabric snaps open in one ripple and the stripes unroll from the hoist to the fly.

*observed · scene · reactive*<br>
Suggested methods — displacement, lighting, time<br>
Controls — pole height, breeze threshold, stripe count

### Broken Flag Fray

A flag with a torn corner flaps harder each second. The tear spreads along a weak thread until the strip splits into separate tails.

*observed · object · sustained*<br>
Suggested methods — displacement, fracture, texture<br>
Controls — tear length, wind speed, thread density

### Parade Flags Stacked

A row of parade banners rolls in sequence like a crowd doing a wave. Each one lifts a beat after its neighbor, then drops in the same order.

*observed · scene · loop*<br>
Suggested methods — instancing, displacement, color<br>
Controls — flag spacing, wind phase, color count

### Sail Over a Harbor

Sails along a harbor billow and fall together as the tide turns. Their reflections in the water stretch and shrink on the same slow rhythm.

*observed · landscape · sustained*<br>
Suggested methods — displacement, fields, reflection<br>
Controls — sail count, tide height, mast spacing

### Cape Shaped by Hands

A performer raises both hands and the cape rises between them. Lowering the arms drops the fabric into a smooth heap at the feet.

*designed · body · reactive*<br>
Suggested methods — meshes, displacement, motion<br>
Controls — hand gap, cape weight, pull speed

### Flag Wrapped Around a Gust

A wind funnel lands on a flagpole and wraps the flag around itself three times. The fabric twists into a spiral, then unwinds and pulls the pole back upright.

*imagined · object · once*<br>
Suggested methods — displacement, time, sdf<br>
Controls — gust core, wrap count, flag length

### Cape That Fills With Night

A dark cape flares at dusk and fills with blue night from the hem upward. Each fold takes the color of the sky above it until the whole garment glows like a window.

*imagined · body · transition*<br>
Suggested methods — color, volumes, fields<br>
Controls — night density, cape hem, fill rate

## Wet Hair

Trace how water changes hair, from clumping strands and dripping tips to the way it springs back when it dries.

### Wet Ponytail Drip

A wet ponytail sheds a steady string of drops from its tip. Each drop forms, stretches and falls as the strands swing back toward the shoulder.

*observed · body · sustained*<br>
Suggested methods — particles, fluids, motion<br>
Controls — strand count, drip rate, tie tightness

### Shaking Off the Surf

A swimmer shakes a head of wet hair and a fan of droplets flies off in a curve. The strands fall apart into separate clumps, then gather back into one heavy mass.

*observed · body · once*<br>
Suggested methods — particles, displacement, time<br>
Controls — head speed, spray arc, hair length

### Strands Pulled Apart by Water

A wet curl sits in a shallow bath. As water is poured over it, the strands separate, straighten and lift away from one another.

*observed · object · reactive*<br>
Suggested methods — fluids, meshes, animation<br>
Controls — lock width, stream speed, clump density

### Drying in Tangles

Wet hair dries from the scalp outward, and each strand springs up as it loses water. The dark wet color fades to light gold while the curls loosen and fluff.

*observed · body · transition*<br>
Suggested methods — texture, shadows, lighting<br>
Controls — moisture level, curl tightness, air flow

### Clump Tip Gravity

A hair model shows how wet tips pull downward at a steady pace. Each tip forms a bead that stretches, drops and leaves the next tip ready to fill.

*designed · object · loop*<br>
Suggested methods — fluids, particles, motion<br>
Controls — tip weight, fall height, drip count

### Hair in the Pool Current

Long hair drifts in a pool, bending in the current and tangling around a submerged bench. Light catches the wet strands as they unravel and drift apart.

*observed · scene · sustained*<br>
Suggested methods — fluids, ribbons, lighting<br>
Controls — current speed, lock length, surface depth

### Ink Hair Spreading

A drop of dark ink lands on a braid and the color climbs each strand like a root. The braid turns deep indigo, and every strand flares out as the ink reaches its tip.

*imagined · object · once*<br>
Suggested methods — fluids, color, geometry<br>
Controls — ink volume, hair count, flow spread

### Hair That Drinks the Sky

Fine strands grow wet from low clouds and draw sky-colored mist up each length. The hair fills, sags and sheds the mist as bright drops that fall back into the clouds.

*imagined · body · loop*<br>
Suggested methods — fluids, particles, color<br>
Controls — mist rate, strand thirst, sky tint

## Fur and Coats

Show dense coats moving with breath, weather and touch, where each hair catches light and settles back into place.

### Fur Brushed Forward

A hand brushes a cat's back and the fur lies flat in one smooth sweep. The sheen shifts as the strands swing forward, then settles slowly back.

*observed · body · once*<br>
Suggested methods — displacement, lighting, texture<br>
Controls — brush speed, hair length, sheen angle

### Breathing Coat

A fox's coat swells and shrinks with each slow breath. The shadow between the guard hairs deepens on the inhale and softens on the exhale.

*observed · body · loop*<br>
Suggested methods — displacement, motion, shadows<br>
Controls — breath rate, coat volume, fur depth

### Rain on Fur

Rain hits a long-haired dog and beads form along the topmost guard hairs. The beads run down each strand and gather in heavy drops at the tips.

*observed · body · reactive*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — rain density, coat length, drip count

### Wind-Blown Down

A field of thistle down rides a warm breeze across the grass. Each tuft tilts and shines as its fibers catch the low sun.

*observed · landscape · sustained*<br>
Suggested methods — particles, displacement, lighting<br>
Controls — wind speed, tuft count, sun angle

### Shedding Winter Coat

A thick winter coat sheds in patches during a warm spell. Clumps of underfur lift from the skin, tumble off the flank and drift to the ground.

*observed · body · transition*<br>
Suggested methods — particles, displacement, motion<br>
Controls — shed rate, patch size, coat density

### Fur Growing Back

A shaved patch of skin grows new fur in a few seconds of time-lapse. Short bristles lengthen into soft strands that thicken toward the center.

*observed · body · transition*<br>
Suggested methods — growth, texture, time<br>
Controls — growth rate, patch depth, root color

### Mane Like Static

A comb passed through a cat's mane makes each strand stand off the head. The hairs bristle outward along the comb's path and relax when the comb leaves.

*designed · object · reactive*<br>
Suggested methods — particles, displacement, fields<br>
Controls — static charge, mane spread, comb speed

### Coat of Quiet Thunder

A thunderclap rolls through a bear's fur and each strand vibrates in pitch with the sound. The whole coat stands on end for a moment, then sinks back in soft tiers that echo the rumble.

*imagined · body · reactive*<br>
Suggested methods — audio, displacement, particles<br>
Controls — thunder pitch, fur tension, strand pulse

## Wobbling Jelly

Shake, stretch and tremble gelatin-like bodies so the wobble spreads, decays and rebounds through every layer.

### Jelly Cube Jiggle

A cube of red jelly is nudged on a plate and jiggles through three smaller swings. Light bends through each swell until the surface settles into a flat shimmer.

*observed · object · once*<br>
Suggested methods — displacement, refraction, time<br>
Controls — cube size, wobble decay, sheen depth

### Ripple Through a Pudding

A spoon taps a glass of pudding and a ring of wobble spreads outward. The rings cross the surface, reflect off the rim and return toward the center.

*observed · object · reactive*<br>
Suggested methods — displacement, refraction, lighting<br>
Controls — spoon force, layer count, wave speed

### Bouncing Jelly Bean

A soft jelly bean drops onto a table and squashes flat on contact. It springs back, stretches tall and drops again on a steady loop.

*observed · object · loop*<br>
Suggested methods — animation, shadows, displacement<br>
Controls — bounce height, squash depth, rebound speed

### Slime Stretched Thin

A string of green slime is pulled slowly from a bowl. The neck narrows to a thin filament, then snaps back into a blob with a soft wobble.

*observed · object · sustained*<br>
Suggested methods — meshes, displacement, refraction<br>
Controls — pull speed, neck width, goo viscosity

### Wobble Gelatin Lake

A rippling gelatin lake sits in a glass basin under a window. Its surface wobbles in slow waves that throw the window light back in gold bands.

*observed · landscape · sustained*<br>
Suggested methods — fluids, displacement, reflection<br>
Controls — basin depth, wave count, lake tint

### Jelly Fish Shiver

A jellyfish pulses its bell in a regular loop. Each contraction squeezes the body inward, and the rim flutters as it swells back open.

*observed · body · loop*<br>
Suggested methods — displacement, refraction, motion<br>
Controls — pulse rate, bell width, tentacle drag

### Jelly Made of Stars

A galaxy-sized disc of compressed starlight trembles like a dessert. Each shudder sends a bright ripple across its arms before the light settles back in.

*imagined · cosmic · sustained*<br>
Suggested methods — refraction, displacement, lighting<br>
Controls — star count, wobble slope, halo spread

### Wobble Carried Through Time

A jelly mold is set down and its wobble arrives at each room in a delayed sequence. The tremor reaches a cup in the far corner three seconds after the jelly has come to rest.

*imagined · scene · once*<br>
Suggested methods — time, displacement, refraction<br>
Controls — lag step, jelly mass, echo count

## Inflatable Bodies

Track air filling, sagging and tugging inflatable shapes, from balloons and bounce castles to bags that stiffen under pressure.

### Balloon Knot Inflation

A balloon grows from a limp scrap of latex as air rushes into it. The skin stretches taut, reflections sharpen across the curve and the knot pops into shape.

*observed · object · once*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — fill speed, skin thickness, knot size

### Bounce Castle Breathing

A giant inflatable castle swells and deflates with the rhythm of a blower. Its walls bulge outward and fold back in while the shadow grows and shrinks on the grass.

*observed · landscape · loop*<br>
Suggested methods — meshes, displacement, shadows<br>
Controls — fan pulse, wall height, dome span

### Bag Stiffening Under Air

A flat airbag fills and its creases fill out one by one. The surface stiffens from a wrinkled sheet into a smooth, tight cushion.

*designed · object · transition*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — valve flow, bag thickness, wrinkle count

### Sagging Airship Envelope

An airship envelope loses lift and its nose drifts down toward the crowd. Panels droop along the hull and creases form in the sunlit fabric.

*observed · scene · sustained*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — gas level, envelope length, sag depth

### Balloon Crowd Bobbing

A crowd of party balloons drifts in a slow, shared loop beneath a ceiling. Each balloon rises on its own tether and pulls back down with a small bounce.

*observed · scene · loop*<br>
Suggested methods — instancing, motion, shadows<br>
Controls — balloon count, drift speed, tether length

### Inflatable Arm Tube

An inflatable arm tube swells when a wearer lifts the arm, straightening the tube and stiffening its shape. When the arm lowers, the tube folds and sags.

*designed · body · reactive*<br>
Suggested methods — meshes, displacement, motion<br>
Controls — air pressure, tube length, elbow bend

### Tire Stretched to Mercury

A rubber tire inflates into a mirror bubble of liquid metal. Its tread melts into a smooth sheen, and each filling wave reflects the room in curved strips.

*imagined · object · transition*<br>
Suggested methods — fluids, meshes, refraction<br>
Controls — pressure rate, rim curve, silver sheen

### Air That Holds a Face

A face is pressed into a thin film of breath that holds it upright. The film swells with each exhale and the features warp while staying in place.

*imagined · body · sustained*<br>
Suggested methods — meshes, displacement, refraction<br>
Controls — breath volume, skin film, face tension

## Curtains and Ribbons

Follow long strips of cloth and ribbon as they pull, drape, curl and tie themselves into the shape of their setting.

### Curtain Drawn Shut

A velvet curtain slides shut across a window in one motion. Its pleats fall into rhythmic folds as the light narrows to a thin line.

*observed · scene · once*<br>
Suggested methods — meshes, displacement, lighting<br>
Controls — rail speed, pleat depth, window width

### Ribbon Curl Under Scissors

A satin ribbon is drawn past a blade and curls into a tight spiral. The spiral tightens until the coil springs open again in a long, loose line.

*observed · object · transition*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — blade speed, ribbon width, curl tightness

### Ribbon Dance on a Gust

A dancer twirls a ribbon stick and the satin trails out in a loop. The loop tightens, opens and loops again in a steady cycle.

*observed · body · loop*<br>
Suggested methods — ribbons, displacement, motion<br>
Controls — stick length, gust period, ribbon count

### Ribbon Bow Unravels

A ribbon bow loosens when one end is pulled and its loops slide free. Each loop opens into a long strip that falls straight down.

*observed · object · reactive*<br>
Suggested methods — ribbons, animation, geometry<br>
Controls — knot tension, loop count, tug speed

### Curtain Bunching in a Corridor

A long curtain bunches along a narrow hall as a draft pushes it forward. The fabric piles against the wall in a thick band of folds.

*observed · scene · sustained*<br>
Suggested methods — meshes, displacement, depth<br>
Controls — corridor width, bunch height, draft flow

### Ribbon Tied Around a Tree

Ribbons wrap around a tree trunk as the wind pulls them. Each ribbon wraps once, then the wind pulls it free and the next one takes its place.

*designed · landscape · reactive*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — knot count, trunk girth, wind speed

### Ribbon Knot Through Glass

A knotted ribbon passes through a sheet of glass and comes out tied the same way on the other side. The knot shows as a ribbon crossing the pane in a bright, bent line.

*imagined · object · once*<br>
Suggested methods — ribbons, refraction, geometry<br>
Controls — glass thickness, knot count, ribbon length

### Curtain Folding Into Starlight

A curtain of starlight draws across the sky in folds too large to see at once. Each fold pulls a band of stars into a pleat before the drape rolls back over.

*imagined · cosmic · loop*<br>
Suggested methods — meshes, lighting, geometry<br>
Controls — fold count, star count, drape speed

## Squishing Soft Bodies

Press, pinch and bounce soft bodies so each contact deforms the shape, pushes volume into new places and rebounds with a slow, sloshing settle.

### Sponge Under a Palm

A palm presses a sponge and the cells compress into a flat dent. The dent fills slowly as the sponge rebounds to its full height.

*observed · object · once*<br>
Suggested methods — displacement, fluids, time<br>
Controls — press force, sponge density, rebound speed

### Squishy Stress Ball

A squeezed stress ball bulges between the fingers and spreads sideways. When the grip loosens, the bulge slides back into a round shape.

*observed · object · reactive*<br>
Suggested methods — displacement, shadows, lighting<br>
Controls — grip force, ball density, dimple depth

### Pinched Dough Ball

A ball of dough is pinched into a thin ridge that slowly sags. The ridge softens into a rounded lump as the crease relaxes.

*observed · object · sustained*<br>
Suggested methods — displacement, texture, fields<br>
Controls — pinch width, dough stiffness, rise rate

### Jelly Bean Pile Squish

A pile of soft candy beans bounces in a box and squashes into each other. Each bean flattens, rebounds and rolls onto the next.

*observed · scene · loop*<br>
Suggested methods — instancing, displacement, shadows<br>
Controls — bean count, drop height, settle speed

### Marshmallow Cloud Impact

A marshmallow drops onto a hot plate and flattens into a broad, sticky disc. The edges bulge outward and the surface puffs back up with a slow, damp sigh.

*observed · object · once*<br>
Suggested methods — meshes, displacement, fluids<br>
Controls — impact speed, puff size, deflation rate

### Wobbling Soft Ball Field

A field of soft spheres cushions a walker's steps. Each footfall dents a patch of spheres that bounce back in rings across the ground.

*designed · landscape · sustained*<br>
Suggested methods — displacement, fields, instancing<br>
Controls — blob spacing, stiffness level, impact rate

### Bag of Breathing Mud

A sealed mud bag swells and sinks in a breathing rhythm. Each squeeze pushes thick mud through hidden tunnels that open and close in the same beat.

*imagined · object · loop*<br>
Suggested methods — fluids, displacement, time<br>
Controls — mud viscosity, pulse rate, cavity count

### Body That Pours Itself Back

A squashed clay figure flows back into its shape when the pressure is released. Each limb pulls its clay toward the center, and the figure stands again, fully whole.

*imagined · body · reactive*<br>
Suggested methods — fluids, displacement, motion<br>
Controls — press depth, flow speed, reform time
