import type { Metadata } from 'next';
import { LocationExplorer } from '@/components/location-explorer';
import { HalalAssurance } from '@/components/halal-assurance';

export const metadata: Metadata = {
  title: 'Find Your BRIM',
  description: 'Find BRIM restaurants in Hemel Hempstead, Luton, High Barnet, Hammersmith, Edgware Road and Edinburgh. View addresses, restaurant details and directions.',
};

export default function LocationsPage() {
  return <><LocationExplorer /><HalalAssurance /></>;
}
