[All domains](../README.md) · [Source data](../domains/checkout.json) · [Contribution guide](../../CONTRIBUTING.md)

# Online Shopping and Checkout

Buying online becomes a sequence of visible moments, from an item flying into a basket to a parcel opening and a tracked route ending at a door.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Add to Cart Flights](#add-to-cart-flights)
- [Cart Badge Bumps](#cart-badge-bumps)
- [Payment Success Checkmarks](#payment-success-checkmarks)
- [Order Tracking Maps](#order-tracking-maps)
- [Package Unboxing Reveals](#package-unboxing-reveals)
- [Sale Countdowns](#sale-countdowns)
- [Imagined Shopping Interfaces](#imagined-shopping-interfaces)
- [Checkout Step Stitching](#checkout-step-stitching)

## Add to Cart Flights

Send a picked item along a curved path into a waiting basket, with the basket answering each landing in a visible way.

### Thumbnail Arc

A product thumbnail lifts from its grid tile and follows a curved path. It shrinks as it passes over the header and vanishes into the cart icon.

*designed · screen · once*<br>
Suggested methods — motion, trails, depth<br>
Controls — arc height, shrink ratio, landing speed

### Basket Bounce Spring

The cart icon squashes sharply when an item lands inside it. A spring-like overshoot rebounds and then settles into its resting size.

*designed · screen · once*<br>
Suggested methods — animation, motion, distortion<br>
Controls — spring stiffness, squash depth, settle time

### Stacked Items Fly

Several thumbnails leave the same button in a staggered line. Each one curves toward the basket and crosses the path of the one before it.

*designed · screen · sustained*<br>
Suggested methods — particles, trails, instancing<br>
Controls — stack count, launch gap, arc spread

### Shelf Ghost Trail

A translucent copy of an item leaves a fading trail as it slides across the shelf. The trail narrows to a point at the cart and the copy dissolves.

*designed · screen · transition*<br>
Suggested methods — trails, refraction, masking<br>
Controls — ghost count, fade length, blur amount

### Weightless Pick

A small item rises out of a shelf and hangs in midair for a moment. Then it begins to fall upward toward a basket hovering above the counter.

*imagined · object · once*<br>
Suggested methods — volumes, motion, time<br>
Controls — lift height, float time, fall rate

### Basket Reaches Back

As a product approaches, the cart icon stretches toward it like a magnet. Once the item is caught, the icon snaps back and pulls a faint wake behind it.

*imagined · screen · reactive*<br>
Suggested methods — fields, distortion, feedback<br>
Controls — reach radius, pull strength, return delay

### Pocket Gravity Well

A shopping list folds into a pocket of bent space that tugs nearby thumbnails inward. Each item that falls in throws a bright ring across the screen.

*imagined · abstract · reactive*<br>
Suggested methods — fields, depth, lighting<br>
Controls — well depth, gravity range, ripple count

### Pennant Line

A row of tiny flags streams from the button to the cart on a steady rhythm. Each flag folds down as it lands and rises again for the next item.

*designed · screen · loop*<br>
Suggested methods — ribbons, motion, animation<br>
Controls — pennant count, wave speed, trail length

## Cart Badge Bumps

Animate the small count on a cart icon so each change reads clearly, from a single bump to a crowd of rising numbers.

### Single Digit Bump

The count on a cart badge jumps upward when a new item is added. It swells slightly, flashes a warm tint and settles back into its circle.

*designed · object · once*<br>
Suggested methods — animation, motion, color<br>
Controls — bump height, bump scale, fade time

### Odometer Roll

When the count climbs past nine, each digit rolls upward inside its slot. The tens digit slides up as the ones digit wraps back to zero.

*designed · object · transition*<br>
Suggested methods — animation, masking, depth<br>
Controls — roll height, digit count, roll speed

### Badge Shockwave

A thin ring ripples outward from the cart badge when an item is added. The ring fades as it grows larger than the icon it came from.

*designed · object · once*<br>
Suggested methods — distortion, fields, color<br>
Controls — ring width, ring speed, ring fade

### Removal Seam

When an item is removed, the badge shrinks and a hairline seam opens across it. The two halves slide back together and leave a faint line that fades quickly.

*designed · object · once*<br>
Suggested methods — geometry, motion, animation<br>
Controls — shrink ratio, seam width, knit time

### Stacked Count Crowd

A badge with a large count sprouts a crowd of tiny copies of its number. Each copy jostles its neighbors until the crowd folds back into a single digit.

*imagined · object · reactive*<br>
Suggested methods — instancing, motion, depth<br>
Controls — crowd size, spread radius, jostle speed

### Badge Memory Echo

Each count change leaves a faint echo of earlier numbers hanging behind the badge. Older echoes drift upward and vanish one by one as the count keeps changing.

*imagined · object · reactive*<br>
Suggested methods — feedback, trails, time<br>
Controls — echo count, echo delay, echo fade

### Zero Tunnel

When the badge reaches zero, it becomes a dark ring that pulls the icon into a tunnel. The tunnel glows at the far end and spits the icon back out as an empty cart.

*imagined · object · transition*<br>
Suggested methods — depth, distortion, lighting<br>
Controls — tunnel depth, pull speed, exit glow

### Glass Count

A cart count is set in thick glass letters, and a band of light slides across them on a steady loop. Each pass bends the digits slightly so the number looks alive while it waits.

*designed · screen · loop*<br>
Suggested methods — refraction, lighting, typography<br>
Controls — glass thickness, light sweep, sweep period

## Payment Success Checkmarks

Draw the confirmation of a completed payment as a checkmark that forms, pulses and hands off to the next step of the order.

### Ink Check Draw

A checkmark is drawn stroke by stroke inside a green circle. The tip of the stroke leaves a bright spot that fades as the mark completes.

*designed · object · once*<br>
Suggested methods — animation, masking, lighting<br>
Controls — stroke length, draw speed, stroke width

### Ring Closes First

A ring draws itself around the button until only a small gap remains. The gap closes last, and the checkmark appears inside the completed loop.

*designed · object · once*<br>
Suggested methods — animation, geometry, masking<br>
Controls — ring speed, gap angle, check delay

### Paid Stamp Press

A rubber stamp presses down on the receipt and leaves a crisp mark. The ink edges spread slightly into the paper before the stamp lifts away.

*designed · object · once*<br>
Suggested methods — decals, displacement, lighting<br>
Controls — press depth, ink spread, stamp size

### Receipt Flake Burst

A checkmark appears above the receipt and tiny paper flakes burst outward. The flakes fall slowly and catch the light as they drift down.

*designed · scene · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — piece count, launch height, fall time

### Green Glow Settles

When payment clears, a soft green glow expands from the button and fills the frame. The glow thins into a border that holds the checkmark at its center.

*designed · screen · transition*<br>
Suggested methods — lighting, color, depth<br>
Controls — glow radius, settle time, edge softness

### Sealed Tick

A tick is stamped onto the receipt a fraction of a second before the card is charged. When the charge finally lands, the tick pulses once and is sealed in place.

*imagined · object · once*<br>
Suggested methods — time, fields, lighting<br>
Controls — seal delay, tick rate, glow depth

### Order Tick Glow

A checkmark is written by a bright pen that leaves a trail of drifting sparks. The sparks hang in the air for a moment before fading into the shape of the mark.

*imagined · abstract · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — ink speed, trail life, spark count

### Checkmark Tessellation

A grid of tiny checkmarks spreads across a dark panel and each one flips to face the viewer in turn. Together the flips form a shimmering wave that repeats until the panel closes.

*imagined · abstract · loop*<br>
Suggested methods — instancing, geometry, depth<br>
Controls — tile count, flip rate, tile depth

## Order Tracking Maps

Show a parcel moving along a route on a map, with the progress line, stops and arrival marker carrying the journey.

### Parcel Route Trace

A dashed route draws itself across a simplified map from the warehouse to the door. The line pulses once at each stop it passes.

*designed · landscape · once*<br>
Suggested methods — animation, trails, geometry<br>
Controls — route length, draw speed, dash gap

### Courier Dot Glide

A small marker glides along a winding street on the map and leaves a soft fading trail. The trail brightens at corners and dims along straight blocks.

*designed · landscape · sustained*<br>
Suggested methods — motion, trails, lighting<br>
Controls — dot speed, trail length, pulse rate

### Stop Ring Pulses

Each delivery stop on the map is marked with a ring that expands and fades. Rings at completed stops stop pulsing and hold a steady green.

*designed · landscape · loop*<br>
Suggested methods — animation, fields, color<br>
Controls — ring count, pulse period, ring size

### Arrival Pin Drop

A destination pin falls onto the map and bounces twice above its own shadow. The shadow tightens as the pin comes to rest.

*designed · object · once*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — drop height, bounce count, shadow size

### Hills in the Route

The flat map rises gently in relief as the route climbs a hill. Contour lines bow outward and flatten again on the far side.

*designed · landscape · sustained*<br>
Suggested methods — depth, geometry, displacement<br>
Controls — elevation scale, contour gap, lift speed

### Parcel Beneath the Street

The street map peels back to show a small parcel travelling through a transparent layer below it. The parcel surfaces at the door and the street folds flat again.

*imagined · landscape · transition*<br>
Suggested methods — depth, refraction, masking<br>
Controls — street depth, peel speed, parcel size

### Route Through Time

Scrubbing the timeline replays the courier's route backwards through the city. Every past stop lights up in turn and fades as the scrub moves on.

*imagined · landscape · reactive*<br>
Suggested methods — time, trails, feedback<br>
Controls — speed factor, lag window, echo count

### Map Folds Into Box

A full city map folds itself into a small cardboard box along neat creases. The last fold seals the route inside as a single label on the lid.

*imagined · object · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — fold count, box size, crease depth

## Package Unboxing Reveals

Open a parcel in stages so tape, lid, tissue and the item inside each arrive as a separate and legible reveal.

### Tape Peel Line

A strip of tape lifts from a box lid and tears away along its length. The seam under it opens into a clean dark line.

*designed · object · once*<br>
Suggested methods — fracture, masking, motion<br>
Controls — tape length, peel speed, tear width

### Lid Slides Open

The lid of a box slides partway out and tilts upward on a hinge. A warm light spills from the gap and a long shadow stretches across the table.

*designed · object · once*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — slide distance, lift angle, shadow depth

### Gift Tissue Bloom

Sheets of tissue paper rise out of the box and unfold one layer at a time. Each sheet catches the light and drifts down to rest beside the box.

*designed · object · sustained*<br>
Suggested methods — ribbons, displacement, fields<br>
Controls — fold count, unfold speed, fabric lift

### Product Rises Into View

The item inside the box lifts out on a soft cushion of light and turns to face the viewer. A faint halo traces its outline before fading.

*designed · object · once*<br>
Suggested methods — animation, depth, shadows<br>
Controls — rise height, turn angle, halo width

### Bubble Wrap Pops

Each bubble on a wrap sheet presses in as a finger moves over it, then pops with a small bright flash. The popped spots leave a row of flattened dimples.

*designed · object · reactive*<br>
Suggested methods — displacement, particles, lighting<br>
Controls — bubble count, pop delay, glint size

### Sealed Box Breathes

A closed box slowly swells and sinks as if something inside is breathing. A thin seam of light glows along the lid edge on each inhale.

*imagined · object · loop*<br>
Suggested methods — displacement, lighting, time<br>
Controls — breath depth, breath period, glow width

### Contents Fold Home

Packed items fold back into a closed box as the lid lowers, each one returning to its slot. Every piece leaves a faint outline in the air, and the outlines fade as the lid seals.

*imagined · object · transition*<br>
Suggested methods — geometry, feedback, motion<br>
Controls — layer count, unfold angle, rewind speed

### Box Opens Into a Room

A small box opens and its walls unfold outward into a furnished room the size of a studio. The product sits at the center of the room with a rug laid around it.

*imagined · scene · once*<br>
Suggested methods — depth, geometry, compositing<br>
Controls — room scale, wall count, doorway width

## Sale Countdowns

Present a limited-time offer as a countdown whose digits, colors and motion tighten as the end approaches.

### Countdown Flap Digits

Each digit of a sale timer flips down into the next number with a soft shadow. The flip repeats every second and pauses briefly at each change.

*designed · screen · loop*<br>
Suggested methods — animation, masking, depth<br>
Controls — flip speed, panel gap, digit size

### Urgency Pulse Ring

A thin ring around the timer pulses faster as the sale nears its end. Its color shifts from calm blue toward a warm red over the last minutes.

*designed · screen · loop*<br>
Suggested methods — fields, color, animation<br>
Controls — ring width, pulse rate, ring count

### Progress Drain

A bar of color drains slowly from the timer like a tide going out. A thin wave sloshes across the surface at each second.

*designed · screen · sustained*<br>
Suggested methods — fluids, masking, color<br>
Controls — drain rate, wave height, tint depth

### Final Ten Seconds

Once ten seconds remain, the digits grow and push toward the viewer. Each second lands with a short bright glow and a sharp return to rest.

*designed · screen · reactive*<br>
Suggested methods — depth, motion, lighting<br>
Controls — zoom scale, glow radius, beat length

### Sale Ends Sweep

When the timer hits zero, a bright band sweeps across the banner from left to right. Behind it the prices lose their red tint and settle into a plain final state.

*designed · screen · transition*<br>
Suggested methods — masking, motion, color<br>
Controls — sweep speed, edge width, fade color

### Time Stretches Thin

As the timer nears zero, its digits stretch into long smeared streaks that trail behind each change. The streaks snap back into sharp numbers once a new minute begins.

*imagined · screen · reactive*<br>
Suggested methods — time, distortion, trails<br>
Controls — stretch factor, lag window, tail length

### Countdown Under Water

The sale timer sits beneath a rippling surface, and its digits bend with every wave. Caustic light patterns dance across the numbers and shift in step with the seconds.

*imagined · abstract · sustained*<br>
Suggested methods — fluids, refraction, lighting<br>
Controls — water depth, ripple scale, caustic speed

### Clock Made of Sparks

Each second of the timer is a cloud of sparks that drifts apart and reforms into the next digit. A faint trail of unused sparks lingers at the edge of the frame.

*imagined · abstract · loop*<br>
Suggested methods — particles, trails, feedback<br>
Controls — spark count, drift speed, reform time

## Imagined Shopping Interfaces

Lay out shopping interfaces that bend the usual rules of storefronts, shelves and aisles into forms that still read clearly.

### Shelves Fold Like Paper

A stacked grid of products folds down like a paper accordion to reveal a single item. The rest of the shelves tuck neatly behind it as the folds close.

*imagined · screen · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold count, shelf spacing, crease speed

### Aisle as a Spiral

A store aisle winds into a slow spiral with products placed evenly along the curve. Scrolling pulls the shelves inward so the nearest item grows and sharpens.

*imagined · screen · sustained*<br>
Suggested methods — geometry, depth, motion<br>
Controls — spiral turns, item spacing, drift speed

### Mirror Catalog

A product catalog page is set on glass that reflects the viewer's own cursor. Tilting the screen bends the item photos and moves glints across their surfaces.

*imagined · screen · reactive*<br>
Suggested methods — reflection, refraction, lighting<br>
Controls — mirror tilt, glass curve, glint count

### Products Orbit a Cart

Items circle a central cart like small moons while their labels stay upright. A chosen item breaks from the orbit and slides down into the cart.

*imagined · screen · loop*<br>
Suggested methods — motion, depth, trails<br>
Controls — orbit radius, orbit speed, moon count

### Wish List Tide

Saved items rise and fall with a slow tide across a dark surface. A wave pushes one item to the top edge of the screen where it lights up and settles.

*imagined · abstract · sustained*<br>
Suggested methods — fluids, displacement, lighting<br>
Controls — tide height, wave period, foam size

### Storefront Breathing Window

A shop window glows and dims in a slow cycle as if it were breathing. Each brightening lifts the price tags a little closer to the glass.

*imagined · scene · loop*<br>
Suggested methods — distortion, lighting, time<br>
Controls — breath depth, glow width, cycle period

### Swatch Shifts in Hand

A fabric swatch held near the screen takes on different colors depending on the viewer's pose. Each movement of the hand reveals another shade in a soft gradient.

*imagined · body · reactive*<br>
Suggested methods — color, fields, texture<br>
Controls — shade count, hold time, shift width

### Recommended Thread

Suggested items connect to the product being viewed through a fine thread of light. Pulling on the product draws the thread taut and the suggestions slide into line.

*designed · screen · transition*<br>
Suggested methods — ribbons, trails, motion<br>
Controls — thread count, pull speed, knot spacing

## Checkout Step Stitching

Join the steps of a checkout into one continuous path so that each stage visibly hands its content to the next.

### Stepper Thread

A thin line connects the numbered steps of a checkout as a bright pulse moves along it. Each completed node turns solid as the pulse passes through.

*designed · screen · sustained*<br>
Suggested methods — trails, motion, geometry<br>
Controls — node spacing, thread width, pulse speed

### Address Form Folds

The address form folds away as a panel and the shipping choices slide in from behind it. The earlier panel stays visible as a small tab at the top.

*designed · screen · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — panel count, fold depth, slide speed

### Card Field Lock

A small padlock slides shut over a card number field and gives a brief glint. The field outline turns solid as the lock clicks into place.

*designed · object · once*<br>
Suggested methods — animation, lighting, motion<br>
Controls — lock travel, click scale, glint width

### Total Recounts

When a discount is applied, the order total counts down digit by digit to the new price. The old price strikes through and fades behind it.

*designed · screen · once*<br>
Suggested methods — typography, animation, motion<br>
Controls — count steps, digit speed, settle time

### Basket Weighs In

Each added item makes the basket sink a little deeper on an invisible scale. The scale wobbles and settles while a faint ring marks each sinking step.

*imagined · object · reactive*<br>
Suggested methods — fields, animation, depth<br>
Controls — weight gain, wobble count, settle time

### Checkout Lane Splits

A single checkout path divides into several lanes whenever the order total climbs past a set point. The lanes slowly merge again as the total drops back below it.

*imagined · screen · reactive*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — lane count, split speed, merge delay

### Receipt Rolls Itself

A long receipt unrolls from a machine and curls itself back into a neat spiral. Each line of text prints just before the paper reaches the tear edge.

*imagined · object · sustained*<br>
Suggested methods — ribbons, displacement, time<br>
Controls — roll speed, curl tightness, paper length

### Gift Wrap Ribbon Tie

A satin ribbon wraps around a box and ties itself into a bow in one smooth motion. The loose ends fall open and settle beside the box.

*designed · object · once*<br>
Suggested methods — ribbons, motion, geometry<br>
Controls — loop count, ribbon width, knot speed
