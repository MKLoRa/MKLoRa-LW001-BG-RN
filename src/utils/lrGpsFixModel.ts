export type LrGpsFixState = {
  timeout: string;
  threshold: string;
  dataType: number;
  positionSystem: number;
  aiding: boolean;
  latitude: string;
  longitude: string;
  ephemerisStart: boolean;
  ephemerisEnd: boolean;
};

export const DEFAULT_LR_GPS_FIX: LrGpsFixState = {
  timeout: '5',
  threshold: '4',
  dataType: 0,
  positionSystem: 0,
  aiding: false,
  latitude: '0',
  longitude: '0',
  ephemerisStart: false,
  ephemerisEnd: false,
};

export const SAVE_VALIDATION_MSG_LR_GPS =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateLrGpsFix(s: LrGpsFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const th = parseInt(s.threshold, 10);
  if (!s.timeout || t < 5 || t > 50) {
    return false;
  }
  if (!s.threshold || th < 4 || th > 10) {
    return false;
  }
  if (s.aiding) {
    const lat = parseInt(s.latitude, 10);
    const lon = parseInt(s.longitude, 10);
    if (Number.isNaN(lat) || lat < -9000000 || lat > 9000000) {
      return false;
    }
    if (Number.isNaN(lon) || lon < -18000000 || lon > 18000000) {
      return false;
    }
  }
  return true;
}
