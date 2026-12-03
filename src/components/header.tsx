'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { PinIcon } from './icons';
import './header.css';

const links = [{ href: '/', label: 'Home' }, { href: '/menu/', label: 'Menu' }, { href: '/locations/', label: 'Locations' }, { href: '/franchising/', label: 'Franchising' }, { href: '/contact/', label: 'Contact' }];

export function Header() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => { dialog.current?.close(); setOpen(false); document.body.style.overflow = ''; };
  const show = () => { dialog.current?.showModal(); setOpen(true); document.body.style.overflow = 'hidden'; };
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <div className="header-inner page-shell">
        <Link href="/" className="brand-link" aria-label="BRIM home"><img src="/images/brand/brim-logo-small.webp" alt="BRIM — Big Juicy Burgers" width="120" height="52" /></Link>
        <nav className="desktop-nav" aria-label="Main navigation">{links.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname.replace(/\/$/, '') === href.replace(/\/$/, '') ? 'page' : undefined}>{label}</Link>)}</nav>
        <Link href="/locations/" className="button header-cta"><PinIcon />Find a BRIM</Link>
        <button className="menu-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="mobile-navigation" onClick={show}><span/><span/></button>
      </div>
    </header>
    <dialog ref={dialog} id="mobile-navigation" className="mobile-menu" onCancel={close} onClose={() => { setOpen(false); document.body.style.overflow = ''; }}>
      <div className="mobile-menu-top"><img src="/images/brand/brim-logo-small.webp" alt="BRIM" width="106" height="46"/><button aria-label="Close navigation" className="close-menu" onClick={close}>×</button></div>
      <nav aria-label="Mobile navigation">{links.map(({href,label}) => <Link key={href} href={href} onClick={close} aria-current={pathname.replace(/\/$/, '') === href.replace(/\/$/, '') ? 'page' : undefined}>{label}</Link>)}</nav>
      <p className="eyebrow">Big juicy burgers. Big plans.</p>
      <a className="mobile-email" href="mailto:info@brimburgers.com">info@brimburgers.com</a>
    </dialog>
  </>;
}
