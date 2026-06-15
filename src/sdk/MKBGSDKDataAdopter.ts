/**
 * MKBGSDKDataAdopter — TypeScript port of MKBGSDKDataAdopter.m
 */

import {
  binaryByHex,
  fetchHexValue,
  getDecimalStringWithHex,
  getDecimalWithHex,
  getHexByBinary,
} from '../utils/BleHexUtils';
import {checkHexCharacter} from '../utils/BleHexUtils';
import {
  BLEFilterRawData,
  DeviceMode,
  GpsFixMode,
  GpsMode,
  IndicatorSettings,
  LoRaWanRegion,
  OnOffMethod,
  PHYMode,
  PositioningStrategy,
  TimingModeTimePoint,
  TxPower,
} from './MKBGSDKDefines';
import {utf8Decode} from '../utils/base64';

export function fetchTxPowerValueString(content: string): string {
  const map: Record<string, string> = {
    '08': '8dBm',
    '07': '7dBm',
    '06': '6dBm',
    '05': '5dBm',
    '04': '4dBm',
    '03': '3dBm',
    '02': '2dBm',
    '00': '0dBm',
    fc: '-4dBm',
    f8: '-8dBm',
    f4: '-12dBm',
    f0: '-16dBm',
    ec: '-20dBm',
    d8: '-40dBm',
  };
  return map[content.toLowerCase()] ?? '0dBm';
}

/** 对齐 iOS parseFilterAdvNameList: — 分包读取 041a 合并后的 chunk 列表 */
export function parseFilterAdvNameList(
  contentList: Uint8Array[] | null | undefined,
): string[] {
  if (!contentList?.length) {
    return [];
  }
  const totalLen = contentList.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of contentList) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  const names: string[] = [];
  let index = 0;
  while (index < merged.length) {
    const subLen = merged[index];
    if (subLen <= 0 || index + 1 + subLen > merged.length) {
      break;
    }
    const sub = merged.subarray(index + 1, index + 1 + subLen);
    try {
      const name = utf8Decode(sub);
      if (name) {
        names.push(name);
      }
    } catch {
      /* skip invalid utf8 */
    }
    index += subLen + 1;
  }
  return names;
}

export function parseFilterMacList(content: string): string[] {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: string[] = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    dataList.push(content.substring(index, index + subLen * 2));
    index += subLen * 2;
  }
  return dataList;
}

export function parseOtherRelationship(other: string): string {
  const map: Record<string, string> = {
    '00': '0',
    '01': '1',
    '02': '2',
    '03': '3',
    '04': '4',
    '05': '5',
  };
  return map[other] ?? '0';
}

export function parseOtherFilterConditionList(content: string): Array<{
  type: string;
  start: string;
  end: string;
  data: string;
}> {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: Array<{type: string; start: string; end: string; data: string}> = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    const subContent = content.substring(index, index + subLen * 2);
    dataList.push({
      type: subContent.substring(0, 2),
      start: getDecimalStringWithHex(subContent, 2, 2),
      end: getDecimalStringWithHex(subContent, 4, 2),
      data: subContent.substring(6) || '',
    });
    index += subLen * 2;
  }
  return dataList;
}

export function parseTimingModeReportingTimePoint(content: string): Array<{
  hour: number;
  minuteGear: number;
}> {
  if (!content || content.length < 2 || content === '00') {
    return [];
  }
  const totalByte = content.length / 2;
  const tempList: Array<{hour: number; minuteGear: number}> = [];
  for (let i = 0; i < totalByte; i++) {
    const tempString = content.substring(i * 2, i * 2 + 2);
    const tempValue = getDecimalWithHex(tempString, 0, tempString.length);
    let hour = 0;
    let minuteGear = 0;
    if (tempValue < 96) {
      hour = Math.floor(tempValue / 4);
      minuteGear = tempValue % 4;
    }
    tempList.push({hour, minuteGear});
  }
  return tempList;
}

export function fetchIndicatorSettings(content: string): IndicatorSettings {
  if (content.length < 4) {
    return {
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
  }
  const binaryHigh = binaryByHex(content.substring(0, 2));
  const binaryLow = binaryByHex(content.substring(2, 4));
  return {
    Tamper: binaryLow.charAt(7) === '1',
    LowPower: binaryLow.charAt(6) === '1',
    InBluetoothFix: binaryLow.charAt(5) === '1',
    BTFixSuccessful: binaryLow.charAt(4) === '1',
    FailToBTFix: binaryLow.charAt(3) === '1',
    InGPSFix: binaryLow.charAt(2) === '1',
    GPSFixsuccessful: binaryLow.charAt(1) === '1',
    FailToGPSFix: binaryLow.charAt(0) === '1',
    InWIFIFix: binaryHigh.charAt(7) === '1',
    WIFIFixSuccessful: binaryHigh.charAt(6) === '1',
    FailToWIFIFix: binaryHigh.charAt(5) === '1',
  };
}

/** 与 iOS MKBGSDKDataAdopter lorawanRegionString: 枚举下标 → 设备频段 hex */
export function lorawanRegionString(region: LoRaWanRegion): string {
  switch (region) {
    case LoRaWanRegion.AS923:
      return '00';
    case LoRaWanRegion.AU915:
      return '01';
    case LoRaWanRegion.CN470:
      return '02';
    case LoRaWanRegion.CN779:
      return '03';
    case LoRaWanRegion.EU433:
      return '04';
    case LoRaWanRegion.EU868:
      return '05';
    case LoRaWanRegion.KR920:
      return '06';
    case LoRaWanRegion.IN865:
      return '07';
    case LoRaWanRegion.US915:
      return '08';
    case LoRaWanRegion.RU864:
      return '09';
    default:
      return '00';
  }
}

export function fetchTxPower(txPower: TxPower): string {
  const map: Record<TxPower, string> = {
    [TxPower.Neg40dBm]: 'd8',
    [TxPower.Neg20dBm]: 'ec',
    [TxPower.Neg16dBm]: 'f0',
    [TxPower.Neg12dBm]: 'f4',
    [TxPower.Neg8dBm]: 'f8',
    [TxPower.Neg4dBm]: 'fc',
    [TxPower.dBm0]: '00',
    [TxPower.dBm2]: '02',
    [TxPower.dBm3]: '03',
    [TxPower.dBm4]: '04',
    [TxPower.dBm5]: '05',
    [TxPower.dBm6]: '06',
    [TxPower.dBm7]: '07',
    [TxPower.dBm8]: '08',
  };
  return map[txPower];
}

export function fetchDeviceModeValue(deviceMode: DeviceMode): string {
  const map: Record<DeviceMode, string> = {
    [DeviceMode.Off]: '00',
    [DeviceMode.Standby]: '01',
    [DeviceMode.Periodic]: '02',
    [DeviceMode.Timing]: '03',
    [DeviceMode.Motion]: '04',
  };
  return map[deviceMode];
}

export function fetchPositioningStrategyCommand(strategy: PositioningStrategy): string {
  const map: Record<PositioningStrategy, string> = {
    [PositioningStrategy.WiFi]: '01',
    [PositioningStrategy.BLE]: '02',
    [PositioningStrategy.GPS]: '04',
    [PositioningStrategy.WiFiAndGps]: '05',
    [PositioningStrategy.BleAndGps]: '06',
    [PositioningStrategy.WiFiAndBle]: '03',
    [PositioningStrategy.WiFiAndBleAndGps]: '07',
  };
  return map[strategy] ?? '01';
}

/** 对齐 MKBGSDKDataAdopter fetchPHYTypeString: */
export function fetchPHYTypeString(mode: PHYMode): string {
  const map: Record<PHYMode, string> = {
    [PHYMode.BLE4]: '00',
    [PHYMode.BLE5]: '01',
    [PHYMode.CodedBLE5]: '02',
    [PHYMode.BLE4AndBLE5]: '03',
  };
  return map[mode];
}

/** 对齐 MKBGSDKDataAdopter fetchOnOffMethodString: */
export function fetchOnOffMethodString(method: OnOffMethod): string {
  const map: Record<OnOffMethod, string> = {
    [OnOffMethod.MultipleApproaches]: '00',
    [OnOffMethod.ContinuousApproach]: '01',
  };
  return map[method];
}

/** 对齐 MKBGSDKDataAdopter fetchGpsFixModeValue: */
export function fetchGpsFixModeValue(mode: GpsFixMode): string {
  const map: Record<GpsFixMode, string> = {
    [GpsFixMode.Mode2d]: '00',
    [GpsFixMode.Mode3d]: '01',
    [GpsFixMode.Auto]: '02',
  };
  return map[mode];
}

/** 对齐 MKBGSDKDataAdopter fetchGpsModeValue: */
export function fetchGpsModeValue(mode: GpsMode): string {
  const map: Record<GpsMode, string> = {
    [GpsMode.Portable]: '00',
    [GpsMode.Stationary]: '01',
    [GpsMode.Pedestrian]: '02',
    [GpsMode.Automotive]: '03',
    [GpsMode.AtSea]: '04',
    [GpsMode.AirborneLessThan1g]: '05',
    [GpsMode.AirborneLessThan2g]: '06',
    [GpsMode.AirborneLessThan4g]: '07',
    [GpsMode.Wrist]: '08',
    [GpsMode.Bike]: '09',
  };
  return map[mode];
}

/** 对齐 MKBGSDKDataAdopter isConfirmRawFilterProtocol: */
export function isConfirmRawFilterProtocol(protocol: BLEFilterRawData): boolean {
  const p = {...protocol};
  if (!p.dataType) {
    p.dataType = '00';
  }
  if (!p.dataType || p.dataType.length !== 2 || !checkHexCharacter(p.dataType)) {
    return false;
  }
  if (p.minIndex === 0 && p.maxIndex === 0) {
    return (
      !!p.rawData &&
      p.rawData.length <= 58 &&
      checkHexCharacter(p.rawData) &&
      p.rawData.length % 2 === 0
    );
  }
  if (p.minIndex < 0 || p.minIndex > 62 || p.maxIndex < 0 || p.maxIndex > 62) {
    return false;
  }
  if (p.maxIndex < p.minIndex) {
    return false;
  }
  if (!p.rawData || p.rawData.length > 58 || !checkHexCharacter(p.rawData)) {
    return false;
  }
  const totalLen = (p.maxIndex - p.minIndex + 1) * 2;
  return p.rawData.length === totalLen;
}

/** 对齐 MKBGInterface+MKBGConfig configIndicatorSettings 编码 */
export function parseIndicatorSettingsCommand(protocol: IndicatorSettings): string {
  const binaryLow = `${protocol.FailToGPSFix ? '1' : '0'}${protocol.GPSFixsuccessful ? '1' : '0'}${protocol.InGPSFix ? '1' : '0'}${protocol.FailToBTFix ? '1' : '0'}${protocol.BTFixSuccessful ? '1' : '0'}${protocol.InBluetoothFix ? '1' : '0'}${protocol.LowPower ? '1' : '0'}${protocol.Tamper ? '1' : '0'}`;
  const binaryHigh = `11111${protocol.FailToWIFIFix ? '1' : '0'}${protocol.WIFIFixSuccessful ? '1' : '0'}${protocol.InWIFIFix ? '1' : '0'}`;
  return `${getHexByBinary(binaryHigh)}${getHexByBinary(binaryLow)}`;
}

export type {IndicatorSettings, TimingModeTimePoint};

export function fetchTimingModeReportingTimePoint(
  dataList: TimingModeTimePoint[],
): string {
  if (dataList.length > 10) {
    return '';
  }
  if (!dataList.length) {
    return '00';
  }
  let result = fetchHexValue(dataList.length, 1);
  for (const data of dataList) {
    if (data.hour < 0 || data.hour > 23 || data.minuteGear < 0 || data.minuteGear > 3) {
      return '';
    }
    const timeValue =
      data.hour === 0 && data.minuteGear === 0
        ? 96
        : 4 * data.hour + data.minuteGear;
    result += fetchHexValue(timeValue, 1);
  }
  return result;
}
