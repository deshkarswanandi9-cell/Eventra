import QRCode from 'qrcode';

/**
 * Returns the canonical event identifier used in registration URLs.
 * Prefers the persisted Supabase UUID (dbId) when available, falling back to event code/id.
 */
export function getEventIdentifier(event) {
  if (!event) return '';
  return String(event.dbId || event.id || '').trim();
}

/**
 * Builds the public registration URL for a specific event using the active
 * deployed origin (or VITE_PUBLIC_APP_URL if explicitly configured).
 */
export function getEventRegistrationUrl(eventOrId) {
  const eventId =
    typeof eventOrId === 'string'
      ? eventOrId.trim()
      : getEventIdentifier(eventOrId);

  if (!eventId) return '';

  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_APP_URL
      ? String(import.meta.env.VITE_PUBLIC_APP_URL).replace(/\/+$/, '')
      : '';

  const browserOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin.replace(/\/+$/, '')
      : '';

  const baseUrl = envBase || browserOrigin;
  const path = `/register/event/${encodeURIComponent(eventId)}`;
  return baseUrl ? `${baseUrl}${path}` : path;
}

/**
 * Generates a high-contrast PNG data URL QR code for the given URL.
 * Uses error correction level M and a quiet zone margin for reliable mobile and PDF scanning.
 */
export async function generateEventQrDataUrl(registrationUrl) {
  if (!registrationUrl) return '';
  return QRCode.toDataURL(registrationUrl, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#252525',
      light: '#ffffff'
    }
  });
}
