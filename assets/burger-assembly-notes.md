# BRIM hero assembly asset

Generated with the built-in Imagegen tool from the existing BRIM Burger product cutout. This is an illustrative animation asset; the menu continues to use the original restaurant photograph. Generated photography may differ in fine details from the real product.

Source: `assets/burger-assembly-source.png` (1024 × 1536, alpha transparency).

Web assets: `public/images/assembly/{crown,upper-patty,lower-patty,base}-{480,900}.webp`.

Technical processing: split the sprite into four aligned horizontal slices at full width (1024 px): crown y60/h370; upper patty y490/h260; lower patty y820/h250; base y1100/h400. Resize each to 480 and 900 px wide and encode WebP quality 86, alpha quality 100. No additional creative retouching.

The four layers total approximately 91 KB at 480 px and 242 KB at 900 px. The browser chooses responsive variants. CSS assembles the parts over 2.6 seconds; reduced-motion preferences display the complete burger immediately.

## Exact generation prompt

Use case: precise-object-edit. Asset type: transparent sprite sheet for a BRIM website burger assembly animation. The supplied image is the real BRIM double smash burger and is the identity/ingredient reference. Create ONE production sprite sheet containing exactly FOUR isolated horizontal burger sections, stacked in FOUR separate, equally spaced rows from top to bottom on genuine transparency. Canvas portrait 1024x1536, each row 384 pixels high. Align all sections on the same vertical centre axis. Each section must fit fully within its own row with generous transparent margin and absolutely no pixels crossing between rows. Keep every section the same realistic front three-quarter camera angle, same width scale, same warm studio lighting. The four rows: (1) original glossy seeded brioche top bun, with a little signature sauce and gherkin under its lip; (2) one thin craggy dark grilled beef patty with American cheese draped across it; (3) second thin craggy dark grilled beef patty with American cheese draped across it; (4) original bottom brioche bun with signature sauce, tomato and lettuce. Preserve the photographed burger's ingredients, sesame texture, vivid natural food colors, appetizing appearance and irregular real food shapes. The rows should assemble into the original double burger when stacked closely with slight overlaps; maintain matching perspective and no baked-in rotation. Each section roughly 820px wide, bun row height about 275px, patty rows about 155px, bottom section about 230px. No third patty, no extra ingredients, no props, no cutlery, no lettering, no shadows on a background, no floor, no rectangle backgrounds, no grid lines. High quality appetizing food advertising photography, sharp edges and true alpha background. This is a single coherent sprite-sheet asset, not a collage of finished burgers.
