import {PositioningStrategy} from '../sdk/MKBGSDKDefines';

export const SAVE_VALIDATION_MSG_AUXILIARY =
  'Opps！Save failed. Please check the input characters and try again.';

export const ALARM_TYPE_OPTIONS = ['NO', 'Alert', 'SOS'] as const;

export const ALERT_TRIGGER_MODE_OPTIONS = [
  'Single Click',
  'Double Click',
  'Long Press 1s',
  'Long Press 2s',
  'Long Press 3s',
  'Long Press 4s',
  'Long Press 5s',
] as const;

export const SOS_TRIGGER_MODE_OPTIONS = [
  'Double Click',
  'Triple Click',
  'Long Press 1s',
  'Long Press 2s',
  'Long Press 3s',
  'Long Press 4s',
  'Long Press 5s',
] as const;

export type DownlinkState = {strategy: number};

export type ManDownState = {
  detection: boolean;
  timeout: string;
};

export interface ShockDetectionState {
  detection: boolean;      // Shock Detection 开关状态
  interval: string;        // Report Interval 3~255 s
  timeout: string;         // Shock Timeout 1~20 s
}

export interface ActiveSateCountState {
  activeStateCount: boolean;      // Active State Count 开关状态
  timeout: string;         // Active State Timeout 1~86400 s
}

export function validateManDown(state: ManDownState): boolean {
  const timeout = parseInt(state.timeout, 10);
  if (
    !state.timeout ||
    Number.isNaN(timeout) ||
    timeout < 1 ||
    timeout > 8760
  ) {
    return false;
  }
  return true;
}

export function clampStrategy(index: number): PositioningStrategy {
  if (index < 0 || index > PositioningStrategy.BleAndGps) {
    return PositioningStrategy.BLE;
  }
  return index as PositioningStrategy;
}

export function validateShockDetection(state: ShockDetectionState): boolean {
  const intervalNum = parseInt(state.interval, 10);
  const timeoutNum = parseInt(state.timeout, 10);
  
  if (isNaN(intervalNum) || intervalNum < 3 || intervalNum > 255) {
    return false;
  }
  if (isNaN(timeoutNum) || timeoutNum < 1 || timeoutNum > 20) {
    return false;
  }
  return true;
}

export function validateActiveState(state: ActiveSateCountState): boolean {
  const timeoutNum = parseInt(state.timeout, 10);
  
  if (isNaN(timeoutNum) || timeoutNum < 1 || timeoutNum > 86400) {
    return false;
  }
  return true;
}
