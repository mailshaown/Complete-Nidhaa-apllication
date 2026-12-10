export type CalcMethodId =
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'UmmAlQura'
  | 'Karachi'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Turkey'
  | 'Tehran';

export interface CityLocation {
  id: string;
  name: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  defaultMethod: CalcMethodId;
}

export const CITIES: CityLocation[] = [
  { id: 'makkah', name: 'Makkah', country: 'Saudi Arabia', region: 'Middle East', lat: 21.4225, lng: 39.8262, defaultMethod: 'UmmAlQura' },
  { id: 'madinah', name: 'Madinah', country: 'Saudi Arabia', region: 'Middle East', lat: 24.4672, lng: 39.6112, defaultMethod: 'UmmAlQura' },
  { id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', region: 'Middle East', lat: 24.7136, lng: 46.6753, defaultMethod: 'UmmAlQura' },
  { id: 'jeddah', name: 'Jeddah', country: 'Saudi Arabia', region: 'Middle East', lat: 21.4858, lng: 39.1925, defaultMethod: 'UmmAlQura' },
  { id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', region: 'Middle East', lat: 25.2048, lng: 55.2708, defaultMethod: 'Dubai' },
  { id: 'abu-dhabi', name: 'Abu Dhabi', country: 'United Arab Emirates', region: 'Middle East', lat: 24.4539, lng: 54.3773, defaultMethod: 'Dubai' },
  { id: 'doha', name: 'Doha', country: 'Qatar', region: 'Middle East', lat: 25.2854, lng: 51.531, defaultMethod: 'Qatar' },
  { id: 'kuwait-city', name: 'Kuwait City', country: 'Kuwait', region: 'Middle East', lat: 29.3759, lng: 47.9774, defaultMethod: 'Kuwait' },
  { id: 'amman', name: 'Amman', country: 'Jordan', region: 'Middle East', lat: 31.9454, lng: 35.9284, defaultMethod: 'MuslimWorldLeague' },
  { id: 'jerusalem', name: 'Jerusalem', country: 'Palestine', region: 'Middle East', lat: 31.7767, lng: 35.2345, defaultMethod: 'MuslimWorldLeague' },
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey', region: 'Europe & Eurasia', lat: 41.0082, lng: 28.9784, defaultMethod: 'Turkey' },
  { id: 'ankara', name: 'Ankara', country: 'Turkey', region: 'Europe & Eurasia', lat: 39.9334, lng: 32.8597, defaultMethod: 'Turkey' },
  { id: 'cairo', name: 'Cairo', country: 'Egypt', region: 'Africa', lat: 30.0444, lng: 31.2357, defaultMethod: 'Egyptian' },
  { id: 'alexandria', name: 'Alexandria', country: 'Egypt', region: 'Africa', lat: 31.2001, lng: 29.9187, defaultMethod: 'Egyptian' },
  { id: 'casablanca', name: 'Casablanca', country: 'Morocco', region: 'Africa', lat: 33.5731, lng: -7.5898, defaultMethod: 'MuslimWorldLeague' },
  { id: 'fez', name: 'Fez', country: 'Morocco', region: 'Africa', lat: 34.0181, lng: -5.0078, defaultMethod: 'MuslimWorldLeague' },
  { id: 'tunis', name: 'Tunis', country: 'Tunisia', region: 'Africa', lat: 36.8065, lng: 10.1815, defaultMethod: 'MuslimWorldLeague' },
  { id: 'algiers', name: 'Algiers', country: 'Algeria', region: 'Africa', lat: 36.7538, lng: 3.0588, defaultMethod: 'MuslimWorldLeague' },
  { id: 'lagos', name: 'Lagos', country: 'Nigeria', region: 'Africa', lat: 6.5244, lng: 3.3792, defaultMethod: 'Egyptian' },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', region: 'Africa', lat: -1.2921, lng: 36.8219, defaultMethod: 'Egyptian' },
  { id: 'cape-town', name: 'Cape Town', country: 'South Africa', region: 'Africa', lat: -33.9249, lng: 18.4241, defaultMethod: 'MuslimWorldLeague' },
  { id: 'new-york', name: 'New York', country: 'United States', region: 'North America', lat: 40.7128, lng: -74.006, defaultMethod: 'NorthAmerica' },
  { id: 'los-angeles', name: 'Los Angeles', country: 'United States', region: 'North America', lat: 34.0522, lng: -118.2437, defaultMethod: 'NorthAmerica' },
  { id: 'san-francisco', name: 'San Francisco', country: 'United States', region: 'North America', lat: 37.7749, lng: -122.4194, defaultMethod: 'NorthAmerica' },
  { id: 'chicago', name: 'Chicago', country: 'United States', region: 'North America', lat: 41.8781, lng: -87.6298, defaultMethod: 'NorthAmerica' },
  { id: 'houston', name: 'Houston', country: 'United States', region: 'North America', lat: 29.7604, lng: -95.3698, defaultMethod: 'NorthAmerica' },
  { id: 'dallas', name: 'Dallas', country: 'United States', region: 'North America', lat: 32.7767, lng: -96.797, defaultMethod: 'NorthAmerica' },
  { id: 'dearborn', name: 'Dearborn', country: 'United States', region: 'North America', lat: 42.3223, lng: -83.1763, defaultMethod: 'NorthAmerica' },
  { id: 'washington-dc', name: 'Washington, D.C.', country: 'United States', region: 'North America', lat: 38.9072, lng: -77.0369, defaultMethod: 'NorthAmerica' },
  { id: 'seattle', name: 'Seattle', country: 'United States', region: 'North America', lat: 47.6062, lng: -122.3321, defaultMethod: 'NorthAmerica' },
  { id: 'toronto', name: 'Toronto', country: 'Canada', region: 'North America', lat: 43.6532, lng: -79.3832, defaultMethod: 'NorthAmerica' },
  { id: 'montreal', name: 'Montreal', country: 'Canada', region: 'North America', lat: 45.5017, lng: -73.5673, defaultMethod: 'NorthAmerica' },
  { id: 'vancouver', name: 'Vancouver', country: 'Canada', region: 'North America', lat: 49.2827, lng: -123.1207, defaultMethod: 'NorthAmerica' },
  { id: 'london', name: 'London', country: 'United Kingdom', region: 'Europe & Eurasia', lat: 51.5072, lng: -0.1276, defaultMethod: 'MoonsightingCommittee' },
  { id: 'birmingham', name: 'Birmingham', country: 'United Kingdom', region: 'Europe & Eurasia', lat: 52.4862, lng: -1.8904, defaultMethod: 'MoonsightingCommittee' },
  { id: 'manchester', name: 'Manchester', country: 'United Kingdom', region: 'Europe & Eurasia', lat: 53.4808, lng: -2.2426, defaultMethod: 'MoonsightingCommittee' },
  { id: 'paris', name: 'Paris', country: 'France', region: 'Europe & Eurasia', lat: 48.8566, lng: 2.3522, defaultMethod: 'MuslimWorldLeague' },
  { id: 'berlin', name: 'Berlin', country: 'Germany', region: 'Europe & Eurasia', lat: 52.52, lng: 13.405, defaultMethod: 'MuslimWorldLeague' },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', region: 'Europe & Eurasia', lat: 52.3676, lng: 4.9041, defaultMethod: 'MuslimWorldLeague' },
  { id: 'madrid', name: 'Madrid', country: 'Spain', region: 'Europe & Eurasia', lat: 40.4168, lng: -3.7038, defaultMethod: 'MuslimWorldLeague' },
  { id: 'cordoba', name: 'Cordoba', country: 'Spain', region: 'Europe & Eurasia', lat: 37.8882, lng: -4.7794, defaultMethod: 'MuslimWorldLeague' },
  { id: 'sarajevo', name: 'Sarajevo', country: 'Bosnia & Herzegovina', region: 'Europe & Eurasia', lat: 43.8563, lng: 18.4131, defaultMethod: 'MuslimWorldLeague' },
  { id: 'stockholm', name: 'Stockholm', country: 'Sweden', region: 'Europe & Eurasia', lat: 59.3293, lng: 18.0686, defaultMethod: 'MuslimWorldLeague' },
  { id: 'karachi', name: 'Karachi', country: 'Pakistan', region: 'South Asia', lat: 24.8607, lng: 67.0011, defaultMethod: 'Karachi' },
  { id: 'lahore', name: 'Lahore', country: 'Pakistan', region: 'South Asia', lat: 31.5204, lng: 74.3587, defaultMethod: 'Karachi' },
  { id: 'islamabad', name: 'Islamabad', country: 'Pakistan', region: 'South Asia', lat: 33.6844, lng: 73.0479, defaultMethod: 'Karachi' },
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', region: 'South Asia', lat: 23.8103, lng: 90.4125, defaultMethod: 'Karachi' },
  { id: 'chittagong', name: 'Chattogram', country: 'Bangladesh', region: 'South Asia', lat: 22.3569, lng: 91.7832, defaultMethod: 'Karachi' },
  { id: 'delhi', name: 'New Delhi', country: 'India', region: 'South Asia', lat: 28.6139, lng: 77.209, defaultMethod: 'Karachi' },
  { id: 'mumbai', name: 'Mumbai', country: 'India', region: 'South Asia', lat: 19.076, lng: 72.8777, defaultMethod: 'Karachi' },
  { id: 'hyderabad', name: 'Hyderabad', country: 'India', region: 'South Asia', lat: 17.385, lng: 78.4867, defaultMethod: 'Karachi' },
  { id: 'kuala-lumpur', name: 'Kuala Lumpur', country: 'Malaysia', region: 'Southeast Asia', lat: 3.139, lng: 101.6869, defaultMethod: 'Singapore' },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', region: 'Southeast Asia', lat: 1.3521, lng: 103.8198, defaultMethod: 'Singapore' },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonesia', region: 'Southeast Asia', lat: -6.2088, lng: 106.8456, defaultMethod: 'Singapore' },
  { id: 'surabaya', name: 'Surabaya', country: 'Indonesia', region: 'Southeast Asia', lat: -7.2575, lng: 112.7521, defaultMethod: 'Singapore' },
  { id: 'bandung', name: 'Bandung', country: 'Indonesia', region: 'Southeast Asia', lat: -6.9175, lng: 107.6191, defaultMethod: 'Singapore' },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', region: 'East Asia', lat: 35.6762, lng: 139.6503, defaultMethod: 'MuslimWorldLeague' },
  { id: 'seoul', name: 'Seoul', country: 'South Korea', region: 'East Asia', lat: 37.5665, lng: 126.978, defaultMethod: 'MuslimWorldLeague' },
  { id: 'sydney', name: 'Sydney', country: 'Australia', region: 'Oceania', lat: -33.8688, lng: 151.2093, defaultMethod: 'MuslimWorldLeague' },
  { id: 'melbourne', name: 'Melbourne', country: 'Australia', region: 'Oceania', lat: -37.8136, lng: 144.9631, defaultMethod: 'MuslimWorldLeague' },
  { id: 'auckland', name: 'Auckland', country: 'New Zealand', region: 'Oceania', lat: -36.8509, lng: 174.7645, defaultMethod: 'MuslimWorldLeague' },
  { id: 'tehran', name: 'Tehran', country: 'Iran', region: 'Middle East', lat: 35.6892, lng: 51.389, defaultMethod: 'Tehran' },
  { id: 'tashkent', name: 'Tashkent', country: 'Uzbekistan', region: 'Europe & Eurasia', lat: 41.2995, lng: 69.2401, defaultMethod: 'MuslimWorldLeague' },
  { id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', region: 'South America', lat: -23.5505, lng: -46.6333, defaultMethod: 'MuslimWorldLeague' },
];

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function findNearestCity(lat: number, lng: number): { city: CityLocation; distanceKm: number } {
  let closest = CITIES[0];
  let minDist = Infinity;
  for (const city of CITIES) {
    const dist = haversineDistanceKm(lat, lng, city.lat, city.lng);
    if (dist < minDist) {
      minDist = dist;
      closest = city;
    }
  }
  return { city: closest, distanceKm: minDist };
}
