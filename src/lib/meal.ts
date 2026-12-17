import { menuItems, type MenuItem } from '@/data/menu';

export const parts = ['burger', 'side', 'drink'] as const;
export type Part = typeof parts[number];
export type Meal = Record<Part, MenuItem>;

export function mealPart(item: MenuItem): Part | undefined {
  if (['beef-burgers', 'chicken-burgers'].includes(item.categoryId)) return 'burger';
  if (['brim-fries', 'brim-tots', 'brim-sides'].includes(item.categoryId)) return 'side';
  if (item.categoryId === 'coolers-drinks' || item.id.endsWith('-shake')) return 'drink';
}

export const choices = {
  burger: menuItems.filter(item => mealPart(item) === 'burger'),
  side: menuItems.filter(item => mealPart(item) === 'side'),
  drink: menuItems.filter(item => mealPart(item) === 'drink'),
};

// Shared links only ever select products from the appropriate menu section.
export function readMeal(search = '') {
  const params = new URLSearchParams(search);
  const pick = (part: Part) => choices[part].find(item => item.id === params.get(part));
  const burger = pick('burger');
  const side = pick('side');
  const drink = pick('drink');
  const meal: Meal = {
    burger: burger ?? choices.burger[0],
    side: side ?? choices.side[0],
    drink: drink ?? choices.drink.find(item => item.id === 'mango-cooler') ?? choices.drink[0],
  };
  const start: Part | 'review' = !burger ? 'burger' : !side ? 'side' : !drink ? 'drink' : 'review';
  return { meal, start };
}

export function mealLink(meal: Meal) {
  const params = new URLSearchParams(parts.map(part => [part, meal[part].id]));
  return '/build-a-meal/?' + params.toString();
}

export function shuffleMeal(meal: Meal) {
  const next = { ...meal };
  for (const part of parts) {
    const other = choices[part].filter(item => item.id !== meal[part].id);
    if (other.length) next[part] = other[Math.floor(Math.random() * other.length)];
  }
  return next;
}
