import MKBGCentralManager from '../sdk/MKBGCentralManager';
import MKBGInterfaceConfig from '../sdk/MKBGInterfaceConfig';
import {TaskOperationID} from '../sdk/TaskOperationID';
import {buildReadCommand} from '../sdk/protocol/CommandBuilder';
import {
  FilterRules,
  FilterRulesType,
  type BLEFilterRawData,
} from '../sdk/MKBGSDKDefines';
import {
  configPromise,
  readPromise,
  readStep,
  waitForBleIdle,
  waitForBleReady,
} from './bgApi';
import {
  type FilterConditionState,
  DEFAULT_FILTER_CONDITION,
  SAVE_VALIDATION_MSG_FILTER_CONDITION,
  filterFromRule,
  filterRangeFromRule,
  rawItemFromDevice,
  toBleFilterRawData,
  validateFilterCondition,
} from './filterConditionModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type FilterClass = 'A' | 'B';

const READ_MAP: Record<
  FilterClass,
  Record<
    string,
    {task: TaskOperationID; cmd: string}
  >
> = {
  A: {
    rssi: {task: TaskOperationID.mk_bg_taskReadBLEFilterARssiOperation, cmd: '3c'},
    mac: {task: TaskOperationID.mk_bg_taskReadBLEFilterADeviceMacOperation, cmd: '37'},
    name: {task: TaskOperationID.mk_bg_taskReadBLEFilterADeviceNameOperation, cmd: '36'},
    uuid: {task: TaskOperationID.mk_bg_taskReadBLEFilterAUUIDOperation, cmd: '3b'},
    major: {task: TaskOperationID.mk_bg_taskReadBLEFilterAMajorOperation, cmd: '38'},
    minor: {task: TaskOperationID.mk_bg_taskReadBLEFilterAMinorOperation, cmd: '39'},
    raw: {task: TaskOperationID.mk_bg_taskReadBLEFilterARawDataOperation, cmd: '3a'},
    status: {task: TaskOperationID.mk_bg_taskReadBLEFilterAStatusOperation, cmd: '35'},
  },
  B: {
    rssi: {task: TaskOperationID.mk_bg_taskReadBLEFilterBRssiOperation, cmd: '45'},
    mac: {task: TaskOperationID.mk_bg_taskReadBLEFilterBDeviceMacOperation, cmd: '40'},
    name: {task: TaskOperationID.mk_bg_taskReadBLEFilterBDeviceNameOperation, cmd: '3f'},
    uuid: {task: TaskOperationID.mk_bg_taskReadBLEFilterBUUIDOperation, cmd: '44'},
    major: {task: TaskOperationID.mk_bg_taskReadBLEFilterBMajorOperation, cmd: '41'},
    minor: {task: TaskOperationID.mk_bg_taskReadBLEFilterBMinorOperation, cmd: '42'},
    raw: {task: TaskOperationID.mk_bg_taskReadBLEFilterBRawDataOperation, cmd: '43'},
    status: {task: TaskOperationID.mk_bg_taskReadBLEFilterBStatusOperation, cmd: '3e'},
  },
};

function filterRulesType(filterClass: FilterClass): FilterRulesType {
  return filterClass === 'A' ? FilterRulesType.ClassA : FilterRulesType.ClassB;
}

function readFilterField(
  filterClass: FilterClass,
  field: keyof typeof READ_MAP.A,
): Promise<Record<string, unknown>> {
  const op = READ_MAP[filterClass][field];
  return readPromise((s, f) => {
    MKBGCentralManager.shared().addTaskWithTaskID(
      op.task,
      buildReadCommand(op.cmd),
      s as (data: {msg: string; code: string; result: unknown}) => void,
      f,
    );
  });
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v == null ? '' : String(v);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

function toFilterRules(value: {isOn: boolean; whiteList: boolean}): FilterRules {
  if (!value.isOn) {
    return FilterRules.Off;
  }
  return value.whiteList ? FilterRules.Reverse : FilterRules.Forward;
}

export async function readFilterConditionSettings(
  filterClass: FilterClass,
): Promise<FilterConditionState> {
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await waitForBleIdle();
  const base = {...DEFAULT_FILTER_CONDITION};

  const rssiRes = await readStep('Read rssi error', () =>
    readFilterField(filterClass, 'rssi'),
  );
  base.rssi = numField(rssiRes, 'rssi') || -127;

  const macRes = await readStep('Read mac address error', () =>
    readFilterField(filterClass, 'mac'),
  );
  base.mac = filterFromRule(
    numField(macRes, 'rule'),
    strField(macRes, 'macAddress'),
  );

  const nameRes = await readStep('Read advName error', () =>
    readFilterField(filterClass, 'name'),
  );
  base.advName = filterFromRule(
    numField(nameRes, 'rule'),
    strField(nameRes, 'deviceName'),
  );

  const uuidRes = await readStep('Read uuid error', () =>
    readFilterField(filterClass, 'uuid'),
  );
  base.uuid = filterFromRule(numField(uuidRes, 'rule'), strField(uuidRes, 'uuid'));

  const majorRes = await readStep('Read major error', () =>
    readFilterField(filterClass, 'major'),
  );
  base.major = filterRangeFromRule(
    numField(majorRes, 'rule'),
    strField(majorRes, 'majorLow'),
    strField(majorRes, 'majorHigh'),
  );

  const minorRes = await readStep('Read minor error', () =>
    readFilterField(filterClass, 'minor'),
  );
  base.minor = filterRangeFromRule(
    numField(minorRes, 'rule'),
    strField(minorRes, 'minorLow'),
    strField(minorRes, 'minorHigh'),
  );

  const rawRes = await readStep('Read raw data error', () =>
    readFilterField(filterClass, 'raw'),
  );
  const rawRule = numField(rawRes, 'rule');
  base.rawDataIsOn = rawRule > 0;
  base.rawDataWhiteList = rawRule === 2;
  const list = rawRes.filterList;
  base.rawDataList = Array.isArray(list)
    ? list.map(item => rawItemFromDevice(item as Record<string, unknown>))
    : [];

  const statusRes = await readStep('Read Enable Filter Condition Status Error', () =>
    readFilterField(filterClass, 'status'),
  );
  base.enableFilterConditions = boolField(statusRes, 'isOn');

  return base;
}

export async function configFilterConditionSettings(
  filterClass: FilterClass,
  state: FilterConditionState,
): Promise<void> {
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  if (!validateFilterCondition(state)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER_CONDITION);
  }
  await waitForBleIdle();
  const type = filterRulesType(filterClass);
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = e instanceof Error ? e.message : '';
      throw new Error(detail && detail !== 'Operation failed' ? `${msg}: ${detail}` : msg);
    }
  };

  await run('Config rssi error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceRSSIWithType(type, state.rssi, s, f),
    ),
  );
  await run('Config mac address error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceMacWithType(
        type,
        toFilterRules(state.mac),
        state.mac.textValue.trim(),
        s,
        f,
      ),
    ),
  );
  await run('Config advName error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceNameWithType(
        type,
        toFilterRules(state.advName),
        state.advName.textValue.trim(),
        s,
        f,
      ),
    ),
  );
  await run('Config uuid error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceUUIDWithType(
        type,
        toFilterRules(state.uuid),
        state.uuid.textValue.trim(),
        s,
        f,
      ),
    ),
  );
  await run('Config major error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceMajorWithType(
        type,
        toFilterRules(state.major),
        parseInt(state.major.leftValue ?? '0', 10),
        parseInt(state.major.rightValue ?? '0', 10),
        s,
        f,
      ),
    ),
  );
  await run('Config minor error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceMinorWithType(
        type,
        toFilterRules(state.minor),
        parseInt(state.minor.leftValue ?? '0', 10),
        parseInt(state.minor.rightValue ?? '0', 10),
        s,
        f,
      ),
    ),
  );
  const rawRules = state.rawDataIsOn
    ? state.rawDataWhiteList
      ? FilterRules.Reverse
      : FilterRules.Forward
    : FilterRules.Off;
  const rawList: BLEFilterRawData[] = state.rawDataIsOn
    ? toBleFilterRawData(state.rawDataList)
    : [];
  await run('Config raw data error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterDeviceRawDataWithType(
        type,
        rawRules,
        rawList,
        s,
        f,
      ),
    ),
  );
  await run('Config Enable Filter Condition Status Error', () =>
    configPromise((s, f) =>
      MKBGInterfaceConfig.configBLEFilterStatusWithType(
        type,
        state.enableFilterConditions,
        s,
        f,
      ),
    ),
  );
}

export type {FilterConditionState, FilterRawAdvItem} from './filterConditionModel';
