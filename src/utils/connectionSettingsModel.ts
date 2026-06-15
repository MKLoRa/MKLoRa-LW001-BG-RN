import {LoRaWanModem, LoRaWanRegion} from '../sdk/MKBGSDKDefines';

/** UI region index 0–9 ↔ LoRaWanRegion / 设备频段字节（对齐 MKBGLoRaSettingModel RegionList Third Party NS） */
export const REGION_OPTIONS = [
  'AS923',
  'AU915',
  'CN470',
  'CN779',
  'EU433',
  'EU868',
  'KR920',
  'IN865',
  'US915',
  'RU864',
] as const;

export const MODEM_OPTIONS = ['ABP', 'OTAA'] as const;

/** 对齐 iOS MKBGLoRaSettingController Message Type */
export const MESSAGE_TYPE_OPTIONS = ['Unconfirmed', 'Confirmed'] as const;

/** UI 下标即设备频段键 0–9（Third Party NS 下 currentRegion == region） */
export function regionDeviceHexFromUiIndex(uiIndex: number): string {
  if (uiIndex >= 0 && uiIndex <= 9) {
    return uiIndex.toString(16).padStart(2, '0');
  }
  return '00';
}

/** 1=ABP, 2=OTAA (iOS model) */
export type ConnectionSettingsState = {
  modem: number;
  devEUI: string;
  appEUI: string;
  appKey: string;
  devAddr: string;
  appSKey: string;
  nwkSKey: string;
  region: number;
  needAdvanceSetting: boolean;
  advancedStatus: boolean;
  CHL: number;
  CHH: number;
  dutyIsOn: boolean;
  join: number;
  adrIsOn: boolean;
  /** 1 或 2，配置 uplink 时 twice = transmissions === 2 */
  transmissions: number;
  DRL: number;
  DRH: number;
  /** 对齐 MKBGLoRaSettingConfigModel.supportMessageType */
  supportMessageType: boolean;
  /** 0=Unconfirmed, 1=Confirmed */
  messageType: number;
  /** 读取到的设备频段键（0/1/5/6/…），用于判断 Region 是否需写入 */
  deviceRegionKey?: number;
};

export const DEFAULT_CONNECTION_SETTINGS: ConnectionSettingsState = {
  modem: 1,
  devEUI: '',
  appEUI: '',
  appKey: '',
  devAddr: '',
  appSKey: '',
  nwkSKey: '',
  region: 0,
  needAdvanceSetting: true,
  advancedStatus: false,
  CHL: 0,
  CHH: 15,
  dutyIsOn: false,
  join: 0,
  adrIsOn: true,
  transmissions: 1,
  DRL: 0,
  DRH: 0,
  supportMessageType: true,
  messageType: 0,
};

/** 读取频段 → UI 下标（BG 设备值 0–9 与 LoRaWanRegion 枚举一致） */
export function exchangeRegionFromDevice(deviceRegion: number): number {
  if (deviceRegion >= 0 && deviceRegion <= 9) {
    return deviceRegion;
  }
  return LoRaWanRegion.EU868;
}

/**
 * 设备 read modem → Model 1=ABP / 2=OTAA（iOS MKBGSLoRaSettingModel，与 LoRa Tab 1=ABP/0=OTAA 兼容）
 */
export function deviceModemToUiModel(deviceModem: number): number {
  if (deviceModem === 1 || deviceModem === 2) {
    return deviceModem;
  }
  return deviceModem === 0 ? 2 : 1;
}

export function uiModemToDeviceModem(uiModem: number): LoRaWanModem {
  return (uiModem - 1) as LoRaWanModem;
}

/** iOS bg_configRegion:currentRegion — UI 下标即 LoRaWanRegion 枚举值 */
export function uiRegionToLoRaWanRegion(uiIndex: number): LoRaWanRegion {
  if (uiIndex >= 0 && uiIndex <= 9) {
    return uiIndex as LoRaWanRegion;
  }
  return LoRaWanRegion.EU868;
}

function loadStringWithMaxValue(max: number): string[] {
  return Array.from({length: max + 1}, (_, i) => String(i));
}

export function chlValueList(region: number): string[] {
  if (region === 1 || region === 8) {
    return loadStringWithMaxValue(63);
  }
  if (region === 2) {
    return loadStringWithMaxValue(95);
  }
  if (region === 3 || region === 4 || region === 5 || region === 6 || region === 7) {
    return loadStringWithMaxValue(2);
  }
  return loadStringWithMaxValue(1);
}

export function chhValueList(region: number, chl: number): string[] {
  const list = chlValueList(region);
  return list.slice(chl);
}

export function drValueList(region: number): string[] {
  if (region === 0) {
    return ['2', '3', '4', '5'];
  }
  if (region === 1) {
    return ['2', '3', '4', '5', '6'];
  }
  if (region === 8) {
    return loadStringWithMaxValue(4);
  }
  return loadStringWithMaxValue(5);
}

export function drlValueList(region: number): string[] {
  return drValueList(region);
}

export function drhValueList(region: number, drl: number): string[] {
  const list = drlValueList(region);
  const lowIndex = Math.max(
    0,
    list.findIndex(v => Number(v) === drl),
  );
  return list.slice(lowIndex);
}

export function indexInList(list: string[], value: number): number {
  const idx = list.findIndex(v => Number(v) === value);
  return idx >= 0 ? idx : 0;
}

export function showCHSection(region: number): boolean {
  return region === 1 || region === 2 || region === 8;
}

export function showDutySection(region: number): boolean {
  return region === 3 || region === 4 || region === 5 || region === 9;
}

export function showJoinSection(region: number): boolean {
  return (
    region === 2 ||
    region === 3 ||
    region === 4 ||
    region === 5 ||
    region === 6 ||
    region === 7 ||
    region === 9
  );
}

/** iOS configAdvanceSettingDefaultParams */
export function advanceDefaultsForRegion(
  region: number,
  base: ConnectionSettingsState,
): Partial<ConnectionSettingsState> {
  const next: Partial<ConnectionSettingsState> = {
    CHL: 0,
    dutyIsOn: false,
    adrIsOn: true,
  };
  if (region === 1 || region === 8) {
    next.CHL = 8;
    next.CHH = 15;
  } else if (region === 2) {
    next.CHH = 7;
  } else if (region === 3 || region === 4 || region === 5 || region === 6 || region === 7) {
    next.CHH = 2;
  } else if (region === 0 || region === 9) {
    next.CHH = 1;
  }
  if (region === 0 || region === 1) {
    next.join = 2;
    next.DRL = 2;
    next.DRH = 2;
  } else {
    next.join = 0;
    next.DRL = 0;
    next.DRH = 0;
  }
  return next;
}

const HEX_RE = /^[0-9a-fA-F]*$/;

export function isValidHex(s: string, len?: number): boolean {
  if (!s || !HEX_RE.test(s)) {
    return false;
  }
  if (len != null && s.length !== len) {
    return false;
  }
  return true;
}

export function filterHexInput(text: string, maxLength: number): string {
  return text.replace(/[^0-9a-fA-F]/gi, '').slice(0, maxLength).toLowerCase();
}

export function filterDigits(text: string, maxLength: number): string {
  return text.replace(/\D/g, '').slice(0, maxLength);
}

/** iOS MKBGSLoRaSettingModel checkParams */
export function validateConnectionSettings(
  s: ConnectionSettingsState,
): boolean {
  if (s.modem !== 1 && s.modem !== 2) {
    return false;
  }
  if (!isValidHex(s.devEUI, 16) || !isValidHex(s.appEUI, 16)) {
    return false;
  }
  if (s.modem === 1) {
    if (
      !isValidHex(s.devAddr, 8) ||
      !isValidHex(s.nwkSKey, 32) ||
      !isValidHex(s.appSKey, 32)
    ) {
      return false;
    }
  } else if (!isValidHex(s.appKey, 32)) {
    return false;
  }
  if (s.region < 0 || s.region > 9) {
    return false;
  }
  if (s.supportMessageType && s.messageType !== 0 && s.messageType !== 1) {
    return false;
  }
  if (!s.needAdvanceSetting || !s.advancedStatus) {
    return true;
  }
  if (showCHSection(s.region)) {
    if (s.CHL < 0 || s.CHL > 95 || s.CHH < s.CHL || s.CHH > 95) {
      return false;
    }
  }
  if (showJoinSection(s.region)) {
    if (s.join < 0 || s.join > 15) {
      return false;
    }
  }
  if (s.DRL < 0 || s.DRL > 15 || s.DRH < s.DRL || s.DRH > 15) {
    return false;
  }
  return true;
}

export const SAVE_VALIDATION_MSG =
  'Opps！Save failed. Please check the input characters and try again.';
