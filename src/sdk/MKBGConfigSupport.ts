/**
 * MKBG config helpers — shared by MKBGInterfaceConfig (aligned with iOS MKBGInterface+MKBGConfig.m)
 */

import MKBGCentralManager from './MKBGCentralManager';
import {TaskOperationID} from './TaskOperationID';
import {fetchHexValue} from '../utils/BleHexUtils';

export type SucBlock = () => void;
export type FailedBlock = (error: Error) => void;
export type SdkResponse = {msg: string; code: string; result: unknown};

function central() {
  return MKBGCentralManager.shared();
}

function unwrapResult(data: SdkResponse): Record<string, unknown> | undefined {
  const result = data.result;
  if (result && typeof result === 'object') {
    return result as Record<string, unknown>;
  }
  return undefined;
}

export function paramsError(failed?: FailedBlock): void {
  failed?.(new Error('Invalid params'));
}

/** 对齐 iOS [returnData[@"result"][@"success"] boolValue] */
export function isConfigSuccess(result: Record<string, unknown>): boolean {
  const v = result.success;
  return v === true || v === 1 || v === '1' || v === '01';
}

export function configData(
  taskID: TaskOperationID,
  commandData: string,
  suc?: SucBlock,
  failed?: FailedBlock,
): void {
  central().addTaskWithTaskID(
    taskID,
    commandData,
    data => {
      const inner = unwrapResult(data);
      if (!inner || !isConfigSuccess(inner)) {
        failed?.(new Error('Set params failed'));
        return;
      }
      suc?.();
    },
    failed,
  );
}

export function configBool(
  taskID: TaskOperationID,
  isOn: boolean,
  onCmd: string,
  offCmd: string,
  suc?: SucBlock,
  failed?: FailedBlock,
): void {
  configData(taskID, isOn ? onCmd : offCmd, suc, failed);
}

export function passwordToHex(password: string): string {
  let hex = '';
  for (let i = 0; i < password.length; i++) {
    hex += fetchHexValue(password.charCodeAt(i), 1);
  }
  return hex;
}
