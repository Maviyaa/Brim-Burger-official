import type { ReactNode } from 'react';
import './burger-layer.css';

/*
  The home page is built like a burger: every section is a layer (bun, cheese,
  patty, pickle, lettuce, tomato, sauce, mayo, bun) with a bottom edge shaped like
  that ingredient — cheese drips, a craggy patty, a ruffled lettuce leaf...
  `lane` reserves a side of a content section for the travelling burger, which
  sits there while the section scrolls by (see animated-hero.tsx).
*/

export type LayerName = 'bun' | 'cheese' | 'patty' | 'pickle' | 'lettuce' | 'tomato' | 'sauce' | 'mayo' | 'bun-base';
type Edge = 'bun' | 'drip' | 'crag' | 'wave' | 'ruffle' | 'scallop';

const W = 1440;
/** Small deterministic noise so shapes look hand-made but render identically on server and client. */
const noise = (index: number, seed: number) => {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

function edgePath(edge: Edge, height: number) {
  const base = 8;
  switch (edge) {
    case 'bun':
      return `M0 0H${W}V${base}C${W * .82} ${height}, ${W * .18} ${height}, 0 ${base}Z`;
    case 'wave': {
      let d = `M0 0H${W}V${base}`;
      for (let x = W; x > 0; x -= 120) d += `Q${x - 30} ${height * .9} ${x - 60} ${base + height * .35}T${x - 120} ${base}`;
      return `${d}Z`;
    }
    case 'ruffle': {
      let d = `M0 0H${W}V${base}`;
      for (let x = W, i = 0; x > 0; x -= 48, i++) d += `Q${x - 24} ${base + height * (.45 + noise(i, 3) * .5)} ${x - 48} ${base}`;
      return `${d}Z`;
    }
    case 'scallop': {
      let d = `M0 0H${W}V${base}`;
      for (let x = W; x > 0; x -= 60) d += `A30 ${height * .55} 0 0 1 ${x - 60} ${base}`;
      return `${d}Z`;
    }
    case 'crag': {
      let d = `M0 0H${W}V${base}`;
      for (let x = W, i = 0; x > 0; x -= 26, i++) d += `L${x - 13} ${base + height * (.25 + noise(i, 7) * .6)}L${x - 26} ${base + noise(i, 11) * height * .2}`;
      return `${d}Z`;
    }
    case 'drip':
    default: {
      // A flat sheet with drips of different widths and lengths.
      let d = `M0 0H${W}V${base}`;
      let x = W;
      for (let i = 0; x > 0; i++) {
        const gap = 40 + noise(i, 1) * 90;
        const width = 26 + noise(i, 2) * 46;
        const length = base + height * (.35 + noise(i, 5) * .62);
        x -= gap;
        if (x - width < 0) break;
        d += `L${x} ${base}C${x} ${length * .75}, ${x - width * .2} ${length}, ${x - width / 2} ${length}C${x - width * .8} ${length}, ${x - width} ${length * .75}, ${x - width} ${base}`;
        x -= width;
      }
      return `${d}L0 ${base}Z`;
    }
  }
}

const EDGE: Record<LayerName, Edge> = {
  bun: 'bun', cheese: 'drip', patty: 'crag', pickle: 'wave', lettuce: 'ruffle',
  tomato: 'scallop', sauce: 'drip', mayo: 'wave', 'bun-base': 'bun',
};

export function BurgerLayer({ name, lane, children, height = 56 }: {
  name: LayerName;
  lane?: 'left' | 'right';
  children: ReactNode;
  height?: number;
}) {
  return <div className={`burger-layer burger-layer--${name}${lane ? ` burger-layer--lane-${lane}` : ''}`} data-lane={lane}>
    {children}
    <svg className="burger-layer-edge" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{ height }}>
      <path d={edgePath(EDGE[name], height)}/>
    </svg>
  </div>;
}
