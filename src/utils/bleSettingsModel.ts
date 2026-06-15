import {PHYMode} from '../sdk/MKBGSDKDefines';

export type BleSettingsState = {
  beaconModeIsOn: boolean;
  connectable: boolean;
  advInterval: string;
  broadcastTimeout: string;
  phy: number;
};

export const SAVE_VALIDATION_MSG_BLE_SETTINGS =
  'Opps！Save failed. Please check the input characters and try again.';

export function validateBleSettings(state: BleSettingsState): boolean {
  if (state.beaconModeIsOn) {
    const interval = parseInt(state.advInterval, 10);
    if (!state.advInterval || Number.isNaN(interval) || interval < 1 || interval > 100) {
      return false;
    }
  } else {
    const timeout = parseInt(state.broadcastTimeout, 10);
    if (!state.broadcastTimeout || Number.isNaN(timeout) || timeout < 1 || timeout > 60) {
      return false;
    }
  }
  if (state.phy < 0 || state.phy > 3) {
    return false;
  }
  return true;
}

export function validateBleSettingsOrMessage(
  state: BleSettingsState,
): string | null {
  if (!validateBleSettings(state)) {
    return SAVE_VALIDATION_MSG_BLE_SETTINGS;
  }
  return null;
}