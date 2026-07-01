/**
 * LW001-BG 扫描广播解析 — 严格对齐 MKBGCentralManager.m parseModelWithRssi
 *
 * 协议（两包构成，与 PB 等产品不同）：
 *
 * 【广播包 Advertising】标准 iBeacon
 *   UUID: E2C56DB5-DFFB-48D2-B060-D0F5A71096E0  Major:0  Minor:0
 *
 * 【回应包 Scan Response】
 *   Complete Local Name: LW001-BG-XXXX（XXXX = MAC 后四位）
 *   Service Data AD 0x16, UUID 0xAA02, 11 字节：
 *     [0] deviceType  [1] txPower(signed)  [2] status
 *     [3-4] voltage(mV)  [5-10] MAC
 *
 * iOS：CoreBluetooth 合并两包 → scanForPeripheralsWithServices:AA02 → 只读 AA02 11 字节
 * Android 第三方 nRF Connect 实测：广播+回应已合并为一条 ScanRecord（约 60 字节），
 * 结构为 Flags + iBeacon(0xFF) + ServiceData 0x16/AA02/11B + Name 0x09/LW001-BG-XXXX。
 * ble-plx 若只传 getBytes() 片段，需原生 patch 叠加 ScanRecord.getServiceData/getDeviceName。
 */
import {Platform} from 'react-native';
import {Device} from 'react-native-ble-plx';
import {PROTOCOL} from '../sdk/MKBGSDKDefines';
import {
  binaryByHex,
  getDecimalStringWithHex,
  hexStringFromData,
  signedHexTurnString,
  stringToData,
} from './BleHexUtils';
import {base64ToBytes, utf8Decode} from './base64';

export const BG_ADV_HEX_LEN = PROTOCOL.ADV_PAYLOAD_LEN * 2;
const BG_SERVICE_UUID_SHORT = 'AA02';
/** 广播包默认 iBeacon UUID */
export const BG_IBEACON_UUID_HEX = 'E2C56DB5DFFB48D2B060D0F5A71096E0';
export const BG_DEVICE_NAME_PREFIX = 'LW001-BG';
/** LW001-BG 合并 ScanRecord 约 60 字节；allowDuplicates 合并上限，防止缓存无限增长 */
export const BG_MERGED_SCAN_RECORD_MAX_LEN = 96;
const BG_IBEACON_UUID_BYTES = stringToData(BG_IBEACON_UUID_HEX);

/** 第三方 Android 工具抓包参考（LW001-BG-B3F2，60 字节合并 ScanRecord） */
export const BG_REFERENCE_ANDROID_SCAN_HEX =
  '0201061AFF4C000215E2C56DB5DFFB48D2B060D0F5A71096E000000005C00E1602AA20F82B0E66E9ED544AB3F20E094C573030312D42472D42334632';
export const BG_REFERENCE_AA02_HEX = '20f82b0e66e9ed544ab3f2';
export const BG_REFERENCE_DEVICE_NAME = 'LW001-BG-B3F2';

export const BG_SCAN_DEBUG = __DEV__;

const scanDebugLastLogAt = new Map<string, number>();
const SCAN_DEBUG_THROTTLE_MS = 2500;

function bgScanLog(...args: unknown[]): void {
  if (!BG_SCAN_DEBUG) {
    return;
  }
  console.log('[BGScan]', ...args);
}

function bytesFromEncodedField(raw: unknown): Uint8Array | null {
  if (typeof raw === 'string') {
    const bytes = base64ToBytes(raw);
    return bytes.length > 0 ? bytes : null;
  }
  if (raw instanceof Uint8Array) {
    return raw.length > 0 ? raw : null;
  }
  if (Array.isArray(raw)) {
    const bytes = Uint8Array.from(raw);
    return bytes.length > 0 ? bytes : null;
  }
  return null;
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function isBgServiceUuid(uuid: string): boolean {
  const normalized = uuid.replace(/-/g, '').toUpperCase();
  if (normalized.startsWith('0000AA02')) {
    return true;
  }
  if (normalized === 'AA02') {
    return true;
  }
  const short = normalized.length >= 8 ? normalized.substring(4, 8) : normalized;
  return short === BG_SERVICE_UUID_SHORT;
}

/** 对齐 iOS：AA02 payload 必须正好 11 字节 */
function normalizeAa02Payload(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length === PROTOCOL.ADV_PAYLOAD_LEN) {
    return bytes;
  }
  if (bytes.length > PROTOCOL.ADV_PAYLOAD_LEN) {
    return bytes.subarray(0, PROTOCOL.ADV_PAYLOAD_LEN);
  }
  return null;
}

export function getBgScanServiceUuids(): string[] {
  return [...PROTOCOL.SCAN_SERVICE_UUIDS];
}

/** iOS / Android 均用 AA02 Service Data 过滤（对齐 MKBGCentralManager.m scanForPeripheralsWithServices） */
export function getBgScanServiceFilter(): string[] | null {
  return getBgScanServiceUuids();
}

/** Android：广播包与回应包分次回调时，按 AD 结构合并 */
export function mergeBleScanRecordBytes(
  prev: Uint8Array | null | undefined,
  next: Uint8Array,
): Uint8Array {
  if (!next.length) {
    return prev?.length ? prev : next;
  }
  if (!prev?.length) {
    return next;
  }
  if (bytesEqual(prev, next)) {
    return prev;
  }

  const structures: Uint8Array[] = [];
  for (const raw of [prev, next]) {
    let offset = 0;
    while (offset < raw.length) {
      const len = raw[offset];
      if (len === 0) {
        break;
      }
      if (offset + 1 + len > raw.length) {
        break;
      }
      structures.push(raw.subarray(offset, offset + 1 + len));
      offset += len + 1;
    }
  }

  const unique: Uint8Array[] = [];
  for (const structure of structures) {
    if (!unique.some(existing => bytesEqual(existing, structure))) {
      unique.push(structure);
    }
  }

  let total = 0;
  for (const structure of unique) {
    total += structure.length;
  }
  const merged = new Uint8Array(total);
  let pos = 0;
  for (const structure of unique) {
    merged.set(structure, pos);
    pos += structure.length;
  }
  if (merged.length > BG_MERGED_SCAN_RECORD_MAX_LEN) {
    return next.length >= (prev?.length ?? 0) ? next : (prev ?? next);
  }
  return merged;
}

function forEachAdStructure(
  raw: Uint8Array,
  visit: (type: number, data: Uint8Array) => void,
): void {
  let offset = 0;
  while (offset < raw.length) {
    const len = raw[offset];
    if (len === 0) {
      break;
    }
    if (offset + 1 + len > raw.length) {
      break;
    }
    const type = raw[offset + 1];
    const data = raw.subarray(offset + 2, offset + 1 + len);
    visit(type, data);
    offset += len + 1;
  }
}

/** 回应包 Complete Local Name 0x09 / Short 0x08 */
export function extractLocalNameFromBytes(raw: Uint8Array): string | null {
  let shortName: string | null = null;
  let completeName: string | null = null;
  forEachAdStructure(raw, (type, data) => {
    if (type === 0x09) {
      completeName = utf8Decode(data);
    } else if (type === 0x08 && !completeName) {
      shortName = utf8Decode(data);
    }
  });
  return completeName ?? shortName;
}

/** 回应包 Service Data 0x16 + UUID AA02；兜底匹配 16 02 AA 字节序列 */
export function extractBgServiceDataFromBytes(raw: Uint8Array): Uint8Array | null {
  let found: Uint8Array | null = null;
  forEachAdStructure(raw, (type, data) => {
    if (found || type !== 0x16 || data.length < 2) {
      return;
    }
    const uuidShort = ((data[1] << 8) | data[0]).toString(16).toUpperCase().padStart(4, '0');
    if (uuidShort !== BG_SERVICE_UUID_SHORT) {
      return;
    }
    const normalized = normalizeAa02Payload(data.subarray(2));
    if (normalized) {
      found = normalized;
    }
  });
  if (found) {
    return found;
  }
  for (let i = 0; i + 13 <= raw.length; i += 1) {
    if (raw[i] === 0x16 && raw[i + 1] === 0x02 && raw[i + 2] === 0xaa) {
      const normalized = normalizeAa02Payload(raw.subarray(i + 3, i + 14));
      if (normalized) {
        return normalized;
      }
    }
  }
  return null;
}

export function scanRecordContainsAa02Marker(raw: Uint8Array): boolean {
  if (extractBgServiceDataFromBytes(raw)) {
    return true;
  }
  let found = false;
  forEachAdStructure(raw, (type, data) => {
    if (found || type !== 0x16 || data.length < 2) {
      return;
    }
    const uuidShort = ((data[1] << 8) | data[0]).toString(16).toUpperCase().padStart(4, '0');
    if (uuidShort === BG_SERVICE_UUID_SHORT) {
      found = true;
    }
  });
  return found;
}

/** 对齐 iOS：deviceName 仅 CBAdvertisementDataLocalNameKey */
export function getBgDeviceDisplayName(
  device: Device,
  mergedRaw?: Uint8Array | null,
  cachedName?: string | null,
): string {
  if (cachedName?.trim()) {
    return cachedName.trim();
  }
  const localName = device.localName?.trim();
  if (localName) {
    return localName;
  }
  if (mergedRaw?.length) {
    const fromMerged = extractLocalNameFromBytes(mergedRaw)?.trim();
    if (fromMerged) {
      return fromMerged;
    }
  }
  if (device.rawScanRecord) {
    const fromRaw = extractLocalNameFromBytes(base64ToBytes(device.rawScanRecord))?.trim();
    if (fromRaw) {
      return fromRaw;
    }
  }
  return device.name?.trim() ?? '';
}

function extractAa02FromServiceDataMap(
  serviceData: Record<string, unknown> | null | undefined,
): Uint8Array | null {
  if (!serviceData) {
    return null;
  }
  for (const [uuid, value] of Object.entries(serviceData)) {
    if (!isBgServiceUuid(uuid)) {
      continue;
    }
    const bytes = bytesFromEncodedField(value);
    const normalized = bytes ? normalizeAa02Payload(bytes) : null;
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

function extractServiceDataFromIosBlePlxJson(rawScanRecord: string): Uint8Array | null {
  if (Platform.OS !== 'ios') {
    return null;
  }
  try {
    const jsonText = utf8Decode(base64ToBytes(rawScanRecord));
    const payload = JSON.parse(jsonText) as {serviceData?: Record<string, unknown>};
    return extractAa02FromServiceDataMap(payload.serviceData ?? null);
  } catch {
    return null;
  }
}

/**
 * 对齐 iOS parseModelWithRssi：只取回应包 AA02 Service Data 11 字节
 * 优先级：cached → mergedServiceData → device.serviceData → raw/merged raw
 */
function getAa02ServiceDataBytes(
  device: Device,
  mergedRaw?: Uint8Array | null,
  cached?: Uint8Array | null,
  mergedServiceData?: Record<string, unknown> | null,
): Uint8Array | null {
  if (cached?.length === PROTOCOL.ADV_PAYLOAD_LEN) {
    return cached;
  }

  const fromMergedSvc = extractAa02FromServiceDataMap(mergedServiceData);
  if (fromMergedSvc) {
    return fromMergedSvc;
  }

  const fromDeviceSvc = extractAa02FromServiceDataMap(
    device.serviceData as Record<string, unknown> | null,
  );
  if (fromDeviceSvc) {
    return fromDeviceSvc;
  }

  if (device.rawScanRecord) {
    if (Platform.OS === 'ios') {
      const fromJson = extractServiceDataFromIosBlePlxJson(device.rawScanRecord);
      if (fromJson) {
        return fromJson;
      }
    }
    const fromRaw = extractBgServiceDataFromBytes(base64ToBytes(device.rawScanRecord));
    if (fromRaw) {
      return fromRaw;
    }
  }

  if (mergedRaw?.length) {
    const fromMerged = extractBgServiceDataFromBytes(mergedRaw);
    if (fromMerged) {
      return fromMerged;
    }
  }

  return null;
}

export function extractAa02BytesFromScanPayload(
  device: Device,
  mergedRaw?: Uint8Array | null,
  cached?: Uint8Array | null,
  mergedServiceData?: Record<string, unknown> | null,
): Uint8Array | null {
  return getAa02ServiceDataBytes(device, mergedRaw, cached, mergedServiceData);
}

function extractManufacturerFromRaw(raw: Uint8Array): Uint8Array | null {
  let found: Uint8Array | null = null;
  forEachAdStructure(raw, (type, data) => {
    if (!found && type === 0xff && data.length >= 2) {
      found = data;
    }
  });
  return found;
}

/** 广播包是否为协议默认 iBeacon */
export function isDefaultBgIBeaconRaw(raw: Uint8Array): boolean {
  const mfg = extractManufacturerFromRaw(raw);
  if (!mfg || mfg.length < 22) {
    return false;
  }
  if (mfg[0] !== 0x4c || mfg[1] !== 0x00 || mfg[2] !== 0x02 || mfg[3] !== 0x15) {
    return false;
  }
  const uuidHex = hexStringFromData(mfg.subarray(4, 20)).toUpperCase();
  return uuidHex === BG_IBEACON_UUID_HEX;
}

export function isDefaultBgIBeaconDevice(
  device: Device,
  mergedRaw?: Uint8Array | null,
): boolean {
  const mfg = bytesFromEncodedField(device.manufacturerData);
  if (mfg) {
    if (mfg.length >= 18 && mfg[0] === 0x02 && mfg[1] === 0x15) {
      const uuidHex = hexStringFromData(mfg.subarray(2, 18)).toUpperCase();
      if (uuidHex === BG_IBEACON_UUID_HEX) {
        return true;
      }
    }
    if (mfg.length >= 20 && mfg[0] === 0x4c && mfg[1] === 0x00) {
      if (mfg[2] === 0x02 && mfg[3] === 0x15) {
        const uuidHex = hexStringFromData(mfg.subarray(4, 20)).toUpperCase();
        if (uuidHex === BG_IBEACON_UUID_HEX) {
          return true;
        }
      }
    }
  }
  if (device.rawScanRecord && isDefaultBgIBeaconRaw(base64ToBytes(device.rawScanRecord))) {
    return true;
  }
  if (mergedRaw?.length && isDefaultBgIBeaconRaw(mergedRaw)) {
    return true;
  }
  return false;
}

export function extractBgServiceDataHex(
  device: Device,
  mergedRaw?: Uint8Array | null,
  cached?: Uint8Array | null,
  mergedServiceData?: Record<string, unknown> | null,
): string | null {
  const bytes = getAa02ServiceDataBytes(device, mergedRaw, cached, mergedServiceData);
  if (!bytes) {
    return null;
  }
  const hex = hexStringFromData(bytes);
  if (hex.length < BG_ADV_HEX_LEN) {
    return null;
  }
  return hex.substring(0, BG_ADV_HEX_LEN).toLowerCase();
}

export function shouldLogBgScanDevice(
  device: Device,
  mergedRaw?: Uint8Array | null,
  cachedName?: string | null,
): boolean {
  const name = getBgDeviceDisplayName(device, mergedRaw, cachedName).toUpperCase();
  if (name.includes('LW001-BG') || name.includes('LW001')) {
    return true;
  }
  if (isDefaultBgIBeaconDevice(device, mergedRaw)) {
    return true;
  }
  const keys = device.serviceData ? Object.keys(device.serviceData) : [];
  if (keys.some(k => isBgServiceUuid(k))) {
    return true;
  }
  if (mergedRaw?.length && scanRecordContainsAa02Marker(mergedRaw)) {
    return true;
  }
  return false;
}

export function logBgScanDebug(
  device: Device,
  mergedRaw?: Uint8Array | null,
  tag = 'diag',
  cachedName?: string | null,
  mergedServiceData?: Record<string, unknown> | null,
): void {
  if (!BG_SCAN_DEBUG) {
    return;
  }
  const now = Date.now();
  const last = scanDebugLastLogAt.get(device.id) ?? 0;
  if (now - last < SCAN_DEBUG_THROTTLE_MS) {
    return;
  }
  scanDebugLastLogAt.set(device.id, now);

  const svc = getAa02ServiceDataBytes(device, mergedRaw, null, mergedServiceData);
  const rawBytes = device.rawScanRecord ? base64ToBytes(device.rawScanRecord) : null;
  bgScanLog(
    `[${tag}]`,
    `id=${device.id}`,
    `name=${getBgDeviceDisplayName(device, mergedRaw, cachedName) || '(none)'}`,
    `rssi=${device.rssi}`,
    `iBeacon=${isDefaultBgIBeaconDevice(device, mergedRaw)}`,
    `serviceKeys=${device.serviceData ? Object.keys(device.serviceData).join(',') : '(none)'}`,
    `mergedSvcKeys=${mergedServiceData ? Object.keys(mergedServiceData).join(',') : '(none)'}`,
    `aa02Len=${svc?.length ?? 0}`,
    `aa02Hex=${svc ? hexStringFromData(svc) : '(none)'}`,
    `rawLen=${rawBytes?.length ?? 0}`,
    `mergedRawLen=${mergedRaw?.length ?? 0}`,
    rawBytes?.length
      ? `rawHead=${hexStringFromData(rawBytes.subarray(0, Math.min(40, rawBytes.length)))}`
      : '',
  );
}

export function logBgScanSuccess(
  device: Device,
  contentHex: string,
  deviceName: string,
): void {
  if (!BG_SCAN_DEBUG) {
    return;
  }
  bgScanLog('SUCCESS', device.id, deviceName, `rssi=${device.rssi}`, contentHex);
}

const loggedOnce = new Set<string>();
export function logBgScanOnce(message: string): void {
  if (!BG_SCAN_DEBUG || loggedOnce.has(message)) {
    return;
  }
  loggedOnce.add(message);
  bgScanLog(message);
}

export function resetBgScanDebugState(): void {
  scanDebugLastLogAt.clear();
  loggedOnce.clear();
}

function rawContainsBytePattern(raw: Uint8Array, pattern: Uint8Array): boolean {
  if (pattern.length === 0 || raw.length < pattern.length) {
    return false;
  }
  outer: for (let i = 0; i + pattern.length <= raw.length; i += 1) {
    for (let j = 0; j < pattern.length; j += 1) {
      if (raw[i + j] !== pattern[j]) {
        continue outer;
      }
    }
    return true;
  }
  return false;
}

/** LW001-BG 参考合并 ScanRecord 正好 60 字节（Android 上常见其它设备为 63 等，不能按长度筛 BG） */
export function isBgReferenceRawLen(len: number): boolean {
  return len >= 58 && len <= 62;
}

/** raw 中是否含 BG 协议字节特征（UUID / AA02 / LW001 名） */
export function rawHasBgSignatureBytes(raw: Uint8Array): boolean {
  return (
    rawContainsBgIBeaconUuid(raw) ||
    rawContainsAa02MarkerBytes(raw) ||
    rawContainsLw001Ascii(raw)
  );
}

/** @deprecated 过宽（63B 非 BG 设备也会命中），请用 rawHasBgSignatureBytes */
export function isBgTypicalIncomingRawLen(len: number): boolean {
  return isBgReferenceRawLen(len);
}

/** 在 raw 中搜索 BG iBeacon UUID 字节（不依赖 AD 解析） */
export function rawContainsBgIBeaconUuid(raw: Uint8Array): boolean {
  return rawContainsBytePattern(raw, BG_IBEACON_UUID_BYTES);
}

/** 在 raw 中搜索 AA02 Service Data 标记 16 02 AA */
export function rawContainsAa02MarkerBytes(raw: Uint8Array): boolean {
  for (let i = 0; i + 2 < raw.length; i += 1) {
    if (raw[i] === 0x16 && raw[i + 1] === 0x02 && raw[i + 2] === 0xaa) {
      return true;
    }
  }
  return false;
}

/** 在 merged raw 中搜索 LW001 ASCII（不依赖 AD 结构对齐） */
function rawContainsLw001Ascii(raw: Uint8Array): boolean {
  if (raw.length < 5) {
    return false;
  }
  const marker = [0x4c, 0x57, 0x30, 0x30, 0x31]; // LW001
  for (let i = 0; i + marker.length <= raw.length; i += 1) {
    if (marker.every((byte, index) => raw[i + index] === byte)) {
      return true;
    }
  }
  return false;
}

/** 任一 BG 特征：iBeacon UUID / AA02 / LW001 名 / AA02 serviceData */
export function deviceHasBgAdvertisementSignature(
  device: Device,
  mergedRaw?: Uint8Array | null,
  mergedServiceData?: Record<string, unknown> | null,
): boolean {
  if (isDefaultBgIBeaconDevice(device, mergedRaw)) {
    return true;
  }
  if (extractAa02FromServiceDataMap(mergedServiceData)) {
    return true;
  }
  if (extractAa02FromServiceDataMap(device.serviceData as Record<string, unknown> | null)) {
    return true;
  }
  const name = getBgDeviceDisplayName(device, mergedRaw).toUpperCase();
  if (name.includes('LW001')) {
    return true;
  }
  if (mergedRaw?.length && scanRecordContainsAa02Marker(mergedRaw)) {
    return true;
  }
  if (mergedRaw?.length) {
    if (
      rawContainsBgIBeaconUuid(mergedRaw) ||
      rawContainsAa02MarkerBytes(mergedRaw) ||
      rawContainsLw001Ascii(mergedRaw)
    ) {
      return true;
    }
  }
  if (device.rawScanRecord) {
    const raw = base64ToBytes(device.rawScanRecord);
    if (
      scanRecordContainsAa02Marker(raw) ||
      rawContainsLw001Ascii(raw) ||
      rawContainsBgIBeaconUuid(raw) ||
      rawContainsAa02MarkerBytes(raw)
    ) {
      return true;
    }
  }
  return false;
}

/** 启动扫描前自检：确认 JS 解析链与参考抓包一致 */
export function runBgScanReferenceSelfTest(): void {
  if (!BG_SCAN_DEBUG) {
    return;
  }
  const bytes = stringToData(BG_REFERENCE_ANDROID_SCAN_HEX);
  const aa02 = extractBgServiceDataFromBytes(bytes);
  const name = extractLocalNameFromBytes(bytes);
  const ibeacon = isDefaultBgIBeaconRaw(bytes);
  const aa02Hex = aa02 ? hexStringFromData(aa02).toLowerCase() : null;
  const ok =
    ibeacon &&
    aa02Hex === BG_REFERENCE_AA02_HEX &&
    name === BG_REFERENCE_DEVICE_NAME;
  bgScanLog(
    ok ? 'reference self-test OK' : 'reference self-test FAIL',
    `iBeacon=${ibeacon}`,
    `aa02=${aa02Hex ?? '(none)'}`,
    `name=${name ?? '(none)'}`,
    `rawLen=${bytes.length}`,
  );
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

/** 对齐 MKBGCentralManager.m parseModelWithRssi */
export function parseBgServiceDataHex(content: string): BgAdvParsed | null {
  if (content.length < BG_ADV_HEX_LEN) {
    return null;
  }

  const deviceType = content.substring(0, 2);
  const txPower = parseInt(signedHexTurnString(content.substring(2, 4)), 10);
  const binaryHex = binaryByHex(content.substring(4, 6));

  const moved = binaryHex.charAt(2) === '1';
  const idle = binaryHex.charAt(3) === '1';
  const disassembled = binaryHex.charAt(4) === '1';
  const lowBattery = binaryHex.charAt(5) === '1';
  const workStateString = binaryHex.substring(6, 8);

  let workState = '0';
  if (workStateString === '01') {
    workState = '1';
  } else if (workStateString === '10') {
    workState = '2';
  } else if (workStateString === '11') {
    workState = '3';
  }

  const voltage = getDecimalStringWithHex(content, 6, 4);
  const tempMac = content.substring(10, 22).toUpperCase();
  const macAddress = `${tempMac.substring(0, 2)}:${tempMac.substring(2, 4)}:${tempMac.substring(4, 6)}:${tempMac.substring(6, 8)}:${tempMac.substring(8, 10)}:${tempMac.substring(10, 12)}`;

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