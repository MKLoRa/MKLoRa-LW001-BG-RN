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

export type OnOffSettingsState = {
  method: number;           // ON/Off Method: 0=Multiple approaches, 1=Continuous approach
  offByMagnet: boolean;     // Off By Magnet 开关
  defaultMode: number;      // Default Mode: 0=OFF, 1=Revert to last mode
  autoPowerOn: boolean;     // Auto Power On 开关 (仅 V2 充电版)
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

function boolField(res: Record<string, unknown>, key: string = 'isOn'): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

function intField(res: Record<string, unknown>, key: string): number {
  const v = res[key];
  if (typeof v === 'number') {
    return v;
  }
  const n = parseInt(String(v ?? '0'), 10);
  return Number.isNaN(n) ? 0 : n;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** 读取 ON/OFF 设置 */
export async function readOnOffSettings(): Promise<OnOffSettingsState> {
  await ensureBle();

  // 读取 Off By Magnet
  const offByMagnetRes = await readStep('Read Off By Magnet Error', () =>
    readPromise(MKBGInterface.read_off_by_magnet_status as ReadFn),
  );

  // 读取 Default Mode
  const defaultModeRes = await readStep('Read Default Mode Error', () =>
    readPromise(MKBGInterface.read_repowered_default_mode as ReadFn),
  );

  let method = 0;
  // 尝试读取 ON/Off Method（固件版本 1.0.7 以上支持）
  try {
    const methodRes = await readStep('Read ON/Off Method Error', () =>
      readPromise(MKBGInterface.read_on_off_method as ReadFn),
    );
    method = intField(methodRes, 'method');
  } catch {
    // 固件版本不支持，忽略
  }

  let autoPowerOn = false;
  // 尝试读取 Auto Power On（V2 充电版支持）
  try {
    const autoPowerOnRes = await readStep('Read Auto Power On Error', () =>
      readPromise(MKBGInterface.read_auto_power_on_after_charging as ReadFn),
    );
    autoPowerOn = boolField(autoPowerOnRes, 'isOn');
  } catch {
    // 设备不支持，忽略
  }

  return {
    method,
    offByMagnet: boolField(offByMagnetRes, 'isOn'),
    defaultMode: intField(defaultModeRes, 'mode'),
    autoPowerOn,
  };
}

/** 配置 ON/Off Method */
export async function configOnOffMethod(method: number): Promise<void> {
  await ensureBle();
  await readStep('Config ON/Off Method Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configOnOffMethod(method, s, f),
    ).then(() => ({})),
  );
}

/** 配置 Off By Magnet */
export async function configOffByMagnet(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Off By Magnet Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configOffByMagnetStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

/** 配置 Default Mode */
export async function configDefaultMode(mode: number): Promise<void> {
  await ensureBle();
  await readStep('Config Default Mode Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configRepoweredDefaultMode(mode, s, f),
    ).then(() => ({})),
  );
}

/** 配置 Auto Power On */
export async function configAutoPowerOn(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Auto Power On Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configAutoPowerOnAfterCharging(isOn, s, f),
    ).then(() => ({})),
  );
}