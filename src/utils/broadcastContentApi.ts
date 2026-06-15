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
  type BroadcastSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
  txPowerFromLabel,
  validateBroadcastContent,
} from './broadcastContentModel';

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

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

/** 对齐 MKBGBleSettingsModel readDataWithSucBlock 顺序 */
export async function readBleSettings(): Promise<BroadcastSettingsState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const nameRes = await readStep('Read Device Name Error', () =>
    readPromise(MKBGInterface.read_device_name as ReadFn),
  );
  const uuidRes = await readStep('Read Proximity UUID Error', () =>
    readPromise(MKBGInterface.read_beacon_proximity_uuid as ReadFn),
  );
  const majorRes = await readStep('Read Major Error', () =>
    readPromise(MKBGInterface.read_beacon_major as ReadFn),
  );
  const minorRes = await readStep('Read Minor Error', () =>
    readPromise(MKBGInterface.read_beacon_minor as ReadFn),
  );
  const measureTxRes = await readStep('Read RSSI@1m Error', () =>
    readPromise(MKBGInterface.read_measured_power as ReadFn),
  );
  const txRes = await readStep('Read Tx Power Error', () =>
    readPromise(MKBGInterface.read_tx_power as ReadFn),
  );

  return {
    advName: strField(nameRes, 'deviceName'),
    uuid: strField(uuidRes, 'uuid'),
    major: strField(majorRes, 'major'),
    minor: strField(minorRes, 'minor'),
    measuredPower: numField(measureTxRes, 'measuredPower'),
    txPower: txPowerFromLabel(strField(txRes, 'txPower')),
  };
}

/** 对齐 MKBGBleSettingsModel configDataWithSucBlock 顺序 */
export async function configBleSettings(state: BroadcastSettingsState): Promise<void> {
  if (!validateBroadcastContent(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE_SETTINGS);
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  await readStep('Config Device Name Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configDeviceName(state.advName, s, f),
    ).then(() => ({})),
  );
  
  await readStep('Config Proximity UUID Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBeaconProximityUUID(state.uuid, s, f),
    ).then(() => ({})),
  );

  const major = parseInt(state.major, 10);
  await readStep('Config Major Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configMajor(major, s, f),
    ).then(() => ({})),
  );

  const minor = parseInt(state.minor, 10);
  await readStep('Config Minor Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configMinor(minor, s, f),
    ).then(() => ({})),
  );

  await readStep('Config RSSI@1m Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configMeasuredPower(state.measuredPower, s, f),
    ).then(() => ({})),
  );

  await readStep('Config Tx Power Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTxPower(state.txPower, s, f),
    ).then(() => ({})),
  );
}
