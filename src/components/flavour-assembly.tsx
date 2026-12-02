import { MeltingCheese } from './melting-cheese';

export type Flavour = 'beef' | 'chicken' | 'shakes';

const chickenLayers = [
  {name:'base',height:401}, {name:'fillet',height:299},
  {name:'cheese',height:246}, {name:'crown',height:352},
];

export function ChickenAssembly() {
  return <div className="chicken-assembly" aria-hidden="true">
    {chickenLayers.map(layer=><div key={layer.name} className={`chicken-position chicken-position--${layer.name}`}><div className={`chicken-layer chicken-layer--${layer.name}`}>
      <img src={`/images/assembly/chicken-${layer.name}-900.webp`}
        srcSet={`/images/assembly/chicken-${layer.name}-480.webp 480w, /images/assembly/chicken-${layer.name}-900.webp 900w`}
        sizes="(max-width:560px) 88vw, (max-width:1100px) 60vw, 52vw"
        width="900" height={layer.height} alt="" decoding="async" draggable={false}/>
      {layer.name === 'cheese' && <MeltingCheese layer="chicken"/>}
    </div></div>)}
  </div>;
}

export function ShakeAssembly() {
  return <div className="shake-assembly" aria-hidden="true">
    <div className="shake-position shake-position--cup"><div className="shake-layer shake-layer--cup"><img src="/images/assembly/shake-cup-900.webp"
      srcSet="/images/assembly/shake-cup-480.webp 480w, /images/assembly/shake-cup-900.webp 704w"
      sizes="(max-width:560px) 42vw, 28vw" width="704" height="840" alt="" decoding="async" draggable={false}/></div></div>
    <div className="shake-position shake-position--cream"><div className="shake-layer shake-layer--cream"><img src="/images/assembly/shake-cream-900.webp"
      srcSet="/images/assembly/shake-cream-480.webp 480w, /images/assembly/shake-cream-900.webp 704w"
      sizes="(max-width:560px) 42vw, 28vw" width="704" height="430" alt="" decoding="async" draggable={false}/></div></div>
    <div className="shake-position shake-position--crumbs"><div className="shake-layer shake-layer--crumbs"><img src="/images/assembly/shake-cookies-480.webp" width="420" height="246" alt="" decoding="async" draggable={false}/></div></div>
  </div>;
}

export function warmFlavour(flavour:Flavour) {
  const files=flavour==='beef'?['base','lower-patty','upper-patty','crown']:flavour==='chicken'?chickenLayers.map(l=>`chicken-${l.name}`):['shake-cup','shake-cream'];
  files.forEach(name=>{
    const img=new window.Image();
    img.sizes=flavour==='shakes'?'(max-width:560px) 42vw, 28vw':'(max-width:560px) 88vw, 52vw';
    img.srcset=`/images/assembly/${name}-480.webp 480w, /images/assembly/${name}-900.webp ${flavour==='shakes'?704:900}w`;
    img.src=`/images/assembly/${name}-900.webp`;
  });
}
