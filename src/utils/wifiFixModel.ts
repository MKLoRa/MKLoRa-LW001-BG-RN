/** LW001-BG WIFI Fix（对齐 MKBGWifiPositionDataModel） */

export type WifiFixState = {
  timeout: string;
  number: string;
};

export const DEFAULT_WIFI_FIX: WifiFixState = {
  timeout: '1',
  number: '1',
};

export const SAVE_VALIDATION_MSG_WIFI =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateWifiFix(s: WifiFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const n = parseInt(s.number, 10);
  if (!s.timeout || t < 1 || t > 5) {
    return false;
  }
  if (!s.number || n < 1 || n > 5) {
    return false;
  }
  return true;
}
