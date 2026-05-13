/**
 * Geofence utility — Haversine distance formula
 * Calculates the great-circle distance between two GPS coordinates in meters.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Calculates the distance in meters between two lat/lng points using the Haversine formula.
 */
export function getDistanceMeters(
lat1: number,
lon1: number,
lat2: number,
lon2: number)
: number {
  const R = 6371000; // Earth's radius in meters
  const toRad = (deg: number) => deg * Math.PI / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
  Math.sin(dLat / 2) ** 2 +
  Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Checks if a student's position is within a class's geofence radius.
 */
export function isWithinGeofence(
studentPos: Coordinates,
classPos: Coordinates,
radiusMeters: number)
: {withinRange: boolean;distance: number;} {
  const distance = getDistanceMeters(
    studentPos.latitude,
    studentPos.longitude,
    classPos.latitude,
    classPos.longitude
  );
  return {
    withinRange: distance <= radiusMeters,
    distance
  };
}