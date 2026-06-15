import type {BLEFilterRawData} from '../sdk/MKBGSDKDefines';
import type {BleFilterDataValue} from '../components/cells/BleFilterDataCell';

export type FilterRawAdvItem = {
  dataType: string;
  minIndex: string;
  maxIndex: string;
  rawData: string;
};

export type FilterConditionState = {
  rssi: number;
  mac: BleFilterDataValue;
  advName: BleFilterDataValue;
  uuid: BleFilterDataValue;
  major: BleFilterDataValue;
  minor: BleFilterDataValue;
  rawDataIsOn: boolean;
  rawDataWhiteList: boolean;
  rawDataList: FilterRawAdvItem[];
  enableFilterConditions: boolean;
};

const emptyFilter = (): BleFilterDataValue => ({
  isOn: false,
  whiteList: false,
  textValue: '',
  leftValue: '',
  rightValue: '',
});

export const DEFAULT_FILTER_CONDITION: FilterConditionState = {
  rssi: -127,
  mac: emptyFilter(),
  advName: emptyFilter(),
  uuid: emptyFilter(),
  major: emptyFilter(),
  minor: emptyFilter(),
  rawDataIsOn: false,
  rawDataWhiteList: false,
  rawDataList: [],
  enableFilterConditions: false,
};

export const SAVE_VALIDATION_MSG_FILTER_CONDITION =
  'Opps！Save failed. Please check the input characters and try again.';

const HEX = /^[0-9a-fA-F]+$/;

export function validateRawAdvItem(item: FilterRawAdvItem): boolean {
  if (!item.dataType || item.dataType.length !== 2 || !HEX.test(item.dataType)) {
    return false;
  }
  const min = item.minIndex.trim();
  const max = item.maxIndex.trim();
  const raw = item.rawData.trim();
  if (!min && !max) {
    return !!raw && HEX.test(raw) && raw.length % 2 === 0 && raw.length <= 58;
  }
  const minN = parseInt(min, 10);
  const maxN = parseInt(max, 10);
  if (Number.isNaN(minN) || minN < 0 || minN > 62) {
    return false;
  }
  if (minN === 0) {
    if ((!max || parseInt(max, 10) === 0) && raw && HEX.test(raw)) {
      return true;
    }
    return false;
  }
  if (Number.isNaN(maxN) || maxN < 0 || maxN > 62 || maxN < minN) {
    return false;
  }
  if (!raw || !HEX.test(raw) || raw.length > 58) {
    return false;
  }
  return raw.length === (maxN - minN + 1) * 2;
}

export function validateFilterCondition(state: FilterConditionState): boolean {
  if (state.mac.isOn) {
    const v = state.mac.textValue.trim();
    if (!v || v.length % 2 !== 0 || v.length > 12) {
      return false;
    }
  }
  if (state.advName.isOn) {
    const v = state.advName.textValue.trim();
    if (!v || v.length > 29) {
      return false;
    }
  }
  if (state.uuid.isOn) {
    const v = state.uuid.textValue.trim();
    if (!v || !HEX.test(v) || v.length % 2 !== 0) {
      return false;
    }
  }
  const validateRange = (f: BleFilterDataValue) => {
    const min = parseInt(f.leftValue ?? '', 10);
    const max = parseInt(f.rightValue ?? '', 10);
    if (Number.isNaN(min) || min < 0 || min > 65535) {
      return false;
    }
    if (Number.isNaN(max) || max < 0 || max > 65535 || max < min) {
      return false;
    }
    return true;
  };
  if (state.major.isOn && !validateRange(state.major)) {
    return false;
  }
  if (state.minor.isOn && !validateRange(state.minor)) {
    return false;
  }
  if (state.rawDataIsOn) {
    if (state.rawDataList.length === 0) {
      return false;
    }
  }
  return true;
}

export function ruleFromFilter(value: BleFilterDataValue): number {
  if (!value.isOn) {
    return 0;
  }
  return value.whiteList ? 2 : 1;
}

export function filterFromRule(rule: number, text: string): BleFilterDataValue {
  return {
    isOn: rule > 0,
    whiteList: rule === 2,
    textValue: text,
    leftValue: '',
    rightValue: '',
  };
}

export function filterRangeFromRule(
  rule: number,
  low: string,
  high: string,
): BleFilterDataValue {
  return {
    isOn: rule > 0,
    whiteList: rule === 2,
    textValue: '',
    leftValue: low,
    rightValue: high,
  };
}

export function toBleFilterRawData(list: FilterRawAdvItem[]): BLEFilterRawData[] {
  return list.map(item => ({
    dataType: item.dataType,
    minIndex: item.minIndex.trim() ? parseInt(item.minIndex, 10) : 0,
    maxIndex: item.maxIndex.trim() ? parseInt(item.maxIndex, 10) : 0,
    rawData: item.rawData.trim(),
  }));
}

export function rawItemFromDevice(item: Record<string, unknown>): FilterRawAdvItem {
  return {
    dataType: String(item.dataType ?? ''),
    minIndex: String(item.minIndex ?? ''),
    maxIndex: String(item.maxIndex ?? ''),
    rawData: String(item.rawData ?? ''),
  };
}
