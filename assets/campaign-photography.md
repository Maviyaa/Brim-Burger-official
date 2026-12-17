# BRIM homepage photography

The homepage opens on the Oklahoma Onion Smash. Visitors can select a product thumbnail, use the arrow keys or swipe between products. Mouse movement shifts the product, floating ingredients and a soft light independently. Hovering over a burger, tapping it or activating its Layers button reveals its ingredients. Escape closes the preview. With reduced motion enabled, the Layers button works without animation or automatic hover. Video playback is confined to the kitchen section below the banner.

## Banner photography

The full products and the 144 × 112 thumbnails in `public/images/hero/thumbs/` use original BRIM cutouts. The floating ingredients were generated with the built-in ImageGen tool. The transparent sheet was split into 256 × 256 WebP files in `public/images/hero/ingredients/`. The jalapeño was omitted because none of the three selected products lists it.

| Product | Image in `public/images/` | Decorative files |
| --- | --- | --- |
| Oklahoma Onion Smash | `menu/oklahoma-onion-smash.webp` | `onion.webp`, `pickle.webp`, `cheese.webp` |
| The Chicken Run | `motion/chicken-900.webp` | `tomato.webp`, `cheese.webp`, `lettuce.webp` |
| Oreo Vanilla Shake | `motion/shake-900.webp` | `cookie.webp`, `cream.webp`, `crumbs.webp` |

<details>
<summary>ImageGen prompt for the ingredient sheet</summary>

> Use case: ads-marketing. Create one square transparent sprite sheet for a burger restaurant website. Arrange exactly 9 isolated real food photography cutouts on a precise invisible 3 by 3 grid with equally sized square cells. Center one subject per cell with wide transparent gutters all around. Every item fits inside the middle 76% of its own cell. No lines, no text, no floor, no cast shadows, pure transparent alpha. Top row from left to right: a single thin purple red onion ring on an angle with a large empty hole; a thick juicy ridged green dill pickle chip with visible seeds at a three-quarter angle; a thin orange cheddar cheese square with one corner gently curled over. Middle row: one small piece of bright green ruffled lettuce leaf; one juicy red tomato cross-section slice in oblique perspective; a single sliced green jalapeño ring with a few seeds. Bottom row: a half of a broken chocolate sandwich cookie with white cream filling, no logo; a fluffy swirl of whipped cream without a container; a little cluster of three dark chocolate cookie crumbs. Each item is frozen in mid-air. Premium fresh macro advertising photos, directional studio light from top left, realistic surface texture, delicious saturated natural colors, all shapes in full focus with crisp clean edges. Keep the items evenly spaced and entirely separate with transparent space between rows and columns. No extra objects, no watermark.

</details>

## Burger layers

The four pieces load on first interaction. The full photograph stays visible until all four are ready. The Chicken Run uses the existing `public/images/assembly/chicken-*` assets. For the Oklahoma Onion Smash, the built-in ImageGen tool used `public/images/menu/oklahoma-onion-smash.webp` as the product reference. Both expanded views are illustrations and can differ slightly from the product photos.

The new files are `public/images/assembly/oklahoma-{crown,upper-patty,lower-patty,base}-{480,900}.webp`. The original 1024 × 1536 transparent sheet was sliced across its full width at y/height pairs 30/410, 477/328, 849/320 and 1208/298. Each piece was resized to 480 and 900 pixels wide and encoded as WebP at quality 87 and alpha quality 96.

<details>
<summary>ImageGen prompt for the Oklahoma Onion Smash</summary>

> Use case: ads-marketing. Use the provided BRIM Oklahoma Onion Smash photo as the exact product reference. Create a tall portrait transparent PNG sprite sheet of that same burger carefully disassembled into FOUR horizontal layers with very clear transparent gaps between them. This is for an interactive restaurant homepage. Real premium commercial food photography, same front-on side view at bun level, camera just slightly above each ingredient so a hint of the top face is visible, perfectly centered. Keep the same bun shape, flame-browned craggy patty texture, warm rich colours, sesame seeds, yellow mustard, sliced gherkins, melted cheese, lettuce and glossy caramelised browned onions. Each layer is a separate isolated food cutout. All four rows must be entirely separated by generous empty TRANSPARENT space. Top to bottom in this exact order: (1) the glossy domed golden seeded brioche bun top, yellow mustard at its bottom edge, two thin green gherkin slices peeking out. (2) one thin wide browned smashed beef patty, a square of melted orange American cheese drooping at front and glossy caramelised dark brown onion strands on top of the cheese. (3) a second single wide irregular grilled smash beef patty, different from the first, with a melted American cheese slice and a few grilled onion slivers. (4) a single golden toasted bottom bun heel with creamy pale-orange burger sauce and one thin ruffled green lettuce leaf sitting on it. No tomato. Each layer individually centered in its own quarter of the canvas with equal width and scale and zero rotation, left and right clear margins. Make each fill 87% of the canvas width. Keep all four pieces centered vertically in their respective rows. Absolutely no touching or connection between food layers. Leave clear space through the entire width between the rows. No lettering, lines, numbers, plate, floating crumbs, checkerboard, scenery or cast shadow. Transparent alpha around every piece.

</details>

## Earlier campaign images

The original campaign set below used BRIM product cutouts as references for promotional images made with ImageGen. The catalogue continues to use the existing menu photography.

| Subject | Product reference | Files |
| --- | --- | --- |
| BRIM Burger | `public/images/motion/burger-900.webp` | `beef-768.webp`, `beef-960.webp`, `beef-1536.webp` |
| The Chicken Run | `public/images/motion/chicken-900.webp` | `chicken-768.webp`, `chicken-960.webp`, `chicken-1536.webp` |
| Oreo Vanilla Shake | `public/images/motion/shake-900.webp` | `shake-768.webp`, `shake-960.webp`, `shake-1536.webp` |

## Official video

The two portrait reels in `public/videos/brim/` use only the client-supplied BRIM clips dated 16 December 2026. A is the file ending in 2.25.06 PM, B the file ending in 2.25.15 PM. Both edits retain the original 478 × 850 frame size and 30 fps. The marks in the original footage are preserved. Music and end cards are omitted. H.264 MP4 with fast start, CRF 19, slow preset. Each poster is a WebP exported from the uncompressed edit at quality 92.

| Reel | Source frames in edit order, zero-based with exclusive end | Poster frame |
| --- | --- | --- |
| The smash | B 241–263, A 0–42, B 101–148, B 54–84, A 72–100 | 11 |
| First bite | B 164–237, A 155–225, A 243–275 | 70 |

The homepage prioritises only the first campaign photo. Posters load near the reel section and video sources are attached on playback. With reduced motion, data saving, or a reported 2G or 3G connection, both clips wait for an explicit play action.

## Official photography

The following BRIM photographs are served locally as WebP files. The gallery uses editorial photos and links to BRIM’s Instagram profile. It does not pull a live social feed.

| Local file in `public/images/campaign/` | Original BRIM photograph |
| --- | --- |
| `team.webp` | [BRIM team member](https://brimburgers.com/wp-content/uploads/2024/07/samanthacouzens-3369-1024x683.jpg) |
| `griddle.webp` | [Burgers on the griddle](https://brimburgers.com/wp-content/uploads/2021/05/1-1024x492.jpg) |
| `stripes.webp` | [Burger against BRIM stripes](https://brimburgers.com/wp-content/uploads/2021/05/BRIM2-1024x683.jpg) |
| `feast.webp` | [Table spread](https://brimburgers.com/wp-content/uploads/2022/09/samanthacouzens-3413-1024x642.jpg) |
| `fries.webp` | [BRIM fries](https://brimburgers.com/wp-content/uploads/2024/03/samanthacouzens-3184-1024x683.jpg) |
| `caramel.webp` | [Shake](https://brimburgers.com/wp-content/uploads/2024/03/samanthacouzens-3453-1024x683.jpg) |
| `sundae.webp` | [Brownie and ice cream](https://brimburgers.com/wp-content/uploads/2024/03/samanthacouzens-3477-1024x683.jpg) |

## ImageGen prompts

### Burger

Produce one exceptional high-end restaurant advertising PHOTOGRAPH, landscape frame 3:2. This will be the edge-to-edge photographic backdrop on the right side of a premium UK smash burger website. Use the reference picture only as the exact burger recipe and silhouette. Restage that burger as sumptuous real commercial FOOD PHOTOGRAPHY, with much more dramatic lighting and texture. This is a photo only, no graphics, NO letters or words. One enormous juicy yet believable messy double smash cheeseburger seen from a level, slightly low angle, the entire burger visible. Golden toasted glossy pillowy seeded brioche dome, naturally placed sesame seeds, hint of creamy burger sauce and green gherkins under top bun, two richly browned craggy smash beef patties with lacy caramelised edges, a slice of golden American cheese melted luxuriously across each patty and dripping just slightly over a craggy edge, a narrow flash of real fresh green lettuce, red tomato, and a little orange-speckled house sauce dripping slowly down the soft bottom bun. Preserve the two-patty stack and exact ingredients. Emphasise texture on the crust, juice glints, imperfect edges and real highlights in the cheese. Set directly on a dark charcoal textured griddle worktop with a little scattered coarse salt, golden crumbs and sesame seeds around the base, warm side light skating across them. Very dark textured charcoal black tonal background fading almost to black at edges. Delicate backlit wisps of steam rising behind the burger, a few tiny golden flying crumbs in the air, subtle, no fire. Directional warm highlights from above left, soft amber rim lighting on the right. No distracting props, no plates, no boards, no fries, no hands, no napkins. Camera is close, 85mm food advertising, controlled depth of field with the entire front in perfect focus, deep luxurious blacks and warm vivid colours. Horizontal 3:2 photo, centre the burger horizontally slightly right at 55 percent, the left edge must be deep charcoal black. Make the burger fill about 73 percent of the image width, 78 percent height, breathing room ABOVE AND BELOW and both sides. Realistic, mouthwatering and iconic.

### Chicken

The first reference was the generated burger image. The second was the existing chicken cutout.

Create the next image in this high-end restaurant photographic campaign. Use picture 1 as the precise lighting, background, placement and photographic reference ONLY. Replace the entire beef burger with the chicken burger in picture 2. It is a SINGLE thick irregular crispy fried chicken fillet coated in craggy crunchy golden crumbs and golden breading, with glossy melted Monterey Jack slice, creamy signature sauce, juicy red tomato, green lettuce, hints of a pinkish sauce underneath, all in a toasted glossy seeded brioche bun. No beef, no pickles. Show entire burger close up at the same scale and 58% horizontal placement as picture 1. Deep almost black textured studio background, a dark worktop with tiny scattered crumbs, steam and subtle flying golden flecks, strong glowy warm highlights. Slightly low angle, ultra-real commercial advertising photography, inviting natural messy sauce drips and mouthwatering glossy colour. LANDSCAPE 3:2 photo. No words, no logos, no other objects.

### Shake

The first reference was the generated burger image. The second was the existing shake cutout.

Photograph the next product in this high-end restaurant photographic campaign. Picture 1 is the exact photographic styling, black background, table, framing and warm light reference only. Replace the burger entirely with the single luxurious OREO VANILLA milkshake cup from reference picture 2. No burger, no other food besides Oreo cookies. Reproduce picture 2 cup accurately with same label reading OREO VANILLA and tiny BRIM in a black ring. The entire clear plastic cup with its large round dome of whipped cream and chunks of Oreo stands upright on a charcoal black worktop, a few Oreo biscuits, halved biscuits and cookie crumbs strewn across the base with some cookie crumbs suspended in the air. Show slightly frosty condensation droplets on the clear cup and real whipped cream swirls, thick vanilla shake, uneven dark chunks of Oreo. Deep black-to-charcoal backdrop, cinematic highlights, whimsical and mouthwatering high-end flash photography. 3:2 LANDSCAPE orientation. Centre the single cup at 58% of the picture width and make its height 87 percent of picture height, all of the cup visible and some space above and below. Keep edges very dark. No additional graphics or captions, no hands, no straw, no steam.
