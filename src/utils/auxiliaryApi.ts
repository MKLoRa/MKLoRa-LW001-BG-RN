import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {PositioningStrategy} from '../sdk/MKBGSDKDefines';

import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';
import {
  type DownlinkState,
  type ManDownState,
  type ActiveSateCountState,
  validateManDown,
  clampStrategy,
  validateActiveState,
  SAVE_VALIDATION_MSG_AUXILIARY,
} from './auxiliaryModel';
import {
  type ShockDetectionState,
  validateShockDetection
} from './auxiliaryModel'

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function intField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  const n = parseInt(String(v ?? '0'), 10);
  return Number.isNaN(n) ? 0 : n;
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

export async function readDownlink(): Promise<DownlinkState> {
  await ensureBle();
  const res = await readStep('Read Positioning Strategy Error', () =>
    readPromise(MKBGInterface.read_downlink_for_positioning_strategy as ReadFn),
  );
  return {strategy: intField(res, 'strategy')};
}

export async function configDownlink(strategy: number): Promise<void> {
  await ensureBle();
  await readStep('Config Positioning Strategy Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configDownlinkForPositioningStrategy(
        clampStrategy(strategy),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

export async function readManDown(): Promise<ManDownState> {
  await ensureBle();
  const detRes = await readStep('Read Man Down Detection Error', () =>
    readPromise(MKBGInterface.read_man_down_detection as ReadFn),
  );
  const timeoutRes = await readStep('Read Detection Timeout Error', () =>
    readPromise(MKBGInterface.read_idle_detection_timeout as ReadFn),
  );
  return {
    detection: boolField(detRes, 'isOn'),
    timeout: strField(timeoutRes, 'interval') || '30',
  };
}

export async function configManDown(state: ManDownState): Promise<void> {
  if (!validateManDown(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Man Down Detection Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configManDownDetectionStatus(state.detection, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Detection Timeout Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configIdleDetectionTimeout(
        parseInt(state.timeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}


/**
 * 读取 Tamper Alarm 状态
 * 对齐 iOS MKBGInterface bg_readTamperAlarmStatusWithSucBlock
 */
export async function readTamperAlarm(): Promise<{isOn: boolean}> {
  await ensureBle();
  const res = await readStep('Read Tamper Alarm Status Error', () =>
    readPromise(MKBGInterface.read_tamper_alarm_status as ReadFn),
  );
  return {isOn: boolField(res, 'isOn')};
}

/**
 * 配置 Tamper Alarm 状态
 * 对齐 iOS MKBGInterface bg_configTamperAlarm:sucBlock:failedBlock:
 */
export async function configTamperAlarm(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Tamper Alarm Status Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTamperAlarm(isOn, s, f),
    ).then(() => ({})),
  );
}

/**
 * 读取 Shock Detection 配置
 * 对齐 iOS MKBGVibrationController
 */
export async function readShockDetection(): Promise<ShockDetectionState> {
  await ensureBle();
  
  // 读取开关状态
  const statusRes = await readStep('Read Shock Detection Status Error', () =>
    readPromise(MKBGInterface.read_vibration_detection_status as ReadFn),
  );
  
  // 读取上报间隔
  const intervalRes = await readStep('Read Report Interval Error', () =>
    readPromise(MKBGInterface.read_vibration_detection_report_interval as ReadFn),
  );
  
  // 读取超时时间
  const timeoutRes = await readStep('Read Shock Timeout Error', () =>
    readPromise(MKBGInterface.read_vibration_timeout as ReadFn),
  );
  
  return {
    detection: boolField(statusRes, 'isOn'),
    interval: strField(intervalRes, 'interval') || '30',
    timeout: strField(timeoutRes, 'interval') || '3',
  };
}

/**
 * 配置 Shock Detection
 * 对齐 iOS MKBGVibrationController configDataWithSucBlock
 */
export async function configShockDetection(state: ShockDetectionState): Promise<void> {
  if (!validateShockDetection(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  
  await ensureBle();
  
  // 配置开关状态
  await readStep('Config Shock Detection Status Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configVibrationDetectionStatus(state.detection, s, f),
    ).then(() => ({})),
  );
  
  // 配置上报间隔
  await readStep('Config Report Interval Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configVibrationDetectionReportInterval(
        parseInt(state.interval, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
  
  // 配置超时时间
  await readStep('Config Shock Timeout Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configVibrationTimeout(
        parseInt(state.timeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

/**
 * 重置 Idle Status
 * 对齐 iOS MKBGInterface bg_configIdleStutasReset
 */
export async function configIdleStatusReset(): Promise<void> {
  await ensureBle();
  await readStep('Config Idle Status Reset Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configIdleStutasReset(s, f),
    ).then(() => ({})),
  );
}

export async function readActiveStateCount(): Promise<ActiveSateCountState> {
  await ensureBle();
  const activeStateCountRes = await readStep('Read Active State Count Error', () =>
    readPromise(MKBGInterface.read_active_state_count_status as ReadFn),
  );
  const timeoutRes = await readStep('Read Active State Timeout Error', () =>
    readPromise(MKBGInterface.read_active_state_timeout as ReadFn),
  );
  return {
    activeStateCount: boolField(activeStateCountRes, 'isOn'),
    timeout: strField(timeoutRes, 'interval') || '30',
  };
}

export async function configActiveStateCount(state: ActiveSateCountState): Promise<void> {
  if (!validateActiveState(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AUXILIARY);
  }
  await ensureBle();
  await readStep('Config Active State Count Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configActiveStateCountStatus(state.activeStateCount, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Detection Timeout Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configActiveStateTimeout(
        parseInt(state.timeout, 10),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}