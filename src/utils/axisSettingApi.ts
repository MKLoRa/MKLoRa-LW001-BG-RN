import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';
import {
  type AxisSettingState,
  SAVE_VALIDATION_MSG_AXIS,
  validateAxisSetting,
} from './axisSettingModel';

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

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

/** 对齐 MKBGAxisSettingsModel readDataWithSucBlock 顺序 */
export async function readAxisSettings(): Promise<AxisSettingState> {
  await ensureBle();
  
  // 读取三轴唤醒条件
  const wakeupRes = await readStep('Read Wakeup Conditions Error', () =>
    readPromise(MKBGInterface.read_three_axis_wakeup_conditions as ReadFn),
  );
  
  // 读取三轴运动参数
  const motionRes = await readStep('Read Motion Parameters Error', () =>
    readPromise(MKBGInterface.read_three_axis_motion_parameters as ReadFn),
  );
  
  // 读取震动阈值
  const vibrationRes = await readStep('Read Vibration Thresholds Error', () =>
    readPromise(MKBGInterface.read_vibration_thresholds as ReadFn),
  );
  
  return {
    wakeupThreshold: strField(wakeupRes, 'threshold') || '1',
    wakeupDuration: strField(wakeupRes, 'duration') || '1',
    motionThreshold: strField(motionRes, 'threshold') || '10',
    motionDuration: strField(motionRes, 'duration') || '1',
    shockThresholds: strField(vibrationRes, 'threshold') || '10',
  };
}

/** 对齐 MKBGAxisSettingsModel configDataWithSucBlock 顺序 */
export async function configAxisSettings(state: AxisSettingState): Promise<void> {
  if (!validateAxisSetting(state)) {
    throw new Error(SAVE_VALIDATION_MSG_AXIS);
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const wt = parseInt(state.wakeupThreshold, 10);
  const wd = parseInt(state.wakeupDuration, 10);
  const mt = parseInt(state.motionThreshold, 10);
  const md = parseInt(state.motionDuration, 10);
  const sh = parseInt(state.shockThresholds, 10);

  // 配置三轴唤醒条件（需要两个参数：threshold 和 duration）
  await readStep('Config Wakeup Conditions Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configThreeAxisWakeupConditions(wt, wd, s, f),
    ).then(() => ({})),
  );

  // 配置三轴运动参数（需要两个参数：threshold 和 duration）
  await readStep('Config Motion Parameters Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configThreeAxisMotionParameters(mt, md, s, f),
    ).then(() => ({})),
  );

  // 配置震动阈值（只需要一个参数：threshold）
  await readStep('Config Vibration Thresholds Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configVibrationThresholds(sh, s, f),
    ).then(() => ({})),
  );
}
