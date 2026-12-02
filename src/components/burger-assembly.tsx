import { MeltingCheese } from './melting-cheese';

const layers = [
  { name: 'base', height: 352 },
  { name: 'lower-patty', height: 220 },
  { name: 'upper-patty', height: 229 },
  { name: 'crown', height: 325 },
];

// Four aligned slices of one generated animation sprite. The untouched
// restaurant photograph remains the product image on the menu.
export function BurgerAssembly() {
  return <div className="burger-assembly" aria-hidden="true">
    {layers.map(layer => <div key={layer.name} className={`burger-position burger-position--${layer.name}`}><img className={`burger-layer burger-layer--${layer.name}`}
      src={`/images/assembly/${layer.name}-900.webp`}
      srcSet={`/images/assembly/${layer.name}-480.webp 480w, /images/assembly/${layer.name}-900.webp 900w`}
      sizes="(max-width:560px) 84vw, (max-width:1100px) 65vw, 52vw"
      width="900" height={layer.height} alt="" decoding="async" fetchPriority="high" draggable={false}/>
      {layer.name === 'upper-patty' && <MeltingCheese layer="upper"/>}
      {layer.name === 'lower-patty' && <MeltingCheese layer="lower"/>}
    </div>) }
  </div>;
}
