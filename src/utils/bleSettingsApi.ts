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
  type BleSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
  validateBleSettings,
} from './bleSettingsModel';
import {
  PHYMode
} from '../sdk/MKBGSDKDefines'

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

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

/** 对齐 MKBGBleSettingsDataModel readWithSucBlock 顺序 */
export async function readBleSettings(): Promise<BleSettingsState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const beaconModeRes = await readStep('Read Beacon Mode Error', () =>
    readPromise(MKBGInterface.read_beacon_mode_status as ReadFn),
  );
  const connectableRes = await readStep('Read Connectable Error', () =>
    readPromise(MKBGInterface.read_device_connectable as ReadFn),
  );
  const advIntervalRes = await readStep('Read ADV Interval Error', () =>
    readPromise(MKBGInterface.read_beacon_adv_interval as ReadFn),
  );
  const timeoutRes = await readStep('Read Broadcast Timeout Error', () =>
    readPromise(MKBGInterface.read_device_broadcast_timeout as ReadFn),
  );
  const phyRes = await readStep('Read Scanning PHY Type Error', () =>
    readPromise(MKBGInterface.read_scanning_phy_type as ReadFn),
  );

  return {
    beaconModeIsOn: boolField(beaconModeRes, 'isOn'),
    connectable: boolField(connectableRes, 'connectable'),
    advInterval: strField(advIntervalRes, 'interval') || '',
    broadcastTimeout: strField(timeoutRes, 'interval') || '',
    phy: numField(phyRes, 'phyType'),
  };
}

/** 对齐 MKBGBleSettingsDataModel configDataWithSucBlock 顺序 */
export async function configBleSettings(state: BleSettingsState): Promise<void> {
  if (!validateBleSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE_SETTINGS);
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const interval = parseInt(state.advInterval, 10);
  const timeout = parseInt(state.broadcastTimeout, 10);

  // 配置 Beacon Mode
  await readStep('Config Beacon Mode Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBeaconModeStatus(state.beaconModeIsOn, s, f),
    ).then(() => ({})),
  );

  if (state.beaconModeIsOn) {
    // 配置 Connectable
    await readStep('Config Connectable Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configDeviceConnectable(state.connectable, s, f),
      ).then(() => ({})),
    );
    // 配置 ADV Interval
    await readStep('Config ADV Interval Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configBeaconAdvInterval(interval, s, f),
      ).then(() => ({})),
    );
  } else {
    // 配置 Broadcast Timeout
    await readStep('Config Broadcast Timeout Error', () =>
      configPromise((s, f) =>
        MKBGInterfaceConfig.configDeviceBroadcastTimeout(timeout, s, f),
      ).then(() => ({})),
    );
  }

  // 配置 Scanning PHY Type
  await readStep('Config Scanning PHY Type Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configScanningPHYType(state.phy as PHYMode, s, f),
    ).then(() => ({})),
  );
}

export async function configBlePassword(password: string): Promise<void> {
  if (password.length !== 8) {
    throw new Error(
      'The password should be 8 characters.Please try again.',
    );
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await readStep('Config Password Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configPassword(password, s, f),
    ).then(() => ({})),
  );
}
