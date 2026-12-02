import type { Flavour } from './flavour-assembly';

export function HeroAtmosphere({flavour}:{flavour:Flavour}) {
  return <div className={`hero-atmosphere hero-atmosphere--${flavour}`} aria-hidden="true">
    <div className="hero-spotlight"><span/><i/></div>
    <div className="hero-stage-ring"/>
    <div className="hero-depth-mark hero-depth-mark--left"/>
    <div className="hero-depth-mark hero-depth-mark--right"/>
  </div>;
}

export function ReplayIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 9a8 8 0 1 1-.5 5M5 9V3M5 9h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export function LayersIcon(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 8 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 18l9 5 9-5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
