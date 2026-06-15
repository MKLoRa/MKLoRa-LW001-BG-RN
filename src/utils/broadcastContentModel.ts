import {TxPower} from '../sdk/MKBGSDKDefines';

import {checkHexCharacter, isAsciiString} from '../utils/BleHexUtils';


export type BroadcastSettingsState = {
  advName: string;
  uuid: string;
  major: string;
  minor: string;
  measuredPower: number,
  txPower: TxPower;
};

export const SAVE_VALIDATION_MSG_BLE_SETTINGS =
  'Opps！Save failed. Please check the input characters and try again.';

/** 对齐 BG mk_bg_deviceTxPower：(-40,-20,-16,-12,-8,-4,0,+3,+4) */
export const BG_BLE_TX_POWER_LEVELS: readonly TxPower[] = [
  TxPower.Neg40dBm,
  TxPower.Neg20dBm,
  TxPower.Neg16dBm,
  TxPower.Neg12dBm,
  TxPower.Neg8dBm,
  TxPower.Neg4dBm,
  TxPower.dBm0,
  TxPower.dBm2,
  TxPower.dBm3,
  TxPower.dBm4,
  TxPower.dBm5,
  TxPower.dBm6,
  TxPower.dBm7,
  TxPower.dBm8,
] as const;

const BG_BLE_TX_POWER_LABELS = [
  '-40dBm',
  '-20dBm',
  '-16dBm',
  '-12dBm',
  '-8dBm',
  '-4dBm',
  '0dBm',
  '2dBm',
  '3dBm',
  '4dBm',
  '5dBm',
  '6dBm',
  '7dBm',
  '8dBm',
] as const;

export function pbBleTxPowerIndex(power: TxPower): number {
  const idx = BG_BLE_TX_POWER_LEVELS.indexOf(power);
  return idx >= 0 ? idx : 5;
}

export function pbBleTxPowerFromIndex(index: number): TxPower {
  return BG_BLE_TX_POWER_LEVELS[index] ?? TxPower.Neg4dBm;
}

export function txPowerLabel(power: TxPower): string {
  const idx = pbBleTxPowerIndex(power);
  return BG_BLE_TX_POWER_LABELS[idx] ?? '0dBm';
}

/** 设备读回为 dBm 文案（MKBGTaskAdopter fetchTxPowerValueString） */
export function txPowerFromLabel(label: string): TxPower {
  const idx = BG_BLE_TX_POWER_LABELS.indexOf(
    label as (typeof BG_BLE_TX_POWER_LABELS)[number],
  );
  return pbBleTxPowerFromIndex(idx >= 0 ? idx : 5);
}

export function validateBroadcastContent(state: BroadcastSettingsState): boolean {
  if (state.advName.length > 13 || !isAsciiString(state.advName)) {
      return false;
    }

  if (state.uuid.length != 32 || !checkHexCharacter(state.uuid)) {
      return false;
  }

  const major = parseInt(state.major, 10);
  if (!state.major || Number.isNaN(major) || major < 0 || major > 65535) {
    return false;
  }
  const minor = parseInt(state.minor, 10);
  if (!state.minor || Number.isNaN(minor) || minor < 0 || minor > 65535) {
    return false;
  }

  if (state.measuredPower < -127 || state.measuredPower > 0) {
    return false;
  }
  
  return true;
}

export function validateBleSettingsOrMessage(
  state: BroadcastSettingsState,
): string | null {
  if (!validateBroadcastContent(state)) {
    return SAVE_VALIDATION_MSG_BLE_SETTINGS;
  }
  return null;
}
