import type { Property } from '../types/database';

/**
 * Safely parse a coordinate input into a finite number, or null if empty/invalid.
 */
export function parseCoordinate(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isFinite(num) ? num : null;
}

/**
 * Validate latitude [-90, 90] and longitude [-180, 180] pair.
 */
export function isValidCoordinates(latitude?: number | null, longitude?: number | null): boolean {
  const lat = parseCoordinate(latitude);
  const lng = parseCoordinate(longitude);
  if (lat === null || lng === null) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

/**
 * Validate whether a string is a well-formed HTTP or HTTPS URL.
 */
export function isValidHttpUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Check whether a URL is a Google Maps shortened link (cannot be embedded in an iframe directly).
 */
export function isShortGoogleMapsUrl(url?: string | null): boolean {
  if (!isValidHttpUrl(url)) return false;
  try {
    const parsed = new URL(url!.trim());
    const host = parsed.hostname.toLowerCase();
    return host === 'maps.app.goo.gl' || (host === 'goo.gl' && parsed.pathname.startsWith('/maps'));
  } catch {
    return false;
  }
}

function isGoogleMapsDomain(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'maps.google.com' ||
    host.includes('.google.') ||
    host.startsWith('google.') ||
    host === 'maps.app.goo.gl' ||
    host === 'goo.gl'
  );
}

/**
 * Extract latitude and longitude from common Google Maps URL formats:
 * - https://www.google.com/maps/@32.9331,73.7264,15z
 * - https://www.google.com/maps/place/.../@32.9331,73.7264,17z/...
 * - https://maps.google.com/?q=32.9331,73.7264
 * - ...!3d32.9331!4d73.7264...
 */
export function extractCoordsFromGoogleMapsUrl(
  url?: string | null
): { latitude: number; longitude: number } | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();

  const patterns = [
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (isValidCoordinates(lat, lng)) {
        return { latitude: lat, longitude: lng };
      }
    }
  }

  return null;
}

/**
 * Build a safe, embeddable Google Maps iframe URL when valid coordinates or
 * an embeddable Google Maps URL exist. Returns null when no embeddable map
 * can be derived (preventing broken iframes).
 */
export function getGoogleMapsEmbedUrl(
  locationData: Pick<Property, 'google_maps_url' | 'latitude' | 'longitude'>
): string | null {
  const lat = parseCoordinate(locationData.latitude);
  const lng = parseCoordinate(locationData.longitude);

  if (lat !== null && lng !== null && isValidCoordinates(lat, lng)) {
    return `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
  }

  const rawUrl = locationData.google_maps_url?.trim();
  if (!rawUrl || !isValidHttpUrl(rawUrl)) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (!isGoogleMapsDomain(parsed.hostname)) {
      return null;
    }

    if (
      parsed.pathname.includes('/maps/embed') ||
      parsed.searchParams.get('output') === 'embed'
    ) {
      return rawUrl;
    }

    const extracted = extractCoordsFromGoogleMapsUrl(rawUrl);
    if (extracted) {
      return `https://www.google.com/maps?q=${extracted.latitude},${extracted.longitude}&z=15&output=embed`;
    }

    if (isShortGoogleMapsUrl(rawUrl)) {
      return null;
    }

    const queryParam = parsed.searchParams.get('q') || parsed.searchParams.get('query');
    if (queryParam && queryParam.trim()) {
      return `https://www.google.com/maps?q=${encodeURIComponent(queryParam.trim())}&z=15&output=embed`;
    }

    const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/);
    if (placeMatch && placeMatch[1]) {
      const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
      if (placeName) {
        return `https://www.google.com/maps?q=${encodeURIComponent(placeName)}&z=15&output=embed`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Build the external "Open in Google Maps" URL from google_maps_url or coordinates.
 * Returns null if neither a valid map URL nor valid coordinates exist.
 */
export function getGoogleMapsExternalUrl(
  locationData: Pick<Property, 'google_maps_url' | 'latitude' | 'longitude'>
): string | null {
  const rawUrl = locationData.google_maps_url?.trim();
  if (rawUrl && isValidHttpUrl(rawUrl)) {
    return rawUrl;
  }

  const lat = parseCoordinate(locationData.latitude);
  const lng = parseCoordinate(locationData.longitude);
  if (lat !== null && lng !== null && isValidCoordinates(lat, lng)) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }

  return null;
}

/**
 * Format the best available full address for display on Property Details.
 */
export function getPropertyDisplayAddress(
  property: Pick<Property, 'address' | 'location' | 'city'>
): string {
  if (property.address && property.address.trim()) {
    return property.address.trim();
  }
  return `${property.location}, ${property.city}, Punjab`;
}
