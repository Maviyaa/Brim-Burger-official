import type { Metadata } from 'next';
import { MenuExplorer } from '@/components/menu-explorer';

export const metadata: Metadata = {
  title: 'The Menu',
  description: 'Find your BRIM favourite. Explore smashed beef burgers, crispy chicken, loaded fries, shakes and more.',
};

export default function MenuPage() {
  return <MenuExplorer />;
}
