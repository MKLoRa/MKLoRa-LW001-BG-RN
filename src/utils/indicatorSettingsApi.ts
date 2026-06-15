import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export interface IndicatorSettingsState {
  Tamper: boolean;
  LowPower: boolean;
  InBluetoothFix: boolean;
  BTFixSuccessful: boolean;
  FailToBTFix: boolean;
  InGPSFix: boolean;
  GPSFixsuccessful: boolean;
  FailToGPSFix: boolean;
  InWIFIFix: boolean;
  WIFIFixSuccessful: boolean;
  FailToWIFIFix: boolean;
}

export const DEFAULT_INDICATOR_SETTINGS: IndicatorSettingsState = {
  Tamper: false,
  LowPower: false,
  InBluetoothFix: false,
  BTFixSuccessful: false,
  FailToBTFix: false,
  InGPSFix: false,
  GPSFixsuccessful: false,
  FailToGPSFix: false,
  InWIFIFix: false,
  WIFIFixSuccessful: false,
  FailToWIFIFix: false,
};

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

function boolField(v: unknown): boolean {
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

/**
 * 从返回数据中解析指示灯设置
 * 对齐 iOS MKBGIndicatorSettingsModel readIndicatorSettings
 * 返回数据结构: { indicatorSettings: { Tamper, LowPower, ... } }
 */
function parseIndicatorSettings(res: Record<string, unknown>): IndicatorSettingsState {
  // 获取 indicatorSettings 对象
  const settings = res.indicatorSettings as Record<string, unknown> ?? res;
  
  return {
    Tamper: boolField(settings.Tamper),
    LowPower: boolField(settings.LowPower),
    InBluetoothFix: boolField(settings.InBluetoothFix),
    BTFixSuccessful: boolField(settings.BTFixSuccessful),
    FailToBTFix: boolField(settings.FailToBTFix),
    InGPSFix: boolField(settings.InGPSFix),
    GPSFixsuccessful: boolField(settings.GPSFixsuccessful),
    FailToGPSFix: boolField(settings.FailToGPSFix),
    InWIFIFix: boolField(settings.InWIFIFix),
    WIFIFixSuccessful: boolField(settings.WIFIFixSuccessful),
    FailToWIFIFix: boolField(settings.FailToWIFIFix),
  };
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** 读取指示灯设置 */
export async function readIndicatorSettings(): Promise<IndicatorSettingsState> {
  await ensureBle();
  const res = await readStep('Read Indicator Settings Error', () =>
    readPromise(MKBGInterface.read_indicator_settings as ReadFn),
  );
  return parseIndicatorSettings(res);
}

/** 配置指示灯设置 */
export async function configIndicatorSettings(
  settings: IndicatorSettingsState,
): Promise<void> {
  await ensureBle();
  await readStep('Config Indicator Settings Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configIndicatorSettings(settings, s, f),
    ).then(() => ({})),
  );
}