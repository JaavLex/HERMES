// Swiss coordinate system utilities
// Converts between WGS84 (lat/lng) and Swiss LV95 (CH1903+ / LV95) coordinates

/**
 * Converts WGS84 coordinates to Swiss LV95 coordinates
 * @param lat WGS84 latitude
 * @param lng WGS84 longitude
 * @returns {east: number, north: number} Swiss LV95 coordinates
 */
export function wgs84ToSwiss(lat: number, lng: number): { east: number; north: number } {
  // Convert decimal degrees to seconds
  const latSec = lat * 3600;
  const lngSec = lng * 3600;

  // Auxiliary values (differences of latitude and longitude relative to Bern in the unit [10000"])
  const latAux = (latSec - 169028.66) / 10000;
  const lngAux = (lngSec - 26782.5) / 10000;

  // Calculate east coordinate
  const east = 2600072.37 + 
    211455.93 * lngAux - 
    10938.51 * lngAux * latAux - 
    0.36 * lngAux * Math.pow(latAux, 2) - 
    44.54 * Math.pow(lngAux, 3);

  // Calculate north coordinate
  const north = 1200147.07 + 
    308807.95 * latAux + 
    3745.25 * Math.pow(lngAux, 2) + 
    76.63 * Math.pow(latAux, 2) - 
    194.56 * Math.pow(lngAux, 2) * latAux + 
    119.79 * Math.pow(latAux, 3);

  return {
    east: Math.round(east),
    north: Math.round(north)
  };
}

/**
 * Converts Swiss LV95 coordinates to WGS84 coordinates
 * @param east Swiss LV95 east coordinate
 * @param north Swiss LV95 north coordinate
 * @returns {lat: number, lng: number} WGS84 coordinates
 */
export function swissToWgs84(east: number, north: number): { lat: number; lng: number } {
  // Auxiliary values
  const eastAux = (east - 2600000) / 1000000;
  const northAux = (north - 1200000) / 1000000;

  // Calculate longitude in seconds
  const lngSec = 2.6779094 + 
    4.728982 * eastAux + 
    0.791484 * eastAux * northAux + 
    0.1306 * eastAux * Math.pow(northAux, 2) - 
    0.0436 * Math.pow(eastAux, 3);

  // Calculate latitude in seconds
  const latSec = 16.9023892 + 
    3.238272 * northAux - 
    0.270978 * Math.pow(eastAux, 2) - 
    0.002528 * Math.pow(northAux, 2) - 
    0.0447 * Math.pow(eastAux, 2) * northAux - 
    0.0140 * Math.pow(northAux, 3);

  // Convert to decimal degrees
  const lat = latSec * 100 / 36;
  const lng = lngSec * 100 / 36;

  return {
    lat: parseFloat(lat.toFixed(6)),
    lng: parseFloat(lng.toFixed(6))
  };
}

/**
 * Formats Swiss coordinates for display
 */
export function formatSwissCoordinates(east: number, north: number): string {
  return `${east.toLocaleString()} / ${north.toLocaleString()}`;
}
