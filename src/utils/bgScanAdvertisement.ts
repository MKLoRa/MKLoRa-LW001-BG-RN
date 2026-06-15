/**
 * LW001-BG 扫描广播解析（对齐 MKBGCentralManager.m parseModelWithRssi）
 *
 * 原生：Service Data AA02，固定 11 字节（22 hex）。
 */
import {Platform} from 'react-native';
import {Device} from 'react-native-ble-plx';
import {PROTOCOL} from '../sdk/MKBGSDKDefines';
import {
  binaryByHex,
  getDecimalStringWithHex,
  hexStringFromData,
  signedHexTurnString,
} from './BleHexUtils';
import {base64ToBytes} from './base64';

export const BG_ADV_HEX_LEN = PROTOCOL.ADV_PAYLOAD_LEN * 2;

export function getBgScanServiceUuids(): string[] {
  return [...PROTOCOL.SCAN_SERVICE_UUIDS];
}

/** iOS 按 AA02 过滤；Android 全扫后在解析层过滤 */
export function getBgScanServiceFilter(): string[] | null {
  return Platform.OS === 'ios' ? getBgScanServiceUuids() : null;
}

function serviceDataHexFromDevice(device: Device): string | null {
  const serviceData = device.serviceData;
  if (!serviceData || typeof serviceData !== 'object') {
    return null;
  }
  for (const [uuid, value] of Object.entries(serviceData)) {
    const n = uuid.replace(/-/g, '').toUpperCase();
    if (!n.includes('AA02')) {
      continue;
    }
    if (typeof value === 'string') {
      const bytes = base64ToBytes(value);
      return hexStringFromData(bytes);
    }
  }
  return null;
}

export function extractBgServiceDataHex(device: Device): string | null {
  const hex = serviceDataHexFromDevice(device);
  if (!hex || hex.length < BG_ADV_HEX_LEN) {
    return null;
  }
  return hex.substring(0, BG_ADV_HEX_LEN).toLowerCase();
}

export function hasBgServiceData(device: Device): boolean {
  return extractBgServiceDataHex(device) != null;
}

export interface BgAdvParsed {
  deviceType: string;
  txPower: number;
  moved: boolean;
  idle: boolean;
  disassembled: boolean;
  lowBattery: boolean;
  workState: string;
  voltage: string;
  macAddress: string;
}

export function parseBgServiceDataHex(content: string): BgAdvParsed | null {
  if (content.length < BG_ADV_HEX_LEN) {
    return null;
  }
  const deviceType = content.substring(0, 2);
  const txPower = parseInt(signedHexTurnString(content.substring(2, 4)), 10);
  const binary = binaryByHex(content.substring(4, 6));
  const moved = binary.charAt(2) === '1';
  const idle = binary.charAt(3) === '1';
  const disassembled = binary.charAt(4) === '1';
  const lowBattery = binary.charAt(5) === '1';
  const workBits = binary.substring(6, 8);
  let workState = '0';
  if (workBits === '01') {
    workState = '1';
  } else if (workBits === '10') {
    workState = '2';
  } else if (workBits === '11') {
    workState = '3';
  }
  const voltage = getDecimalStringWithHex(content, 6, 4);
  const macHex = content.substring(10, 22).toUpperCase();
  const macAddress = `${macHex.substring(0, 2)}:${macHex.substring(2, 4)}:${macHex.substring(4, 6)}:${macHex.substring(6, 8)}:${macHex.substring(8, 10)}:${macHex.substring(10, 12)}`;
  return {
    deviceType,
    txPower: Number.isFinite(txPower) ? txPower : 0,
    moved,
    idle,
    disassembled,
    lowBattery,
    workState,
    voltage,
    macAddress,
  };
}
