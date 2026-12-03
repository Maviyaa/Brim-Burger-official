import type { Metadata, Viewport } from 'next';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { SmoothScroll } from '@/components/smooth-scroll';
import { Brimmy } from '@/components/brimmy';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://brim-burgers-reimagined.ssfgroup.chatgpt.site'),
  title: { default: 'BRIM — Big Juicy Burgers', template: '%s | BRIM' },
  description: 'Big juicy burgers. Proper smashed beef, crispy chicken, loaded fries and shakes. Explore the BRIM menu and find your nearest UK restaurant.',
  openGraph: { title: 'BRIM — Big Juicy Burgers', description: 'Small talk. Big burgers. Discover the menu and find your BRIM.', images: [{url:'/images/hero/oklahoma.webp',width:1672,height:941}], type:'website', locale: 'en_GB' },
  twitter: {card:'summary_large_image'},
  icons: {icon:'/images/brand/brim-logo-small.webp'},
};
export const viewport: Viewport = { themeColor: '#171717', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-GB"><head><link rel="preload" href="/fonts/big-john-bold.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/><link rel="preload" href="/fonts/open-sans.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body><SmoothScroll/><Header/><main id="main-content" tabIndex={-1}>{children}</main><Footer/><Brimmy/></body></html>;
}
