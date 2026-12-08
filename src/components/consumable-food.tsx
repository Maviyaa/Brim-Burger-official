import { useId } from 'react';

/*
  Consumable product artwork for the "Scroll to finish it" journey.

  Burgers: the real BRIM product photographs (transparent cutouts). Each bite is
  a black, tooth-scalloped ellipse in one <mask>. Before it is "taken" a bite
  sits outside the food; the timeline moves it in, so the eaten area grows from
  the edge and stays eaten. The mask cuts bun, cheese, patty and fillings together
  and the removed area shows the real background. Along each cut, a soft inner
  shadow and a faint bready rim (clipped to the photo) give the bite depth, and a
  few crumbs fall from it.

  Shakes: the real Oreo Vanilla photo too. Its cream crown is clipped off and
  sinks into the cup first; the drink is a clip on the same photo that drops sip
  by sip. Above the level, a washed-out copy of the photo plus a drawn outline
  read as empty plastic; the printed label stays solid; a straw sits behind.
*/

export type FoodKind = 'beef' | 'chicken' | 'shakes';

/** Bite geometry in a 1024 × 850 reference box: centre x/y and radius.
    Order is eating order. The last entry is the final bite (plus a fade). */
export const BITES = [
  { x: 1000, y: 250, r: 225 },
  { x: 975, y: 610, r: 235 },
  { x: 770, y: 215, r: 250 },
  { x: 745, y: 640, r: 255 },
  { x: 545, y: 300, r: 275 },
  { x: 480, y: 690, r: 265 },
  { x: 230, y: 430, r: 345 },
] as const;

const REF = { w: 1024, h: 850, cx: 512, cy: 425 };

/** The real product photographs (official menu cutouts). */
const PHOTOS: Record<'beef' | 'chicken', { src: string; depth: string; w: number; h: number }> = {
  beef: { src: '/images/motion/burger-heavy-900.webp', depth: '/images/motion/depth/burger-heavy.png', w: 900, h: 951 },
  chicken: { src: '/images/motion/chicken-900.webp', depth: '/images/motion/depth/chicken.png', w: 828, h: 614 },
};

/*
  3D depth for a flat photo. A depth map (centre near, rim far; made from the
  photo's own outline) drives two displacement passes, so when the product
  tilts its middle shifts further than its edges: you see around it. The
  timeline/pointer code sets the displacement scales (.food-depth-x/-y) and
  moves the highlight (.food-shine) as the product turns.
*/
function DepthDefs({ id, depth, w, h }: { id: string; depth: string; w: number; h: number }) {
  return <>
    <filter id={`depth-${id}`} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={-w * .08} y={-h * .08} width={w * 1.16} height={h * 1.16} colorInterpolationFilters="sRGB">
      <feImage href={depth} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="depth"/>
      <feDisplacementMap className="food-depth-x" in="SourceGraphic" in2="depth" scale="0" xChannelSelector="R" yChannelSelector="B" result="shiftX"/>
      <feDisplacementMap className="food-depth-y" in="shiftX" in2="depth" scale="0" xChannelSelector="B" yChannelSelector="G"/>
    </filter>
    {/* Moving key light and soft fall-off at the rim give the photo volume. */}
    <radialGradient id={`shine-${id}`} className="food-shine" cx=".4" cy=".3" r=".5">
      <stop offset="0" stopColor="#fff" stopOpacity=".42"/><stop offset=".45" stopColor="#fff" stopOpacity=".1"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
    </radialGradient>
    <radialGradient id={`shade-${id}`} cx=".5" cy=".42" r=".64">
      <stop offset=".55" stopColor="#000" stopOpacity="0"/><stop offset="1" stopColor="#000" stopOpacity=".38"/>
    </radialGradient>
  </>;
}

function DepthLight({ id, w, h }: { id: string; w: number; h: number }) {
  return <>
    {/* Plain alpha layers (no blend modes): cheap to draw while scrolling. */}
    <rect x="0" y="0" width={w} height={h} fill={`url(#shade-${id})`}/>
    <rect x="0" y="0" width={w} height={h} fill={`url(#shine-${id})`}/>
  </>;
}

/** Rendered size of each product's artwork box (SVG viewBox units, 1024 wide for burgers). */
export function foodViewBox(kind: FoodKind) {
  if (kind === 'shakes') return { x: 0, y: -110, w: 580, h: 1010 };
  const photo = PHOTOS[kind];
  return { x: 0, y: 0, w: 1024, h: Math.round((1024 * photo.h) / photo.w) };
}

/** A bite: an ellipse with a row of small tooth scallops and slight irregularity.
    stretch grows it vertically on taller burgers, so neighbouring bites still
    meet and never leave a floating sliver of food between them. */
function bitePath(cx: number, cy: number, r: number, seed: number, stretch = 1) {
  const points = 132, teeth = 22;
  let d = '';
  for (let i = 0; i < points; i++) {
    const t = (Math.PI * 2 * i) / points;
    const tooth = .5 - .5 * Math.cos(teeth * t);
    const radius = r * (1 - .06 * tooth * tooth + .015 * Math.sin(5 * t + seed));
    d += `${i ? 'L' : 'M'}${(cx + radius * Math.cos(t)).toFixed(1)} ${(cy + radius * 1.12 * stretch * Math.sin(t)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Where a bite waits before it is taken: pushed straight out, clear of the food. */
export function biteStart(index: number, height: number) {
  const bite = BITES[index];
  const scaleY = height / REF.h;
  const dx = bite.x - REF.cx, dy = (bite.y - REF.cy) * scaleY;
  const length = Math.hypot(dx, dy) || 1;
  const travel = Math.max(0, 560 + bite.r * 1.2 - length);
  return { x: (dx / length) * travel, y: (dy / length) * travel };
}

/** Crumbs knocked off by a bite: where they start (the bite's inner edge) and
    which way they fly (outwards, then down). Deterministic for SSR. */
export function biteCrumbs(index: number, height: number) {
  const bite = BITES[index];
  const scaleY = height / REF.h;
  const cx = bite.x, cy = bite.y * scaleY;
  const dx = REF.cx - cx, dy = height / 2 - cy;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length, uy = dy / length;
  const edgeX = cx + ux * bite.r * .9, edgeY = cy + uy * bite.r * .9;
  const colours = ['#f3e3bd', '#d99a4e', '#f7ecd2', '#b8742f', '#5b3418', '#f3e3bd'];
  return colours.map((fill, k) => {
    const spread = (k - 2.5) * 26;
    const wobble = Math.sin(index * 7.3 + k * 2.1);
    return {
      fill,
      x: edgeX - uy * spread * .6, y: edgeY + ux * spread * .6,
      rx: k % 3 === 0 ? 9 : 6 + Math.abs(wobble) * 4, ry: k % 3 === 0 ? 4.5 : 5 + Math.abs(wobble) * 3,
      // Fly away from the burger, then fall.
      dx: -ux * (70 + Math.abs(wobble) * 90) + wobble * 40, dy: -uy * 60 + 220 + k * 26, spin: wobble * 220,
    };
  });
}

export function BittenBurger({ kind }: { kind: 'beef' | 'chicken' }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const photo = PHOTOS[kind];
  const box = foodViewBox(kind);
  const scaleY = box.h / REF.h;
  const bites = BITES.map((bite, index) => ({ index, d: bitePath(bite.x, bite.y * scaleY, bite.r, index, Math.max(1, scaleY)), start: biteStart(index, box.h) }));
  const at = (start: { x: number; y: number }) => `translate(${start.x.toFixed(1)} ${start.y.toFixed(1)})`;
  return <svg className={`food-svg food-svg--${kind}`} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true" focusable="false">
    <defs>
      <mask id={`bites-${id}`} maskUnits="userSpaceOnUse" x="-1200" y="-1200" width={box.w + 2400} height={box.h + 2400}>
        <rect x="-1200" y="-1200" width={box.w + 2400} height={box.h + 2400} fill="#fff"/>
        {bites.map(bite => <path key={bite.index} className="food-bite" data-bite={bite.index} fill="#000" transform={at(bite.start)} d={bite.d}/>)}
      </mask>
      {/* The photo's own silhouette: bite shading never spills outside the food. */}
      <mask id={`food-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width={box.w} height={box.h} style={{ maskType: 'alpha' }}>
        <image href={photo.src} x="0" y="0" width={box.w} height={box.h}/>
      </mask>
      <filter id={`soft-${id}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
      <DepthDefs id={id} depth={photo.depth} w={box.w} h={box.h}/>
    </defs>
    <g className="food-body" mask={`url(#bites-${id})`}>
      <image href={photo.src} x="0" y="0" width={box.w} height={box.h} filter={`url(#depth-${id})`}/>
      <g mask={`url(#food-${id})`}>
        <DepthLight id={id} w={box.w} h={box.h}/>
        {/* Depth inside each cut, then a faint crumb-coloured edge. */}
        <g filter={`url(#soft-${id})`} opacity=".55">
          {bites.map(bite => <path key={bite.index} data-bite={bite.index} d={bite.d} transform={at(bite.start)} fill="none" stroke="#1e0e04" strokeWidth="34"/>)}
        </g>
        <g opacity=".42">
          {bites.map(bite => <path key={bite.index} data-bite={bite.index} d={bite.d} transform={at(bite.start)} fill="none" stroke="#f1d9a6" strokeWidth="5"/>)}
        </g>
      </g>
    </g>
    {BITES.map((_, index) => <g key={index} className="food-crumbs" data-crumbs={index}>
      {biteCrumbs(index, box.h).map((crumb, k) => <ellipse key={k} className="food-crumb" cx={crumb.x.toFixed(1)} cy={crumb.y.toFixed(1)} rx={crumb.rx.toFixed(1)} ry={crumb.ry.toFixed(1)}
        fill={crumb.fill} opacity="0" data-dx={crumb.dx.toFixed(0)} data-dy={crumb.dy.toFixed(0)} data-spin={crumb.spin.toFixed(0)}/>)}
    </g>)}
  </svg>;
}

/* ── Shake geometry: the real Oreo Vanilla photo, 580 × 900 ───────────────── */
const SHAKE_PHOTO = '/images/motion/shake-900.webp';
/** Where the cream crown ends and the cup begins (photo rows). */
const RIM_Y = 300;
/** Liquid level range in photo rows: just under the rim → the cup floor. */
export const SHAKE_LEVEL = { full: 308, empty: 852 };
/** Outer cup wall [row, left x, right x], measured from the photo's alpha channel. */
const WALL: [number, number, number][] = [
  [300, 54, 541], [330, 74, 522], [390, 90, 504], [450, 94, 500], [510, 98, 495], [570, 102, 491],
  [630, 106, 487], [660, 109, 484], [690, 130, 469], [750, 133, 459], [810, 137, 455], [852, 146, 446],
];
/** Inner width of the drink surface at a level (photo row). */
export function shakeSurface(level: number) {
  const row = Math.max(WALL[0][0], Math.min(WALL[WALL.length - 1][0], level));
  let i = 0;
  while (i < WALL.length - 2 && WALL[i + 1][0] < row) i++;
  const [y0, l0, r0] = WALL[i], [y1, l1, r1] = WALL[i + 1];
  const t = (row - y0) / (y1 - y0);
  const left = l0 + (l1 - l0) * t + 12, right = r0 + (r1 - r0) * t - 12;
  return { cx: (left + right) / 2, rx: Math.max(0, (right - left) / 2) };
}

const outline = (() => {
  const left = WALL.map(([y, l]) => `${l} ${y}`);
  const right = [...WALL].reverse().map(([y, , r]) => `${r} ${y}`);
  return `M${left.join(' L')} L${right.join(' L')} Z`;
})();

export function DrinkableShake() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const box = foodViewBox('shakes');
  const surface = shakeSurface(SHAKE_LEVEL.full);
  const photo = (props: Record<string, string>) => <image href={SHAKE_PHOTO} x="0" y="0" width="580" height="900" {...props}/>;
  return <svg className="food-svg food-svg--shakes" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true" focusable="false">
    <defs>
      <clipPath id={`cream-${id}`}><rect x="0" y="0" width="580" height={RIM_Y + 8}/></clipPath>
      <clipPath id={`drink-${id}`}><rect className="shake-level" x="0" y={SHAKE_LEVEL.full} width="580" height="700"/></clipPath>
      <clipPath id={`above-${id}`}><rect className="shake-above" x="0" y={RIM_Y} width="580" height={SHAKE_LEVEL.full - RIM_Y}/></clipPath>
      <clipPath id={`label-${id}`}><circle cx="304" cy="545" r="134"/></clipPath>
      {/* The emptied plastic: the same photo, washed out and desaturated. */}
      <filter id={`empty-${id}`}><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer></filter>
      <linearGradient id={`straw-${id}`} x1="0" x2="1">
        <stop offset="0" stopColor="#d9d7cf"/><stop offset=".45" stopColor="#fbfaf5"/><stop offset="1" stopColor="#c9c7be"/>
      </linearGradient>
      <radialGradient id={`surface-${id}`} cx=".5" cy=".35" r=".7">
        <stop offset="0" stopColor="#f6efdf"/><stop offset="1" stopColor="#dccfb2"/>
      </radialGradient>
      <DepthDefs id={id} depth="/images/motion/depth/shake.png" w={580} h={900}/>
      <mask id={`cup-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="580" height="900" style={{ maskType: 'alpha' }}>
        <image href={SHAKE_PHOTO} x="0" y="0" width="580" height="900"/>
      </mask>
    </defs>
    {/* Straw: behind the drink, visible above it and through the empty plastic. */}
    <g className="shake-straw" transform="rotate(10 330 380)">
      <rect x="312" y="-90" width="34" height="900" rx="8" fill={`url(#straw-${id})`}/>
      {[0, 1, 2, 3, 4, 5, 6, 7].map(index => <path key={index} d={`M312 ${-66 + index * 112} l34 -26 v20 l-34 26Z`} fill="#1b1b1a" opacity=".9"/>)}
    </g>
    {/* The cream crown is the top of the real photo; it sinks into the cup first. */}
    <g filter={`url(#depth-${id})`}>
    <g className="shake-cream-group">{photo({ clipPath: `url(#cream-${id})` })}</g>
    <g className="shake-cup">
      <path className="shake-glass" d={outline}/>
      <path className="shake-shine" d="M96 340 L118 660" stroke="#ffffff" strokeOpacity=".55" strokeWidth="10" strokeLinecap="round" fill="none"/>
      <g filter={`url(#empty-${id})`}>{photo({ className: 'shake-residue', clipPath: `url(#above-${id})` })}</g>
      {photo({ className: 'shake-drink', clipPath: `url(#drink-${id})` })}
      <ellipse className="shake-surface" cx={surface.cx} cy={SHAKE_LEVEL.full} rx={surface.rx} ry="15" fill={`url(#surface-${id})`} opacity="0"/>
      {photo({ className: 'shake-label', clipPath: `url(#label-${id})` })}
      <ellipse className="shake-rim" cx="298" cy="296" rx="244" ry="20"/>
      <g className="shake-light" mask={`url(#cup-${id})`}><DepthLight id={id} w={580} h={900}/></g>
    </g>
    </g>
  </svg>;
}

/* ── Build stack: the separate ingredient layers that assemble in the hero ──
   Order is build order (bottom first). Each layer's `top` is its place in the
   finished stack (fraction of the stack box height); heights are at 900px wide. */
/*
  Layer cutouts, stacked bottom to top. y and h are in the burger's 1024-wide
  viewBox; flip mirrors a layer so repeated patties don't look copy-pasted.
  The beef stack is composed exactly like burger-heavy-900.webp (four smashed
  patties), so swapping from the stack to the photo is seamless.
*/
type BuildLayer = { name: string; y: number; flip?: boolean; label?: number };
const LAYER_H: Record<string, number> = {
  base: 352, 'lower-patty': 220, 'upper-patty': 229, crown: 325,
  'chicken-base': 401, 'chicken-fillet': 299, 'chicken-cheese': 246, 'chicken-crown': 352,
};
export const BUILD_STACKS: Record<'beef' | 'chicken', { prefix: string; layers: BuildLayer[] }> = {
  beef: { prefix: '', layers: [
    { name: 'base', y: 682 },
    { name: 'lower-patty', y: 580, label: 3 },
    { name: 'upper-patty', y: 464, flip: true },
    { name: 'lower-patty', y: 348, flip: true, label: 2 },
    { name: 'upper-patty', y: 232 },
    { name: 'crown', y: 0, label: 1 },
  ] },
  chicken: { prefix: 'chicken-', layers: [
    { name: 'base', y: 400 }, { name: 'fillet', y: 260, label: 3 },
    { name: 'cheese', y: 220, label: 2 }, { name: 'crown', y: 0, label: 1 },
  ] },
};

/** The burger as separate layers, fitted to the same box as the real photo. */
export function BuildStack({ kind }: { kind: 'beef' | 'chicken' }) {
  const stack = BUILD_STACKS[kind];
  const box = foodViewBox(kind);
  return <svg className="food-build" viewBox={`0 0 1024 ${box.h}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"
    style={{ aspectRatio: `1024 / ${box.h}` }}>
    {stack.layers.map((layer, index) => {
      const h = LAYER_H[stack.prefix + layer.name] * 1024 / 900;
      return <g key={index} className="build-layer" data-layer={index} data-label={layer.label ?? ''} data-cx="512" data-cy={(layer.y + h / 2).toFixed(0)}>
        <image href={`/images/assembly/${stack.prefix}${layer.name}-900.webp`} x="0" y={layer.y} width="1024" height={h.toFixed(1)}
          transform={layer.flip ? 'translate(1024 0) scale(-1 1)' : undefined}/>
      </g>;
    })}
  </svg>;
}

export function ConsumableFood({ kind }: { kind: FoodKind }) {
  return kind === 'shakes' ? <DrinkableShake/> : <BittenBurger kind={kind}/>;
}

/** Warm the browser cache for a flavour before it is chosen. */
export function warmFlavour(kind: FoodKind) {
  const files = kind === 'shakes'
    ? [SHAKE_PHOTO]
    : [PHOTOS[kind].src, ...new Set(BUILD_STACKS[kind].layers.map(layer => `/images/assembly/${BUILD_STACKS[kind].prefix}${layer.name}-900.webp`))];
  files.forEach(src => { const image = new window.Image(); image.src = src; });
}
