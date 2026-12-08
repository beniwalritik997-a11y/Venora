export interface CityCenter {
  name: string;
  latitude: number;
  longitude: number;
}

export const DELHI_NCR_CITIES: Record<string, CityCenter> = {
  Delhi: { name: "Delhi", latitude: 28.6139, longitude: 77.209 },
  Gurugram: { name: "Gurugram", latitude: 28.4595, longitude: 77.0266 },
  Noida: { name: "Noida", latitude: 28.5355, longitude: 77.391 },
  Faridabad: { name: "Faridabad", latitude: 28.4089, longitude: 77.3178 },
  Ghaziabad: { name: "Ghaziabad", latitude: 28.6692, longitude: 77.4538 },
  Sonipat: { name: "Sonipat", latitude: 28.9931, longitude: 77.0151 },
};

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
