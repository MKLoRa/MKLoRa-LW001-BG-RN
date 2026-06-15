import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {DeviceMode, LowPowerPrompt, V2LowPowerPrompt} from '../sdk/MKBGSDKDefines';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';
import MKBGConnectModel from '../sdk/MKBGConnectModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type DeviceSettingState = {
  currentTimeZone: number;  // 0~24 对应 UTC-12 ~ UTC+12
  shutdownPayload: boolean;
  lowPowerPayload: boolean;
  lowPowerPrompt: number;    // 0~1 (V1) 或 0~4 (V2)
};

export const LOW_POWER_PROMPT_OPTIONS_V1 = ['5%', '10%'] as const;
export const LOW_POWER_PROMPT_OPTIONS_V2 = ['10%', '20%', '30%', '40%', '50%'] as const;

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

/**
 * 将设备返回的时区值 (-12~12) 转换为显示索引 (0~24)
 * 设备值 -12 -> 索引 0, 设备值 0 -> 索引 12, 设备值 12 -> 索引 24
 */
function timeZoneToIndex(deviceValue: number): number {
  return deviceValue + 12;
}

/**
 * 将显示索引 (0~24) 转换为设备时区值 (-12~12)
 */
function indexToTimeZone(index: number): number {
  return index - 12;
}

function isV2ChargingDevice(): boolean {
  return MKBGConnectModel.shared().deviceType === 2;
}

/** V1/V2 非充电版：索引 0=5%, 1=10% */
function indexToLowPowerPrompt(index: number): LowPowerPrompt {
  return index === 0 ? LowPowerPrompt.FivePercent : LowPowerPrompt.TenPercent;
}

/** 读取设备设置 */
export async function readDeviceSettings(): Promise<DeviceSettingState> {
  await ensureBle();

  const tzRes = await readStep('Read Time Zone Error', () =>
    readPromise(MKBGInterface.read_time_zone as ReadFn),
  );
  const shutdownRes = await readStep('Read Shutdown Payload Error', () =>
    readPromise(MKBGInterface.read_shutdown_payload_status as ReadFn),
  );
  
  const isV2Charging = isV2ChargingDevice();

  let lowPowerPayload = false;
  let lowPowerPrompt = 1;

  if (isV2Charging) {
    const payloadRes = await readStep('Read Low Power Payload Error', () =>
      readPromise(MKBGInterface.read_low_power_payload_status as ReadFn),
    );
    const promptRes = await readStep('Read Low Power Prompt Error', () =>
      readPromise(MKBGInterface.read_low_power_prompt as ReadFn),
    );
    lowPowerPayload = boolField(payloadRes, 'isOn');
    const promptDeviceValue = intField(promptRes, 'prompt');
    lowPowerPrompt =
      promptDeviceValue >= 0 && promptDeviceValue <= 4 ? promptDeviceValue : 1;
  } else {
    const paramsRes = await readStep('Read Low Power Params Error', () =>
      readPromise(MKBGInterface.read_low_power_params as ReadFn),
    );
    lowPowerPayload = boolField(paramsRes, 'isOn');
    const promptDeviceValue = intField(paramsRes, 'prompt');
    lowPowerPrompt = promptDeviceValue === 0 ? 0 : 1;
  }

  const timeZoneDeviceValue = intField(tzRes, 'timeZone');
  
  return {
    currentTimeZone: timeZoneToIndex(timeZoneDeviceValue),
    shutdownPayload: boolField(shutdownRes, 'isOn'),
    lowPowerPayload,
    lowPowerPrompt,
  };
}

/** 配置时区 */
export async function configTimeZone(displayIndex: number): Promise<void> {
  await ensureBle();
  const deviceValue = indexToTimeZone(displayIndex);
  await readStep('Config Time Zone Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTimeZone(deviceValue, s, f),
    ).then(() => ({})),
  );
}

/** 配置关机上报 */
export async function configShutdownPayload(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Shutdown Payload Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configShutdownPayloadStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

/**
 * 配置低电量上报
 * V2 充电版：configLowPowerPayloadStatus
 * V1/V2 非充电版：configLowPowerPayload(isOn, prompt) 组合命令
 */
export async function configLowPowerPayload(
  isOn: boolean,
  promptIndex: number,
): Promise<void> {
  await ensureBle();
  if (isV2ChargingDevice()) {
    await readStep('Config Low Power Payload Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configLowPowerPayloadStatus(isOn, s, f),
      ).then(() => ({})),
    );
    return;
  }
  await readStep('Config Low Power Payload Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configLowPowerPayload(
        isOn,
        indexToLowPowerPrompt(promptIndex),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

/**
 * 配置低电量提示
 * V2 充电版：configLowPowerPrompt
 * V1/V2 非充电版：configLowPowerPayload(isOn, prompt) 组合命令
 */
export async function configLowPowerPrompt(
  displayIndex: number,
  lowPowerPayload: boolean,
): Promise<void> {
  await ensureBle();
  if (isV2ChargingDevice()) {
    await readStep('Config Low Power Prompt Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configLowPowerPrompt(
          displayIndex as V2LowPowerPrompt,
          s,
          f,
        ),
      ).then(() => ({})),
    );
    return;
  }
  await readStep('Config Low Power Prompt Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configLowPowerPayload(
        lowPowerPayload,
        indexToLowPowerPrompt(displayIndex),
        s,
        f,
      ),
    ).then(() => ({})),
  );
}

/** 恢复出厂设置 */
export async function factoryResetDevice(): Promise<void> {
  await ensureBle();
  await readStep('Factory Reset Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.factoryReset(s, f),
    ).then(() => ({})),
  );
}

/** 修改密码 */
export async function changePassword(password: string): Promise<void> {
  if (password.length !== 8) {
    throw new Error('The password should be 8 characters.Please try again.');
  }
  await ensureBle();
  await readStep('Change Password Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configPassword(password, s, f),
    ).then(() => ({})),
  );
}

/** 关机 */
export async function powerOff(): Promise<void> {
  await ensureBle();
  await readStep('Power Off Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configWorkMode(DeviceMode.Off, s, f),
    ).then(() => ({})),
  );
}