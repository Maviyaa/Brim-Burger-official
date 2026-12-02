'use client';

import { useId, type CSSProperties } from 'react';
import './melting-cheese.css';

type CheeseLayer = 'upper' | 'lower' | 'chicken';

// Reuse the photographed cheese, including its folds, colour and highlights.
// Only the front drapes move; a feathered seam keeps each one attached to the
// original slice. The patty and the top of the slice retain their proportions.
const drapes = {
  upper: { source: 'upper-patty', height: 229, patches: [
    { anchor: 67, stretch: .18, path: 'M329 63 Q455 58 608 66 L608 89 Q566 108 541 135 Q523 153 511 155 Q503 156 487 147 Q442 126 399 111 Q352 95 329 75Z' },
    { anchor: 84, stretch: .13, path: 'M753 83 Q790 94 812 120 Q833 144 842 161 Q845 169 838 173 Q828 176 823 163 Q815 132 793 114 Q772 99 753 96Z' },
  ] },
  lower: { source: 'lower-patty', height: 220, patches: [
    { anchor: 68, stretch: .2, path: 'M158 66 Q231 56 371 61 L371 81 Q340 96 302 104 Q241 114 206 137 Q191 148 186 140 Q179 118 173 99Z' },
    { anchor: 87, stretch: .14, path: 'M731 82 Q771 93 791 117 Q810 145 829 166 Q836 173 827 178 Q818 182 811 170 Q790 141 780 123 Q762 102 731 96Z' },
  ] },
  chicken: { source: 'chicken-cheese', height: 246, patches: [
    { anchor: 113, stretch: .14, path: 'M191 106 Q321 95 465 107 L465 136 Q410 147 390 177 Q363 206 347 227 Q332 242 317 233 Q291 217 269 191 Q230 149 191 129Z' },
    { anchor: 100, stretch: .12, path: 'M88 91 Q105 89 122 102 Q91 114 80 147 Q65 181 60 205 Q52 220 45 212 Q40 206 46 184 L54 137 Q61 110 88 91Z' },
  ] },
} satisfies Record<CheeseLayer, { source: string; height: number; patches: { anchor: number; stretch: number; path: string }[] }>;

export function MeltingCheese({ layer }: { layer: CheeseLayer }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { source, height, patches } = drapes[layer];

  return <svg className={`melting-cheese melting-cheese--${layer}`} viewBox={`0 0 900 ${height}`} aria-hidden="true" focusable="false">
    {patches.map((patch, index) => {
      const clip = `cheese-clip-${id}-${index}`;
      const fade = `cheese-fade-${id}-${index}`;
      const mask = `cheese-mask-${id}-${index}`;
      return <g key={index} className="cheese-photo-drape" style={{ '--cheese-anchor': `${patch.anchor}px`, '--cheese-stretch': patch.stretch } as CSSProperties}>
        <defs>
          <clipPath id={clip}><path d={patch.path}/></clipPath>
          <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={patch.anchor} y2={patch.anchor + 32}>
            <stop offset="0" stopColor="white" stopOpacity="0"/>
            <stop offset="1" stopColor="white"/>
          </linearGradient>
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="900" height={height}>
            <path d={patch.path} fill={`url(#${fade})`}/>
          </mask>
        </defs>
        <image href={`/images/assembly/${source}-900.webp`} width="900" height={height} clipPath={`url(#${clip})`} mask={`url(#${mask})`}/>
      </g>;
    })}
  </svg>;
}
