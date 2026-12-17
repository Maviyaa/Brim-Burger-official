import { locations, type Location } from '@/data/locations';

export type BranchDistances = ReadonlyMap<string, number>;

const radians = (angle: number) => angle * Math.PI / 180;

// Great-circle distance in miles. Keep only distances, never the visitor's coordinates.
export function branchDistances(latitude: number, longitude: number): BranchDistances {
  const start = radians(latitude);
  return new Map(locations.map(branch => {
    const end = radians(branch.lat);
    const angle = Math.sin((end - start) / 2) ** 2 +
      Math.cos(start) * Math.cos(end) * Math.sin(radians(branch.lng - longitude) / 2) ** 2;
    return [branch.id, 2 * 3958.76 * Math.asin(Math.sqrt(Math.min(1, angle)))];
  }));
}

export function nearestFirst(branches: Location[], distances: BranchDistances | null) {
  if (!distances) return branches;
  // Upcoming branches should never outrank a restaurant someone can visit.
  return [...branches].sort((a, b) =>
    Number(a.status === 'coming-soon') - Number(b.status === 'coming-soon') ||
    distances.get(a.id)! - distances.get(b.id)!
  );
}

export function distanceLabel(distances: BranchDistances | null, id: string) {
  const miles = distances?.get(id);
  if (miles === undefined) return '';
  return miles < .1 ? '< 0.1 mi' : `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;
}
