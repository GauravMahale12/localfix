export const LAUNCH = { name: "Nashik", lat: 19.9975, lng: 73.7898, radiusKm: 25 };

const toRad = (deg: number) => (deg * Math.PI) / 180;

// Haversine distance in km
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function inLaunchArea(lat: number, lng: number) {
  return distanceKm(lat, lng, LAUNCH.lat, LAUNCH.lng) <= LAUNCH.radiusKm;
}