import MKBGInterface from '../sdk/MKBGInterface';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import MKBGCentralManager from '../sdk/MKBGCentralManager';
import {TaskOperationID} from '../sdk/TaskOperationID';
import {buildReadCommand} from '../sdk/protocol/CommandBuilder';
import {BLELogicalRelationship} from '../sdk/MKBGSDKDefines';
import {
  type BleFixState,
  SAVE_VALIDATION_MSG_BLE,
  validateBleFix,
} from './bleFixModel';
import {
  type WifiFixState,
  SAVE_VALIDATION_MSG_WIFI,
  validateWifiFix,
} from './wifiFixModel';
import {
  type ConnectionSettingsState,
  DEFAULT_CONNECTION_SETTINGS,
  SAVE_VALIDATION_MSG,
  exchangeRegionFromDevice,
  deviceModemToUiModel,
  uiRegionToLoRaWanRegion,
  showCHSection,
  showDutySection,
  showJoinSection,
  validateConnectionSettings,
} from './connectionSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type ConfigFn = (suc?: () => void, failed?: (e: Error) => void) => void;

/** 全局串行 BLE 队列，避免多 Tab / 并发导致应答错位、超时 */
let bleReadChain: Promise<unknown> = Promise.resolve();

function enqueueBleRead<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => bleReadChain.then(fn, fn);
  const result = run();
  bleReadChain = result.catch(() => undefined);
  return result;
}

export function readPromise(fn: ReadFn): Promise<Record<string, unknown>> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          data => {
            const payload = data as {result?: Record<string, unknown>} | undefined;
            if (payload?.result != null) {
              resolve(payload.result);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

function readBleFilterStatus(filterClass: 'A' | 'B'): Promise<Record<string, unknown>> {
  const isA = filterClass === 'A';
  return readPromise((s, f) => {
    MKBGCentralManager.shared().addTaskWithTaskID(
      isA
        ? TaskOperationID.mk_bg_taskReadBLEFilterAStatusOperation
        : TaskOperationID.mk_bg_taskReadBLEFilterBStatusOperation,
      buildReadCommand(isA ? '35' : '3e'),
      s as (data: {msg: string; code: string; result: unknown}) => void,
      f,
    );
  });
}

export function configPromise(fn: ConfigFn): Promise<void> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          () => resolve(),
          err => reject(err),
        );
      }),
  );
}

/** 等待全局 BLE Promise 队列空闲 */
export async function waitForBleIdle(): Promise<void> {
  await bleReadChain;
}

export async function waitForBleReady(timeoutMs = 5000): Promise<boolean> {
  const central = MKBGCentralManager.shared();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (central.isReadyToCommunicate()) {
      return true;
    }
    await new Promise<void>(r => setTimeout(r, 80));
  }
  return central.isReadyToCommunicate();
}

export const msbRead = {
  lorawanModem: () => readPromise(MKBGInterface.read_lorawan_modem as ReadFn),
  lorawanRegion: () => readPromise(MKBGInterface.read_lorawan_region as ReadFn),
  lorawanNetworkStatus: () =>
    readPromise(MKBGInterface.read_lorawan_network_status as ReadFn),
  offlineFixStatus: () =>
    readPromise(MKBGInterface.read_offline_fix_status as ReadFn),
  heartbeatInterval: () =>
    readPromise(MKBGInterface.read_device_heartbeat_interval as ReadFn),
  lorawanDevTimeSyncInterval: () =>
    readPromise(MKBGInterface.read_lorawan_time_sync_interval as ReadFn),
  lorawanReconnectInterval: () =>
    readPromise(MKBGInterface.read_lorawan_reconnect_interval as ReadFn),
  lorawanDEVEUI: () => readPromise(MKBGInterface.read_lorawan_deveui as ReadFn),
  lorawanAPPEUI: () => readPromise(MKBGInterface.read_lorawan_appeui as ReadFn),
  lorawanAPPKEY: () => readPromise(MKBGInterface.read_lorawan_appkey as ReadFn),
  lorawanDEVADDR: () =>
    readPromise(MKBGInterface.read_lorawan_devaddr as ReadFn),
  lorawanAPPSKEY: () =>
    readPromise(MKBGInterface.read_lorawan_appskey as ReadFn),
  lorawanNWKSKEY: () =>
    readPromise(MKBGInterface.read_lorawan_nwkskey as ReadFn),
  lorawanCH: () => readPromise(MKBGInterface.read_lorawan_ch as ReadFn),
  lorawanDR: () => readPromise(MKBGInterface.read_lorawan_dr as ReadFn),
  lorawanUplinkStrategy: () =>
    readPromise(MKBGInterface.read_lorawan_uplink_strategy as ReadFn),
  lorawanDutyCycleStatus: () =>
    readPromise(MKBGInterface.read_lorawan_duty_cycle_status as ReadFn),
  lorawanMessageType: () =>
    readPromise(MKBGInterface.read_lorawan_message_type as ReadFn),
  blePositioningTimeout: () =>
    readPromise(MKBGInterface.read_ble_positioning_timeout as ReadFn),
  bleNumberOfMac: () =>
    readPromise(MKBGInterface.read_ble_number_of_mac as ReadFn),
  bleLogicalRelationship: () =>
    readPromise(MKBGInterface.read_ble_logical_relationship as ReadFn),
  bleFilterAStatus: () => readBleFilterStatus('A'),
  bleFilterBStatus: () => readBleFilterStatus('B'),
  wifiPositioningTimeout: () =>
    readPromise(MKBGInterface.read_wifi_positioning_timeout as ReadFn),
  wifiNumberOfBSSID: () =>
    readPromise(MKBGInterface.read_wifi_number_of_bssid as ReadFn),
};

export const msbConfig = {
  offlineFix: (isOn: boolean) =>
    configPromise((s, f) => MKBGInterfaceConfig.configOfflineFix(isOn, s, f)),
  heartbeatInterval: (interval: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configHeartbeatInterval(interval, s, f),
    ),
  lorawanDevTimeSyncInterval: (interval: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configTimeSyncInterval(interval, s, f),
    ),
  lorawanReconnectInterval: (interval: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configReconnectInterval(interval, s, f),
    ),
  modem: (deviceModem: number) =>
    configPromise((s, f) => MKBGInterfaceConfig.configModem(deviceModem, s, f)),
  region: (uiIndex: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configRegion(uiRegionToLoRaWanRegion(uiIndex), s, f),
    ),
  blePositioningTimeout: (interval: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEPositioningTimeout(interval, s, f),
    ),
  bleNumberOfMac: (number: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLENumberOfMac(number, s, f),
    ),
  bleLogicalRelationship: (abIsOr: boolean) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLELogicalRelationship(
        abIsOr ? BLELogicalRelationship.OR : BLELogicalRelationship.AND,
        s,
        f,
      ),
    ),
  wifiPositioningTimeout: (interval: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configWifiPositioningTimeout(interval, s, f),
    ),
  wifiNumberOfBSSID: (number: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configWifiNumberOfBSSID(number, s, f),
    ),
  devEUI: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configDEVEUI(v, s, f)),
  appEUI: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configAPPEUI(v, s, f)),
  appKey: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configAPPKEY(v, s, f)),
  devAddr: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configDEVADDR(v, s, f)),
  appSkey: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configAPPSKEY(v, s, f)),
  nwkSkey: (v: string) =>
    configPromise((s, f) => MKBGInterfaceConfig.configNWKSKEY(v, s, f)),
  messageType: (messageType: number) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configMessageType(messageType, s, f),
    ),
  ch: (chl: number, chh: number) =>
    configPromise((s, f) => MKBGInterfaceConfig.configCHL(chl, chh, s, f)),
  dr: (dr: number) =>
    configPromise((s, f) => MKBGInterfaceConfig.configDR(dr, s, f)),
  uplinkStrategy: (
    isOn: boolean,
    twice: boolean,
    drl: number,
    drh: number,
  ) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configUplinkStrategy(isOn, twice, drl, drh, s, f),
    ),
  dutyCycle: (isOn: boolean) =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configDutyCycleStatus(isOn, s, f),
    ),
  restartDevice: () =>
    configPromise((s, f) => MKBGInterfaceConfig.restartDevice(s, f)),
};

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

export async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

export async function readConnectionSettings(): Promise<ConnectionSettingsState> {
  await waitForBleIdle();
  const base: ConnectionSettingsState = {...DEFAULT_CONNECTION_SETTINGS};

  const modemRes = await readStep('Read Modem Error', msbRead.lorawanModem);
  base.modem = deviceModemToUiModel(numField(modemRes, 'modem') || 1);

  const regionRes = await readStep('Read Region Error', msbRead.lorawanRegion);
  const deviceRegionKey = numField(regionRes, 'region');
  base.deviceRegionKey = deviceRegionKey;
  base.region = exchangeRegionFromDevice(deviceRegionKey);

  base.devEUI = strField(
    await readStep('Read DevEUI Error', msbRead.lorawanDEVEUI),
    'devEUI',
  );
  base.appEUI = strField(
    await readStep('Read AppEUI Error', msbRead.lorawanAPPEUI),
    'appEUI',
  );
  base.appKey = strField(
    await readStep('Read AppKey Error', msbRead.lorawanAPPKEY),
    'appKey',
  );
  base.devAddr = strField(
    await readStep('Read DevAddr Error', msbRead.lorawanDEVADDR),
    'devAddr',
  );
  base.appSKey = strField(
    await readStep('Read AppSKEY Error', msbRead.lorawanAPPSKEY),
    'appSkey',
  );
  base.nwkSKey = strField(
    await readStep('Read NWKSKEY Error', msbRead.lorawanNWKSKEY),
    'nwkSkey',
  );

  if (base.supportMessageType) {
    const msgTypeRes = await readStep(
      'Read Message Type Error',
      msbRead.lorawanMessageType,
    );
    const raw = numField(msgTypeRes, 'messageType');
    base.messageType = raw === 1 ? 1 : 0;
  }

  if (!base.needAdvanceSetting) {
    return base;
  }

  if (showCHSection(base.region)) {
    const ch = await readStep('Read CH Error', msbRead.lorawanCH);
    base.CHL = numField(ch, 'CHL');
    base.CHH = numField(ch, 'CHH');
  }
  if (showDutySection(base.region)) {
    const duty = await readStep(
      'Read Duty Cycle Error',
      msbRead.lorawanDutyCycleStatus,
    );
    base.dutyIsOn = boolField(duty, 'isOn');
  }
  if (showJoinSection(base.region)) {
    const dr = await readStep('Read Dr For Join Error', msbRead.lorawanDR);
    base.join = numField(dr, 'DR');
  }
  const uplink = await readStep(
    'Read Uplink  Strategy Error',
    msbRead.lorawanUplinkStrategy,
  );
  base.adrIsOn = boolField(uplink, 'isOn');
  base.transmissions = numField(uplink, 'transmissions') || 1;
  base.DRL = numField(uplink, 'DRL');
  base.DRH = numField(uplink, 'DRH');

  return base;
}

export async function configConnectionSettings(
  state: ConnectionSettingsState,
): Promise<void> {
  if (!validateConnectionSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }
  await waitForBleIdle();

  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));

  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg
          ? msg
          : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Modem Error', () => msbConfig.modem(state.modem));
  await run('Config Region Error', () => msbConfig.region(state.region));
  await run('Config DevEUI Error', () => msbConfig.devEUI(state.devEUI));
  await run('Config AppEUI Error', () => msbConfig.appEUI(state.appEUI));

  if (state.modem === 1) {
    await run('Config DevAddr Error', () => msbConfig.devAddr(state.devAddr));
    await run('Config AppSKEY Error', () => msbConfig.appSkey(state.appSKey));
    await run('Config NWKSKEY Error', () => msbConfig.nwkSkey(state.nwkSKey));
  } else {
    await run('Config AppKey Error', () => msbConfig.appKey(state.appKey));
  }

  if (state.supportMessageType) {
    await run('Config Message Type Error', () =>
      msbConfig.messageType(state.messageType),
    );
  }

  if (!state.needAdvanceSetting) {
    await run('Connect network error', () => msbConfig.restartDevice());
    return;
  }

  if (showCHSection(state.region)) {
    await run('Config CH Error', () => msbConfig.ch(state.CHL, state.CHH));
  }
  if (showDutySection(state.region)) {
    await run('Config Duty Cycle Error', () =>
      msbConfig.dutyCycle(state.dutyIsOn),
    );
  }
  if (showJoinSection(state.region)) {
    await run('Config DR For Join Error', () => msbConfig.dr(state.join));
  }
  await run('Config Uplink  Strategy Error', () =>
    msbConfig.uplinkStrategy(
      state.adrIsOn,
      state.transmissions === 2,
      state.DRL,
      state.DRH,
    ),
  );
  await run('Connect network error', () => msbConfig.restartDevice());
}

export async function readBleFixSettings(): Promise<BleFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    msbRead.blePositioningTimeout,
  );
  const numberRes = await readStep('Read Number Of Mac Error', msbRead.bleNumberOfMac);
  const conditionARes = await readStep(
    'Read Filter Condition A Error',
    msbRead.bleFilterAStatus,
  );
  const conditionBRes = await readStep(
    'Read Filter Condition B Error',
    msbRead.bleFilterBStatus,
  );
  const relRes = await readStep(
    'Read Logical Relation Ship Error',
    msbRead.bleLogicalRelationship,
  );
  return {
    timeout: strField(timeoutRes, 'interval') || '5',
    number: strField(numberRes, 'number') || '3',
    conditionAIsOn: boolField(conditionARes, 'isOn'),
    conditionBIsOn: boolField(conditionBRes, 'isOn'),
    abIsOr: numField(relRes, 'type') === 0,
  };
}

export async function configBleFixSettings(state: BleFixState): Promise<void> {
  if (!validateBleFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    msbConfig.blePositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Number Of Mac Error', () =>
    msbConfig.bleNumberOfMac(parseInt(state.number, 10)),
  );
  await run('Config Logical Relation Ship Error', () =>
    msbConfig.bleLogicalRelationship(state.abIsOr),
  );
}

export async function readWifiFixSettings(): Promise<WifiFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read positioning timeout error',
    msbRead.wifiPositioningTimeout,
  );
  const numberRes = await readStep(
    'Read number of BSSID error',
    msbRead.wifiNumberOfBSSID,
  );
  return {
    timeout: strField(timeoutRes, 'interval') || '1',
    number: strField(numberRes, 'number') || '1',
  };
}

export async function configWifiFixSettings(state: WifiFixState): Promise<void> {
  if (!validateWifiFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_WIFI);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config positioning timeout error', () =>
    msbConfig.wifiPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config number of BSSID error', () =>
    msbConfig.wifiNumberOfBSSID(parseInt(state.number, 10)),
  );
}

export type {ConnectionSettingsState};

export function apiErrorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message || 'Operation failed';
  }
  return 'Operation failed';
}
