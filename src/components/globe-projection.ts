import land from '@/data/globe-land.json';
import region from '@/data/globe-uk.json';

const radians = Math.PI / 180;
// A finite camera distance gives the Earth visible perspective foreshortening.
// Geography and branch markers share this camera and its visible horizon.
export const globeCameraDistance = 3.2;
const perspectiveScale = Math.sqrt(globeCameraDistance * globeCameraDistance - 1);
const toVectors = (points: number[][]) => points.map(([lng, lat]) => {
  const phi = lat * radians, theta = lng * radians;
  return [Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)];
});
const vectors = toVectors(land);
const localVectors = toVectors(region.points);

export function projectPoint(lng: number, lat: number, cameraLng: number, cameraLat: number, zoom = 1) {
  const phi = lat * radians, delta = (lng - cameraLng) * radians, tilt = cameraLat * radians;
  const depth = Math.sin(phi) * Math.sin(tilt) + Math.cos(phi) * Math.cos(delta) * Math.cos(tilt);
  const perspective = perspectiveScale / (globeCameraDistance - depth);
  return {
    x: 320 + 265 * zoom * perspective * Math.cos(phi) * Math.sin(delta),
    y: 320 - 265 * zoom * perspective * (Math.sin(phi) * Math.cos(tilt) - Math.cos(phi) * Math.cos(delta) * Math.sin(tilt)),
    z: depth - 1 / globeCameraDistance,
  };
}

export function globeView(cameraLng: number, cameraLat: number, zoom = 1) {
  const paths = ['', '', '', ''];
  let detail = '';
  const yaw = cameraLng * radians, pitch = cameraLat * radians;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const dots = (points: number[][], local: boolean) => {
    for (const [x, y, z] of points) {
      const rx = x * cy - z * sy, rz = x * sy + z * cy;
      const depth = y * sp + rz * cp;
      if (depth <= 1 / globeCameraDistance) continue;
      const perspective = perspectiveScale / (globeCameraDistance - depth);
      const px = 320 + rx * 265 * zoom * perspective, py = 320 - (y * cp - rz * sp) * 265 * zoom * perspective;
      if (Math.hypot(px - 320, py - 320) > 268) continue;
      const dot = `M${px.toFixed(1)} ${py.toFixed(1)}h.1`;
      if (local) detail += dot;
      else {
        const ry = y * cp - rz * sp;
        const light = Math.max(0, rx * -.55 + ry * .65 + depth * .52);
        const brightness = Math.min(.999, .15 + .6 * light + .25 * depth);
        paths[Math.floor(brightness * 4)] += dot;
      }
    }
  };
  if (zoom < 4) dots(vectors, false);
  if (zoom > 1.5) dots(localVectors, true);
  const line = (coordinates: number[][]) => {
    let visible = false, path = '';
    for (const [lng, lat] of coordinates) {
      const p = projectPoint(lng, lat, cameraLng, cameraLat, zoom);
      if (p.z <= 0 || p.x < -100 || p.x > 740 || p.y < -100 || p.y > 740) { visible = false; continue; }
      path += `${visible ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      visible = true;
    }
    return path;
  };
  let grid = '';
  if (zoom > 4) {
    for (let lat = 30; lat <= 75; lat += 5) grid += line(Array.from({length: 31}, (_, i) => [-30+i*2,lat]));
    for (let lng = -30; lng <= 30; lng += 5) grid += line(Array.from({length: 26}, (_, i) => [lng,25+i*2]));
  } else {
    for (let lat = -60; lat <= 60; lat += 30) grid += line(Array.from({length: 121}, (_, i) => [-180+i*3,lat]));
    for (let lng = -180; lng < 180; lng += 30) grid += line(Array.from({length: 61}, (_, i) => [lng,-90+i*3]));
  }
  const coast = zoom > 1.5 ? region.shores.map(line).join('') : '';
  return {paths, grid, detail, coast};
}
