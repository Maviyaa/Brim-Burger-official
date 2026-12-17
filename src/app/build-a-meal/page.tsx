import type { Metadata } from 'next';
import { MealBuilder } from '@/components/meal-builder';

export const metadata: Metadata = {
  title: 'Build your meal',
  description: 'Pair your favourite BRIM burger with a side and a drink, share your picks and choose a restaurant.',
};

export default function BuildAMeal() {
  return <MealBuilder />;
}
