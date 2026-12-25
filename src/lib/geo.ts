/**
 * The 69 wilayas as a tile board. West is always on the left, in both
 * languages: a map is not text and must not be mirrored in Arabic.
 * Numbers follow presidential decree 26-206 (Journal Officiel n° 40, 2026).
 */
export const BOARD: readonly (readonly number[])[] = [
  [0, 0, 0, 42, 16, 35, 15, 6, 18, 21, 23, 36],
  [31, 27, 2, 44, 9, 10, 34, 19, 43, 25, 24, 41],
  [46, 29, 48, 38, 26, 67, 28, 60, 5, 4, 40, 12],
  [13, 22, 20, 14, 64, 65, 68, 61, 7, 0, 0, 62],
  [63, 45, 32, 59, 3, 17, 66, 51, 57, 39, 0, 0],
  [0, 8, 69, 0, 0, 47, 0, 30, 55, 0, 0, 0],
  [37, 52, 49, 0, 58, 0, 0, 0, 0, 0, 33, 0],
  [0, 0, 1, 0, 53, 0, 0, 11, 0, 0, 56, 0],
  [0, 0, 0, 50, 0, 0, 0, 54, 0, 0, 0, 0],
];

export type LatLng = { lat: number; lng: number };

export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Opens Google Maps on the exact pin, for navigation from any phone. */
export const mapsUrl = (p: LatLng) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
export const directionsUrl = (p: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

/** Blood Radar: how far each successive wave reaches, in km. */
export const RADAR_STEPS = [15, 30, 60, 120, 250, 500] as const;
export const RADAR_WAVE_MINUTES = 20;
