import Link from 'next/link';
export default function NotFound() { return <section className="not-found page-shell"><p className="eyebrow">A little off the menu</p><h1 className="display">LOST YOUR<br/>APPETITE?</h1><p>We couldn’t find that page. There’s still plenty of good stuff on the menu.</p><Link className="button" href="/menu/">Back to the menu</Link></section>; }
