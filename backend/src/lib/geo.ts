import { env } from "../config/env.js";

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

// Haversine formula: straight-line distance between two coordinates in km
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function isInLaunchArea(lat: number, lng: number) {
  return distanceKm(lat, lng, env.LAUNCH_CENTER_LAT, env.LAUNCH_CENTER_LNG) <= env.LAUNCH_RADIUS_KM;
}