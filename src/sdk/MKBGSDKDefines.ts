/**
 * MKBGSDKNormalDefines — enums and types (LW001-BG / MKLoRaWAN-BG)
 */

export enum CentralConnectStatus {
  Unknown = 0,
  Connecting,
  Connected,
  ConnectedFailed,
  Disconnect,
}

export enum CentralManagerStatus {
  Unable = 0,
  Enable,
}

export enum FilterRulesType {
  ClassA = 0,
  ClassB,
}

export enum DeviceMode {
  Off = 0,
  Standby,
  Periodic,
  Timing,
  Motion,
}

export enum RepoweredDefaultMode {
  Off = 0,
  RevertToLastMode,
}

export enum LowPowerPrompt {
  FivePercent = 0,
  TenPercent,
}

export enum V2LowPowerPrompt {
  TenPercent = 0,
  TwentyPercent,
  ThirtyPercent,
  FortyPercent,
  FiftyPercent,
  SixtyPercent,
}

export enum PositioningStrategy {
  WiFi = 0,
  BLE,
  GPS,
  WiFiAndGps,
  BleAndGps,
  WiFiAndBle,
  WiFiAndBleAndGps,
}

export enum BLELogicalRelationship {
  OR = 0,
  AND,
}

export enum FilterRules {
  Off = 0,
  Forward,
  Reverse,
}

export enum GpsFixMode {
  Mode2d = 0,
  Mode3d,
  Auto,
}

export enum GpsMode {
  Portable = 0,
  Stationary,
  Pedestrian,
  Automotive,
  AtSea,
  AirborneLessThan1g,
  AirborneLessThan2g,
  AirborneLessThan4g,
  Wrist,
  Bike,
}

export enum LoRaWanRegion {
  AS923 = 0,
  AU915,
  CN470,
  CN779,
  EU433,
  EU868,
  KR920,
  IN865,
  US915,
  RU864,
}

export enum LoRaWanModem {
  ABP = 0,
  OTAA,
}

export enum LoRaWanMessageType {
  Unconfirm = 0,
  Confirm,
}

export enum TxPower {
  Neg40dBm = 0,
  Neg20dBm,
  Neg16dBm,
  Neg12dBm,
  Neg8dBm,
  Neg4dBm,
  dBm0,
  dBm2,
  dBm3,
  dBm4,
  dBm5,
  dBm6,
  dBm7,
  dBm8,
}

export enum PHYMode {
  BLE4 = 0,
  BLE5,
  CodedBLE5,
  BLE4AndBLE5,
}

export enum OnOffMethod {
  MultipleApproaches = 0,
  ContinuousApproach,
}

export interface BLEFilterRawData {
  dataType?: string;
  minIndex: number;
  maxIndex: number;
  rawData: string;
}

export interface TimingModeTimePoint {
  hour: number;
  minuteGear: number;
}

export interface MotionModeEvents {
  notifyEventOnStart: boolean;
  fixOnStart: boolean;
  notifyEventInTrip: boolean;
  fixInTrip: boolean;
  notifyEventOnEnd: boolean;
  fixOnEnd: boolean;
}

export interface IndicatorSettings {
  Tamper: boolean;
  LowPower: boolean;
  InBluetoothFix: boolean;
  BTFixSuccessful: boolean;
  FailToBTFix: boolean;
  InGPSFix: boolean;
  GPSFixsuccessful: boolean;
  FailToGPSFix: boolean;
  InWIFIFix: boolean;
  WIFIFixSuccessful: boolean;
  FailToWIFIFix: boolean;
}

/** LW001-BG protocol constants（对齐 MKBGPeripheral / MKBGCentralManager.m） */
export const PROTOCOL = {
  HEAD_SINGLE: 0xed,
  HEAD_PACKET: 0xee,
  FLAG_READ: 0x00,
  FLAG_WRITE: 0x01,
  FLAG_NOTIFY: 0x02,
  MAX_DATA_LEN_IOS: 178,
  MAX_DATA_LEN: 240,
  SERVICE_CUSTOM: 'AA00',
  CHAR_PASSWORD: 'AA00',
  CHAR_DISCONNECT: 'AA01',
  CHAR_CUSTOM: 'AA02',
  CHAR_STORAGE: 'AA03',
  CHAR_LOG: 'AA05',
  DIS_SERVICE: '180A',
  BATTERY_SERVICE: '180F',
  BATTERY_LEVEL: '2A19',
  SCAN_SERVICE_UUIDS: ['AA02'] as const,
  ADV_PAYLOAD_LEN: 11,
  DEFAULT_PASSWORD: 'Moko4321',
  SUPER_PASSWORD: 'MOKOMOKO',
} as const;

/** 对齐 MKBGCentralManager.m parseModelWithRssi */
export interface ScannedDeviceModel {
  id: string;
  rssi: number;
  deviceName: string;
  macAddress: string;
  deviceType: string;
  txPower: number;
  moved: boolean;
  idle: boolean;
  disassembled: boolean;
  lowBattery: boolean;
  workState: string;
  voltage: string;
  needPassword: boolean;
  connectable: boolean;
}
