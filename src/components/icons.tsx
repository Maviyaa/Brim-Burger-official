import type { SVGProps } from 'react';
export function BagIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 7h16l1 13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20L4 7Z"/><path d="M8 9V6a4 4 0 1 1 8 0v3"/>
  </svg>;
}
export function ArrowIcon(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d="M3 12h17m-7-7 7 7-7 7"/></svg>;
}
export function PinIcon(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
}
export function Star({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 80 80" fill="currentColor" aria-hidden="true" className={className}><path d="m40 0 6 25 22-14-14 23 26 6-26 6 14 23-22-14-6 25-6-25-22 14 14-23L0 40l26-6-14-23 22 14Z"/></svg>;
}
