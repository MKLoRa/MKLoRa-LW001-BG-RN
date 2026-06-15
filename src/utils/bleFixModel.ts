/** LW001-BG Bluetooth Fix（对齐 MKBGBlePositionDataModel） */

export type BleFixState = {
  timeout: string;
  number: string;
  conditionAIsOn: boolean;
  conditionBIsOn: boolean;
  /** true = OR, false = AND；仅当 A、B 均开启时可配置 */
  abIsOr: boolean;
};

export const DEFAULT_BLE_FIX: BleFixState = {
  timeout: '5',
  number: '3',
  conditionAIsOn: false,
  conditionBIsOn: false,
  abIsOr: true,
};

export const SAVE_VALIDATION_MSG_BLE =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateBleFix(s: BleFixState): boolean {
  const t = parseInt(s.timeout, 10);
  const n = parseInt(s.number, 10);
  if (!s.timeout || t < 1 || t > 10) {
    return false;
  }
  if (!s.number || n < 1 || n > 5) {
    return false;
  }
  return true;
}

export function logicalRelationshipLabel(abIsOr: boolean): string {
  return abIsOr ? 'OR' : 'AND';
}
