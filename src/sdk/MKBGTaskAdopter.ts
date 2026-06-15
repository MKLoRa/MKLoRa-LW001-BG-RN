/**
 * MKBGTaskAdopter — TypeScript port of MKBGTaskAdopter.m
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKBGSDKDataAdopter';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  const n = uuid.replace(/-/g, '').toUpperCase();
  return n.length >= 8 ? n.substring(4, 8) : n;
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    const slice = data.subarray(start);
    let raw = '';
    for (let i = 0; i < slice.length; i++) {
      raw += String.fromCharCode(slice[i]);
    }
    try {
      return decodeURIComponent(escape(raw));
    } catch {
      return raw;
    }
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function parseBleFilterRawDataList(content: string): Record<string, unknown>[] {
  const filterList: Record<string, unknown>[] = [];
  let subIndex = 2;
  for (let i = 0; i < 5; i += 1) {
    const index0Len = getDecimalWithHex(content, subIndex, 2);
    const index0Data = hexSubstring(content, subIndex + 2, index0Len * 2);
    filterList.push({
      dataType: hexSubstring(index0Data, 0, 2),
      minIndex: getDecimalStringWithHex(index0Data, 2, 2),
      maxIndex: getDecimalStringWithHex(index0Data, 4, 2),
      rawData: index0Data.substring(6),
      index: i,
    });
    subIndex += index0Data.length + 2;
    if (subIndex >= content.length) {
      break;
    }
  }
  return filterList;
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  if (readString.substring(0, 2) !== 'ed') {
    return {};
  }
  const dataLen = getDecimalWithHex(readString, 6, 2);
  const frameLen = dataLen + 4;
  if (readData.length < frameLen) {
    return {};
  }
  const frame = readData.subarray(0, frameLen);
  const frameHex = hexStringFromData(frame);
  const flag = frameHex.substring(2, 4);
  const cmd = frameHex.substring(4, 6);
  let content = '';
  if (dataLen > 0) {
    content = frameHex.substring(8, 8 + dataLen * 2);
  }
  if (flag === '00') {
    return parseCustomReadData(content, cmd, frame);
  }
  if (flag === '01') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_bg_defaultTaskOperationID;
  let result: Record<string, unknown> = {};

      if (cmd === '04') {
          //读取设备当前时区
          result = {
              timeZone:signedHexTurnString(content),
          };
          operationID = TaskOperationID.mk_bg_taskReadTimeZoneOperation;
      }else if (cmd === '05') {
          //读取设备连接密码
          const password = utf8StringFromData(data, 4);
          result = {
              password:(isValidStr(password) ? password : ''),
          };
          operationID = TaskOperationID.mk_bg_taskReadPasswordOperation;
      }else if (cmd === '06') {
          //读取工作模式
          const mode = getDecimalStringWithHex(content, 0, content.length);
          result = {
              mode:mode,
          };
          operationID = TaskOperationID.mk_bg_taskReadWorkModeOperation;
      }else if (cmd === '07') {
          //读取设备上电后模式选择
          const mode = getDecimalStringWithHex(content, 0, content.length);
          result = {
              mode:mode,
          };
          operationID = TaskOperationID.mk_bg_taskReadRepoweredDefaultModeOperation;
      }else if (cmd === '08') {
          //读取心跳间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_bg_taskReadDeviceHeartbeatIntervalOperation;
      }else if (cmd === '09') {
          //读取磁簧开关关机功能
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadOffByMagnetStatusOperation;
      }else if (cmd === '0a') {
          //读取关机信息上报
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadShutdownPayloadStatusOperation;
      }else if (cmd === '0b') {
          //读取设备离线定位状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadOfflineFixStatusOperation;
      }else if (cmd === '0c') {
          //读取低电参数
          const binary = binaryByHex(content);
          const prompt = hexSubstring(binary, 7, 1);
          const isOn = binary.charAt(6) === '1';
          result = {
              prompt:prompt,
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadLowPowerParamsOperation;
      }else if (cmd === '0d') {
          //读取指示灯功能
          const indicatorSettings = fetchIndicatorSettings(content);
          result = {
              indicatorSettings:indicatorSettings,
          };
          operationID = TaskOperationID.mk_bg_taskReadIndicatorSettingsOperation;
      }else if (cmd === '0e') {
          //读取芯片温度
          const temperature = String(parseInt(signedHexTurnString(content), 10) || 0);
          result = {
              temperature:temperature,
          };
          operationID = TaskOperationID.mk_bg_taskReadTemperatureOfChipOperation;

      }else if (cmd === '0f') {
          //读取当前系统时区时间
          let year = getDecimalStringWithHex(content, 0, 4);
          let month = getDecimalStringWithHex(content, 4, 2);
          if (month.length === 1) { month = '0' + month; }
          let day = getDecimalStringWithHex(content, 6, 2);
          if (day.length === 1) { day = '0' + day; }
          let hour = getDecimalStringWithHex(content, 8, 2);
          if (hour.length === 1) { hour = '0' + hour; }
          let minute = getDecimalStringWithHex(content, 10, 2);
          if (minute.length === 1) { minute = '0' + minute; }
          let second = getDecimalStringWithHex(content, 12, 2);
          if (second.length === 1) { second = '0' + second; }
          result = {
              year:year,
              month:month,
              day:day,
              hour:hour,
              minute:minute,
              second:second,
          };
          operationID = TaskOperationID.mk_bg_taskReadCurrentSystemTimeZoneTimeOperation;

      }else if (cmd === '11') {
          //读取电池电量
          const batteryPower = getDecimalStringWithHex(content, 0, content.length);
          result = {
              batteryLevel:batteryPower,
          };
          operationID = TaskOperationID.mk_bg_taskReadBatteryLevelOperation;
      }else if (cmd === '12') {
          //读取芯片MAC
          const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;
          result = {macAddress:macAddress.toUpperCase()};
          operationID = TaskOperationID.mk_bg_taskReadMacAddressOperation;
      }else if (cmd === '13') {
          //读取产测状态
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_bg_taskReadPCBAStatusOperation;
      }else if (cmd === '14') {
          //读取自检故障原因
          result = {
              status:content,
          };
          operationID = TaskOperationID.mk_bg_taskReadSelftestStatusOperation;
      }else if (cmd === '15') {
          //读取磁簧开关机方式
          const method = getDecimalStringWithHex(content, 0, content.length);
          result = {
              method:method,
          };
          operationID = TaskOperationID.mk_bg_taskReadOnOffMethodOperation;
      }else if (cmd === '17') {
          //读取电池信息
          const workTimes = getDecimalStringWithHex(content, 0, 8);
          const advCount = getDecimalStringWithHex(content, 8, 8);
          const axisWakeupTimes = getDecimalStringWithHex(content, 16, 8);
          const blePostionTimes = getDecimalStringWithHex(content, 24, 8);
          const wifiPostionTimes = getDecimalStringWithHex(content, 32, 8);
          const gpsPostionTimes = getDecimalStringWithHex(content, 40, 8);
          const loraSendCount = getDecimalStringWithHex(content, 48, 8);
          const loraPowerConsumption = getDecimalStringWithHex(content, 56, 8);
          const batteryPower = getDecimalStringWithHex(content, 64, 8);
          const staticReportCount = getDecimalStringWithHex(content, 72, 8);
          const moveReportCount = getDecimalStringWithHex(content, 80, 8);

          result = {
              workTimes:workTimes,
              advCount:advCount,
              axisWakeupTimes:axisWakeupTimes,
              blePostionTimes:blePostionTimes,
              wifiPostionTimes:wifiPostionTimes,
              gpsPostionTimes:gpsPostionTimes,
              loraSendCount:loraSendCount,
              loraPowerConsumption:loraPowerConsumption,
              batteryPower:batteryPower,
              staticReportCount:staticReportCount,
              moveReportCount:moveReportCount,
          };
          operationID = TaskOperationID.mk_bg_taskReadBatteryInformationOperation;
      }else if (cmd === '18') {
          //读取上一周期电池电量消耗
          const workTimes = getDecimalStringWithHex(content, 0, 8);
          const advCount = getDecimalStringWithHex(content, 8, 8);
          const axisWakeupTimes = getDecimalStringWithHex(content, 16, 8);
          const blePostionTimes = getDecimalStringWithHex(content, 24, 8);
          const wifiPostionTimes = getDecimalStringWithHex(content, 32, 8);
          const gpsPostionTimes = getDecimalStringWithHex(content, 40, 8);
          const loraSendCount = getDecimalStringWithHex(content, 48, 8);
          const loraPowerConsumption = getDecimalStringWithHex(content, 56, 8);
          const batteryPower = getDecimalStringWithHex(content, 64, 8);
          const staticReportCount = getDecimalStringWithHex(content, 72, 8);
          const moveReportCount = getDecimalStringWithHex(content, 80, 8);

          result = {
              workTimes:workTimes,
              advCount:advCount,
              axisWakeupTimes:axisWakeupTimes,
              blePostionTimes:blePostionTimes,
              wifiPostionTimes:wifiPostionTimes,
              gpsPostionTimes:gpsPostionTimes,
              loraSendCount:loraSendCount,
              loraPowerConsumption:loraPowerConsumption,
              batteryPower:batteryPower,
              staticReportCount:staticReportCount,
              moveReportCount:moveReportCount,
          };
          operationID = TaskOperationID.mk_bg_taskReadLastCycleBatteryInformationOperation;
      }else if (cmd === '19') {
          //读取所有周期电池电量消耗
          const workTimes = getDecimalStringWithHex(content, 0, 8);
          const advCount = getDecimalStringWithHex(content, 8, 8);
          const axisWakeupTimes = getDecimalStringWithHex(content, 16, 8);
          const blePostionTimes = getDecimalStringWithHex(content, 24, 8);
          const wifiPostionTimes = getDecimalStringWithHex(content, 32, 8);
          const gpsPostionTimes = getDecimalStringWithHex(content, 40, 8);
          const loraSendCount = getDecimalStringWithHex(content, 48, 8);
          const loraPowerConsumption = getDecimalStringWithHex(content, 56, 8);
          const batteryPower = getDecimalStringWithHex(content, 64, 8);
          const staticReportCount = getDecimalStringWithHex(content, 72, 8);
          const moveReportCount = getDecimalStringWithHex(content, 80, 8);

          result = {
              workTimes:workTimes,
              advCount:advCount,
              axisWakeupTimes:axisWakeupTimes,
              blePostionTimes:blePostionTimes,
              wifiPostionTimes:wifiPostionTimes,
              gpsPostionTimes:gpsPostionTimes,
              loraSendCount:loraSendCount,
              loraPowerConsumption:loraPowerConsumption,
              batteryPower:batteryPower,
              staticReportCount:staticReportCount,
              moveReportCount:moveReportCount,
          };
          operationID = TaskOperationID.mk_bg_taskReadAllCycleBatteryInformationOperation;
      }else if (cmd === '1a') {
          //读取低电触发心跳开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadLowPowerPayloadStatusOperation;
      }else if (cmd === '1b') {
          //读取低电百分比
          result = {
              prompt:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLowPowerPromptOperation;
      }else if (cmd === '1d') {
          //读取充电自动开机功能
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadAutoPowerOnAfterChargingOperation;
      }else if (cmd === '20') {
          //读取定期模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadPeriodicModePositioningStrategyOperation;
      }else if (cmd === '21') {
          //读取定期模式上报间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_bg_taskReadPeriodicModeReportIntervalOperation;
      }else if (cmd === '22') {
          //读取定时模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadTimingModePositioningStrategyOperation;
      }else if (cmd === '23') {
          //读取定时模式时间点
          const list = parseTimingModeReportingTimePoint(content);

          result = {
              pointList:list,
          };
          operationID = TaskOperationID.mk_bg_taskReadTimingModeReportingTimePointOperation;
      }else if (cmd === '24') {
          //读取运动模式事件
          const binaryHex = binaryByHex(content);

          const notifyEventOnStart = binaryHex.charAt(7) === '1';
          const fixOnStart = binaryHex.charAt(6) === '1';
          const notifyEventInTrip = binaryHex.charAt(5) === '1';
          const fixInTrip = binaryHex.charAt(4) === '1';
          const notifyEventOnEnd = binaryHex.charAt(3) === '1';
          const fixOnEnd = binaryHex.charAt(2) === '1';
          result = {
              notifyEventOnStart:notifyEventOnStart,
              fixOnStart:fixOnStart,
              notifyEventInTrip:notifyEventInTrip,
              fixInTrip:fixInTrip,
              notifyEventOnEnd:notifyEventOnEnd,
              fixOnEnd:fixOnEnd
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeEventsOperation;
      }else if (cmd === '25') {
          //读取运动开始定位上报次数
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '26') {
          //读取运动开始定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModePosStrategyOnStartOperation;
      }else if (cmd === '27') {
          //读取运动中定位间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeReportIntervalInTripOperation;
      }else if (cmd === '28') {
          //读取运动中定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModePosStrategyInTripOperation;
      }else if (cmd === '29') {
          //读取运动结束判断时间
          const time = getDecimalStringWithHex(content, 0, content.length);
          result = {
              time:time,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeTripEndTimeoutOperation;
      }else if (cmd === '2a') {
          //读取运动结束判断时间
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '2b') {
          //读取运动结束定位间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '2c') {
          //读取运动结束定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadMotionModePosStrategyOnEndOperation;
      }else if (cmd === '2d') {
          //读取下行请求定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_bg_taskReadDownlinkForPositioningStrategyOperation;
      }else if (cmd === '30') {
          //读取WIFI定位超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadWifiPositioningTimeoutOperation;
      }else if (cmd === '31') {
          //读取WIFI定位成功BSSID数量
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadWifiNumberOfBSSIDOperation;
      }else if (cmd === '32') {
          //读取BLE定位超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEPositioningTimeoutOperation;
      }else if (cmd === '33') {
          //读取BLE定位成功Mac数量
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadBLENumberOfMacOperation;
      }else if (cmd === '34') {
          //读取蓝牙过滤规则开关与或逻辑
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadBLELogicalRelationshipOperation;
      }else if (cmd === '35') {
          //读取蓝牙过滤规则1开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterAStatusOperation;
      }else if (cmd === '36') {
          //读取蓝牙过滤规则1的过滤广播名称
          const rule = getDecimalStringWithHex(content, 0, 2);
          let deviceName = '';
          if (parseInt(rule, 10) > 0 && content.length > 2) {
              deviceName = utf8StringFromData(data, 5);
          }
          if (!isValidStr(deviceName)) {
              deviceName = '';
          }
          result = {
              rule:rule,
              deviceName:deviceName,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterADeviceNameOperation;
      }else if (cmd === '37') {
          //读取蓝牙过滤规则1过滤的mac地址
          const rule = getDecimalStringWithHex(content, 0, 2);
          let macAddress = '';
          if (parseInt(rule, 10) > 0 && content.length > 2) {
              macAddress = hexSubstring(content, 2, content.length - 2);
          }
          result = {
              rule:rule,
              macAddress:macAddress
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterADeviceMacOperation;
      }else if (cmd === '38') {
          //读取蓝牙过滤规则1过滤的major范围
          const rule = getDecimalStringWithHex(content, 0, 2);
          let majorLow = '';
          let majorHigh = '';
          if (parseInt(rule, 10) > 0 && content.length == 10) {
              majorLow = getDecimalStringWithHex(content, 2, 4);
              majorHigh = getDecimalStringWithHex(content, 6, 4);
          }
          result = {
              rule:rule,
              majorLow:majorLow,
              majorHigh:majorHigh,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterAMajorOperation;
      }else if (cmd === '39') {
          //读取蓝牙过滤规则1过滤的minor范围
          const rule = getDecimalStringWithHex(content, 0, 2);
          let minorLow = '';
          let minorHigh = '';
          if (parseInt(rule, 10) > 0 && content.length == 10) {
              minorLow = getDecimalStringWithHex(content, 2, 4);
              minorHigh = getDecimalStringWithHex(content, 6, 4);
          }
          result = {
              rule:rule,
              minorLow:minorLow,
              minorHigh:minorHigh,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterAMinorOperation;
      }else if (cmd === '3a') {
          //读取蓝牙过滤规则1过滤的原始数据
          const rule = getDecimalStringWithHex(content, 0, 2);
          const filterList = parseInt(rule, 10) > 0 ? parseBleFilterRawDataList(content) : [];
          result = {
              rule:rule,
              filterList:filterList,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterARawDataOperation;
      }else if (cmd === '3b') {
          //读取蓝牙过滤规则1过滤的UUID
          const rule = getDecimalStringWithHex(content, 0, 2);
          let uuid = '';
            if (parseInt(rule, 10) > 0 && content.length > 2) {
                uuid = hexSubstring(content, 2, content.length - 2);
            }
          result = {
              rule:rule,
              uuid:uuid
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterAUUIDOperation;
      }else if (cmd === '3c') {
          //读取蓝牙过滤规则1过滤的RSSI
          const rssi = signedHexTurnString(content);
          result = {
              rssi:rssi,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterARssiOperation;
      }else if (cmd === '3e') {
          //读取蓝牙过滤规则2开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBStatusOperation;
      }else if (cmd === '3f') {
          //读取蓝牙过滤规则2的过滤广播名称
          const rule = getDecimalStringWithHex(content, 0, 2);
          let deviceName = '';
          if (parseInt(rule, 10) > 0 && content.length > 2) {
              deviceName = utf8StringFromData(data, 5);
          }
          if (!isValidStr(deviceName)) {
              deviceName = '';
          }
          result = {
              rule:rule,
              deviceName:deviceName,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBDeviceNameOperation;
      }else if (cmd === '40') {
          //读取蓝牙过滤规则2过滤的mac地址
          const rule = getDecimalStringWithHex(content, 0, 2);
          let macAddress = '';
          if (parseInt(rule, 10) > 0 && content.length > 2) {
              macAddress = hexSubstring(content, 2, content.length - 2);
          }
          result = {
              rule:rule,
              macAddress:macAddress
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBDeviceMacOperation;
      }else if (cmd === '41') {
          //读取蓝牙过滤规则2过滤的major范围
          const rule = getDecimalStringWithHex(content, 0, 2);
          let majorLow = '';
          let majorHigh = '';
          if (parseInt(rule, 10) > 0 && content.length == 10) {
              majorLow = getDecimalStringWithHex(content, 2, 4);
              majorHigh = getDecimalStringWithHex(content, 6, 4);
          }
          result = {
              rule:rule,
              majorLow:majorLow,
              majorHigh:majorHigh,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBMajorOperation;
      }else if (cmd === '42') {
          //读取蓝牙过滤规则2过滤的minor范围
          const rule = getDecimalStringWithHex(content, 0, 2);
          let minorLow = '';
          let minorHigh = '';
          if (parseInt(rule, 10) > 0 && content.length == 10) {
              minorLow = getDecimalStringWithHex(content, 2, 4);
              minorHigh = getDecimalStringWithHex(content, 6, 4);
          }
          result = {
              rule:rule,
              minorLow:minorLow,
              minorHigh:minorHigh,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBMinorOperation;
      }else if (cmd === '43') {
          //读取蓝牙过滤规则2过滤的原始数据
          const rule = getDecimalStringWithHex(content, 0, 2);
          const filterList = parseInt(rule, 10) > 0 ? parseBleFilterRawDataList(content) : [];
          result = {
              rule:rule,
              filterList:filterList,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBRawDataOperation;
      }else if (cmd === '44') {
          //读取蓝牙过滤规则2过滤的UUID
          const rule = getDecimalStringWithHex(content, 0, 2);
          let uuid = '';
            if (parseInt(rule, 10) > 0 && content.length > 2) {
                uuid = hexSubstring(content, 2, content.length - 2);
            }
          result = {
              rule:rule,
              uuid:uuid
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBUUIDOperation;
      }else if (cmd === '45') {
          //读取蓝牙过滤规则2过滤的RSSI
          const rssi = signedHexTurnString(content);
          result = {
              rssi:rssi,
          };
          operationID = TaskOperationID.mk_bg_taskReadBLEFilterBRssiOperation;
      }else if (cmd === '47') {
          //读取GPS冷启动超时时间
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsColdStardTimeOperation;
      }else if (cmd === '48') {
          //读取GPS粗定位精度
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsCoarseAccuracyMaskOperation;
      }else if (cmd === '49') {
          //读取GPS精确定位精度
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsFineAccuracyTargetOperation;
      }else if (cmd === '4a') {
          //读取GPS粗定位超时时间
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsCoarseTimeOperation;
      }else if (cmd === '4b') {
          //读取GPS精确定位超时时间
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsFineTimeOperation;
      }else if (cmd === '4c') {
          //读取GPS位置精度因子
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsPDOPLimitOperation;
      }else if (cmd === '4d') {
          //读取GPS搜星模式
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsFixModeOperation;
      }else if (cmd === '4e') {
          //读取GPS模式
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsModeOperation;
      }else if (cmd === '4f') {
          //读取GPS定位预算
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsTimeBudgetOperation;
      }else if (cmd === '50') {
          //读取GPS辅助定位状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsAutonomousAidingStatusOperation;
      }else if (cmd === '51') {
          //读取GPS辅助定位精度
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsAdingAccuracyOperation;
      }else if (cmd === '52') {
          //读取GPS辅助定位超时时间
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsAidingTimeOperation;
      }else if (cmd === '53') {
          //读取GPS上传数据类型
          const extremeMode = content === '01';
          result = {
              extremeMode:extremeMode,
          };
          operationID = TaskOperationID.mk_bg_taskReadGpsExtremeModeStatusOperation;
      }else if (cmd === '60') {
          //读取LoRaWAN频段
          result = {
              region:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanRegionOperation;
      }else if (cmd === '61') {
          //读取LoRaWAN入网类型
          result = {
              modem:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanModemOperation;
      }else if (cmd === '62') {
          //读取LoRaWAN网络状态
          result = {
              status:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanNetworkStatusOperation;
      }else if (cmd === '63') {
          //读取LoRaWAN DEVEUI
          result = {
              devEUI:content,
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanDEVEUIOperation;
      }else if (cmd === '64') {
          //读取LoRaWAN APPEUI
          result = {
              appEUI:content
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanAPPEUIOperation;
      }else if (cmd === '65') {
          //读取LoRaWAN APPKEY
          result = {
              appKey:content
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanAPPKEYOperation;
      }else if (cmd === '66') {
          //读取LoRaWAN DEVADDR
          result = {
              devAddr:content
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanDEVADDROperation;
      }else if (cmd === '67') {
          //读取LoRaWAN APPSKEY
          result = {
              appSkey:content
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanAPPSKEYOperation;
      }else if (cmd === '68') {
          //读取LoRaWAN nwkSkey
          result = {
              nwkSkey:content
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanNWKSKEYOperation;
      }else if (cmd === '69') {
          //读取LoRaWAN 上行数据类型
          result = {
              messageType:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanMessageTypeOperation;
      }else if (cmd === '6a') {
          //读取LoRaWAN CH
          result = {
              CHL:getDecimalStringWithHex(content, 0, 2),
              CHH:getDecimalStringWithHex(content, 2, 2)
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanCHOperation;
      }else if (cmd === '6b') {
          //读取LoRaWAN DR
          result = {
              DR:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanDROperation;
      }else if (cmd === '6c') {
          //读取LoRaWAN 数据发送策略
          const isOn = hexSubstring(content, 0, 2) === '01';
          const transmissions = getDecimalStringWithHex(content, 2, 2);
          const DRL = getDecimalStringWithHex(content, 4, 2);
          const DRH = getDecimalStringWithHex(content, 6, 2);
          result = {
              isOn:isOn,
              transmissions:transmissions,
              DRL:DRL,
              DRH:DRH,
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanUplinkStrategyOperation;
      }else if (cmd === '6d') {
          //读取LoRaWAN duty cycle
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanDutyCycleStatusOperation;
      }else if (cmd === '6e') {
          //读取LoRaWAN devtime指令同步间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanDevTimeSyncIntervalOperation;
      }else if (cmd === '6f') {
          //读取LoRaWAN 定时重连时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadLorawanReconnectIntervalOperation;
      }else if (cmd === '70') {
          //读取Beacon模式状态
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadBeaconModeStatusOperation;
      }else if (cmd === '71') {
          //读取Beacon广播间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadBeaconAdvIntervalOperation;
      }else if (cmd === '72') {
          //读取可连接状态
          const connectable = content === '01';
          result = {
              connectable:connectable
          };
          operationID = TaskOperationID.mk_bg_taskReadDeviceConnectableOperation;
      }else if (cmd === '73') {
          //读取蓝牙配置模式下广播超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadDeviceBroadcastTimeoutOperation;
      }else if (cmd === '74') {
          //读取设备UUID
          result = {uuid:content};
          operationID = TaskOperationID.mk_bg_taskReadBeaconProximityUUIDOperation;
      }else if (cmd === '75') {
          //读取设备Major
          const major = getDecimalStringWithHex(content, 0, content.length);
          result = {major:major};
          operationID = TaskOperationID.mk_bg_taskReadBeaconMajorOperation;
      }else if (cmd === '76') {
          //读取设备Minor
          const minor = getDecimalStringWithHex(content, 0, content.length);
          result = {minor:minor};
          operationID = TaskOperationID.mk_bg_taskReadBeaconMinorOperation;
      }else if (cmd === '77') {
          //读取设备measured power
          const measuredPower = String(parseInt(signedHexTurnString(content), 10) || 0);
          result = {measuredPower:measuredPower};
          operationID = TaskOperationID.mk_bg_taskReadMeasuredPowerOperation;
      }else if (cmd === '78') {
          //读取设备Tx Power
          const txPower = fetchTxPowerValueString(content);
          result = {txPower:txPower};
          operationID = TaskOperationID.mk_bg_taskReadTxPowerOperation;
      }else if (cmd === '79') {
          //读取设备名称
          const deviceName = utf8StringFromData(data, 4);
          result = {
              deviceName:(isValidStr(deviceName) ? deviceName : ''),
          };
          operationID = TaskOperationID.mk_bg_taskReadDeviceNameOperation;
      }else if (cmd === '7a') {
          //读取蓝牙扫描phy选择
          const value = getDecimalWithHex(content, 0, content.length);
          let phyType = '0';
          if (value == 1) {
              phyType = '1';
          }else if (value == 2) {
              phyType = '3';
          }else if (value == 3) {
              phyType = '2';
          }
          result = {phyType:phyType};
          operationID = TaskOperationID.mk_bg_taskReadScanningPHYTypeOperation;
      }else if (cmd === '80') {
          //读取三轴唤醒条件
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_bg_taskReadThreeAxisWakeupConditionsOperation;
      }else if (cmd === '81') {
          //读取运动检测判断
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_bg_taskReadThreeAxisMotionParametersOperation;
      }else if (cmd === '82') {
          //读取震动检测开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadVibrationDetectionStatusOperation;
      }else if (cmd === '83') {
          //读取震动检测阈值
          const threshold = getDecimalStringWithHex(content, 0, content.length);
          result = {
              threshold:threshold,
          };
          operationID = TaskOperationID.mk_bg_taskReadVibrationThresholdsOperation;
      }else if (cmd === '84') {
          //读取震动上发间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadVibrationDetectionReportIntervalOperation;
      }else if (cmd === '85') {
          //读取震动次数判断间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadVibrationTimeoutOperation;
      }else if (cmd === '86') {
          //读取闲置功能使能
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadManDownDetectionOperation;
      }else if (cmd === '87') {
          //读取闲置超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadIdleDetectionTimeoutOperation;
      }else if (cmd === '88') {
          //读取防拆报警使能
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadTamperAlarmStatusOperation;
      }else if (cmd === '89') {
          //读取活动记录使能
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_bg_taskReadActiveStateCountStatusOperation;
      }else if (cmd === '8a') {
          //读取活动判定间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_bg_taskReadActiveStateTimeoutOperation;
      }

  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  let operationID = TaskOperationID.mk_bg_defaultTaskOperationID;
  const success = content === '01';

      if (cmd === '01') {
          //重启设备
          operationID = TaskOperationID.mk_bg_taskRestartDeviceOperation;
      }else if (cmd === '02') {
          //设置时间同步
          operationID = TaskOperationID.mk_bg_taskFactoryResetOperation;
      }else if (cmd === '03') {
          //设置时间同步
          operationID = TaskOperationID.mk_bg_taskConfigDeviceTimeOperation;
      }else if (cmd === '04') {
          //设置时区
          operationID = TaskOperationID.mk_bg_taskConfigTimeZoneOperation;
      }else if (cmd === '05') {
          //设置连接密码
          operationID = TaskOperationID.mk_bg_taskConfigPasswordOperation;
      }else if (cmd === '06') {
          //设置工作模式
          operationID = TaskOperationID.mk_bg_taskConfigWorkModeOperation;
      }else if (cmd === '07') {
          //设置设备上电后模式
          operationID = TaskOperationID.mk_bg_taskConfigRepoweredDefaultModeOperation;
      }else if (cmd === '08') {
          //设置心跳间隔
          operationID = TaskOperationID.mk_bg_taskConfigHeartbeatIntervalOperation;
      }else if (cmd === '09') {
          //设置磁簧开关关机功能
          operationID = TaskOperationID.mk_bg_taskConfigOffByMagnetStatusOperation;
      }else if (cmd === '0a') {
          //设置关机信息上报
          operationID = TaskOperationID.mk_bg_taskConfigShutdownPayloadStatusOperation;
      }else if (cmd === '0b') {
          //设置离线定位功能
          operationID = TaskOperationID.mk_bg_taskConfigOfflineFixStatusOperation;
      }else if (cmd === '0c') {
          //设置低电模式
          operationID = TaskOperationID.mk_bg_taskConfigLowPowerPayloadOperation;
      }else if (cmd === '0d') {
          //设置指示灯功能
          operationID = TaskOperationID.mk_bg_taskConfigIndicatorSettingsOperation;
      }else if (cmd === '15') {
          //设置磁簧开关机方式
          operationID = TaskOperationID.mk_bg_taskConfigOnOffMethodOperation;
      }else if (cmd === '16') {
          //清除电池电量数据
          operationID = TaskOperationID.mk_bg_taskBatteryResetOperation;
      }else if (cmd === '1a') {
          //配置低电触发心跳开关状态
          operationID = TaskOperationID.mk_bg_taskConfigLowPowerPayloadStatusOperation;
      }else if (cmd === '1b') {
          //配置低电百分比
          operationID = TaskOperationID.mk_bg_taskConfigLowPowerPromptOperation;
      }else if (cmd === '1d') {
          //配置充电自动开机功能
          operationID = TaskOperationID.mk_bg_taskConfigAutoPowerOnAfterChargingOperation;
      }else if (cmd === '20') {
          //设置定期模式定位策略
          operationID = TaskOperationID.mk_bg_taskConfigPeriodicModePositioningStrategyOperation;
      }else if (cmd === '21') {
          //设置定期模式上报间隔
          operationID = TaskOperationID.mk_bg_taskConfigPeriodicModeReportIntervalOperation;
      }else if (cmd === '22') {
          //设置定时模式定位策略
          operationID = TaskOperationID.mk_bg_taskConfigTimingModePositioningStrategyOperation;
      }else if (cmd === '23') {
          //设置定时模式时间点
          operationID = TaskOperationID.mk_bg_taskConfigTimingModeReportingTimePointOperation;
      }else if (cmd === '24') {
          //设置运动模式事件
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeEventsOperation;
      }else if (cmd === '25') {
          //设置运动开始定位上报次数
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '26') {
          //设置运动开始定位策略
          operationID = TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnStartOperation;
      }else if (cmd === '27') {
          //设置运动中定位间隔
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalInTripOperation;
      }else if (cmd === '28') {
          //设置运动中定位策略
          operationID = TaskOperationID.mk_bg_taskConfigMotionModePosStrategyInTripOperation;
      }else if (cmd === '29') {
          //设置运动结束判断时间
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeTripEndTimeoutOperation;
      }else if (cmd === '2a') {
          //设置运动结束定位次数
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '2b') {
          //设置运动结束定位间隔
          operationID = TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '2c') {
          //设置运动结束定位策略
          operationID = TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnEndOperation;
      }else if (cmd === '2d') {
          //设置下行请求定位策略
          operationID = TaskOperationID.mk_bg_taskConfigDownlinkForPositioningStrategyOperation;
      }else if (cmd === '30') {
          //设置WIFI定位超时时间
          operationID = TaskOperationID.mk_bg_taskConfigWifiPositioningTimeoutOperation;
      }else if (cmd === '31') {
          //设置WIFI定位成功BSSID数量
          operationID = TaskOperationID.mk_bg_taskConfigWifiNumberOfBSSIDOperation;
      }else if (cmd === '32') {
          //设置BLE定位超时时间
          operationID = TaskOperationID.mk_bg_taskConfigBLEPositioningTimeoutOperation;
      }else if (cmd === '33') {
          //设置BLE定位成功Mac数量
          operationID = TaskOperationID.mk_bg_taskConfigBLENumberOfMacOperation;
      }else if (cmd === '34') {
          //配置蓝牙过滤规则开关逻辑
          operationID = TaskOperationID.mk_bg_taskConfigBLELogicalRelationshipOperation;
      }else if (cmd === '35') {
          //配置过滤规则1的开关状态
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterAStatusOperation;
      }else if (cmd === '36') {
          //配置过滤规则1的广播名称
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterADeviceNameOperation;
      }else if (cmd === '37') {
          //配置过滤规则1的MAC地址
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterAMacOperation;
      }else if (cmd === '38') {
          //配置过滤规则1的MAJOR范围
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterAMajorOperation;
      }else if (cmd === '39') {
          //配置过滤规则1的MINOR范围
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterAMinorOperation;
      }else if (cmd === '3a') {
          //配置过滤规则1的raw data
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterARawDataOperation;
      }else if (cmd === '3b') {
          //配置过滤规则1的UUID
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterAUUIDOperation;
      }else if (cmd === '3c') {
          //配置过滤规则1的RSSI
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterARSSIOperation;
      }else if (cmd === '3e') {
          //配置过滤规则2的开关状态
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBStatusOperation;
      }else if (cmd === '3f') {
          //配置过滤规则2的广播名称
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBDeviceNameOperation;
      }else if (cmd === '40') {
          //配置过滤规则2的MAC地址
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBMacOperation;
      }else if (cmd === '41') {
          //配置过滤规则2的MAJOR范围
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBMajorOperation;
      }else if (cmd === '42') {
          //配置过滤规则2的MINOR范围
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBMinorOperation;
      }else if (cmd === '43') {
          //配置过滤规则2的raw data
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBRawDataOperation;
      }else if (cmd === '44') {
          //配置过滤规则2的UUID
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBUUIDOperation;
      }else if (cmd === '45') {
          //配置过滤规则2的RSSI
          operationID = TaskOperationID.mk_bg_taskConfigBLEFilterBRSSIOperation;
      }else if (cmd === '47') {
          //配置GPS冷启动超时时间
          operationID = TaskOperationID.mk_bg_taskConfigGpsColdStardTimeOperation;
      }else if (cmd === '48') {
          //配置GPS粗定位精度
          operationID = TaskOperationID.mk_bg_taskConfigGpsCoarseAccuracyMaskOperation;
      }else if (cmd === '49') {
          //配置GPS精确定位精度
          operationID = TaskOperationID.mk_bg_taskConfigGpsFineAccuracyTargetOperation;
      }else if (cmd === '4a') {
          //配置GPS粗定位超时时间
          operationID = TaskOperationID.mk_bg_taskConfigGpsCoarseTimeOperation;
      }else if (cmd === '4b') {
          //配置GPS精确定位超时时间
          operationID = TaskOperationID.mk_bg_taskConfigGpsFineTimeOperation;
      }else if (cmd === '4c') {
          //配置GPS位置精度因子
          operationID = TaskOperationID.mk_bg_taskConfigGpsPDOPLimitOperation;
      }else if (cmd === '4d') {
          //配置GPS搜星模式
          operationID = TaskOperationID.mk_bg_taskConfigGpsFixModeOperation;
      }else if (cmd === '4e') {
          //配置GPS模式
          operationID = TaskOperationID.mk_bg_taskConfigGpsModeOperation;
      }else if (cmd === '4f') {
          //配置GPS定位预算
          operationID = TaskOperationID.mk_bg_taskConfigGpsTimeBudgetOperation;
      }else if (cmd === '50') {
          //配置GPS辅助定位状态
          operationID = TaskOperationID.mk_bg_taskConfigGpsAutonomousAidingStatusOperation;
      }else if (cmd === '51') {
          //配置GPS辅助定位精度
          operationID = TaskOperationID.mk_bg_taskConfigGpsAdingAccuracyOperation;
      }else if (cmd === '52') {
          //配置GPS辅助定位超时时间
          operationID = TaskOperationID.mk_bg_taskConfigGpsAidingTimeOperation;
      }else if (cmd === '53') {
          //配置GPS上传数据类型
          operationID = TaskOperationID.mk_bg_taskConfigGpsExtremeModeStatusOperation;
      }else if (cmd === '60') {
          //region
          operationID = TaskOperationID.mk_bg_taskConfigRegionOperation;
      }else if (cmd === '61') {
          //modem
          operationID = TaskOperationID.mk_bg_taskConfigModemOperation;
      }else if (cmd === '63') {
          //devEUI
          operationID = TaskOperationID.mk_bg_taskConfigDEVEUIOperation;
      }else if (cmd === '64') {
          //appEUI
          operationID = TaskOperationID.mk_bg_taskConfigAPPEUIOperation;
      }else if (cmd === '65') {
          //appKey
          operationID = TaskOperationID.mk_bg_taskConfigAPPKEYOperation;
      }else if (cmd === '66') {
          //devAddr
          operationID = TaskOperationID.mk_bg_taskConfigDEVADDROperation;
      }else if (cmd === '67') {
          //appSkey
          operationID = TaskOperationID.mk_bg_taskConfigAPPSKEYOperation;
      }else if (cmd === '68') {
          //nwkSkey
          operationID = TaskOperationID.mk_bg_taskConfigNWKSKEYOperation;
      }else if (cmd === '69') {
          //message type
          operationID = TaskOperationID.mk_bg_taskConfigMessageTypeOperation;
      }else if (cmd === '6a') {
          //CH
          operationID = TaskOperationID.mk_bg_taskConfigCHValueOperation;
      }else if (cmd === '6b') {
          //DR
          operationID = TaskOperationID.mk_bg_taskConfigDRValueOperation;
      }else if (cmd === '6c') {
          //LoRaWAN数据发送策略
          operationID = TaskOperationID.mk_bg_taskConfigUplinkStrategyOperation;
      }else if (cmd === '6d') {
          //duty cycle
          operationID = TaskOperationID.mk_bg_taskConfigDutyCycleStatusOperation;
      }else if (cmd === '6e') {
          //sync time interval
          operationID = TaskOperationID.mk_bg_taskConfigTimeSyncIntervalOperation;
      }else if (cmd === '6f') {
          //LoRaWAN定时重连时间
          operationID = TaskOperationID.mk_bg_taskConfigReconnectIntervalOperation;
      }else if (cmd === '70') {
          //配置Beacon的开关状态
          operationID = TaskOperationID.mk_bg_taskConfigBeaconModeStatusOperation;
      }else if (cmd === '71') {
          //配置Beacon广播间隔
          operationID = TaskOperationID.mk_bg_taskConfigBeaconAdvIntervalOperation;
      }else if (cmd === '72') {
          //配置蓝牙可连接状态
          operationID = TaskOperationID.mk_bg_taskConfigDeviceConnectableOperation;
      }else if (cmd === '73') {
          //配置蓝牙配置模式下广播超时时间
          operationID = TaskOperationID.mk_bg_taskConfigDeviceBroadcastTimeoutOperation;
      }else if (cmd === '74') {
          //配置UUID
          operationID = TaskOperationID.mk_bg_taskConfigBeaconProximityUUIDOperation;
      }else if (cmd === '75') {
          //配置Major
          operationID = TaskOperationID.mk_bg_taskConfigBeaconMajorOperation;
      }else if (cmd === '76') {
          //配置Minor
          operationID = TaskOperationID.mk_bg_taskConfigBeaconMinorOperation;
      }else if (cmd === '77') {
          //配置Measured Power (RSSI@1m)
          operationID = TaskOperationID.mk_bg_taskConfigMeasuredPowerOperation;
      }else if (cmd === '78') {
          //配置蓝牙TX power
          operationID = TaskOperationID.mk_bg_taskConfigTxPowerOperation;
      }else if (cmd === '79') {
          //配置蓝牙广播名称
          operationID = TaskOperationID.mk_bg_taskConfigDeviceNameOperation;
      }else if (cmd === '7a') {
          //配置Scanning Type/PHY
          operationID = TaskOperationID.mk_bg_taskConfigScanningPHYTypeOperation;
      }else if (cmd === '80') {
          //配置三轴唤醒条件
          operationID = TaskOperationID.mk_bg_taskConfigThreeAxisWakeupConditionsOperation;
      }else if (cmd === '81') {
          //配置运动检测判断
          operationID = TaskOperationID.mk_bg_taskConfigThreeAxisMotionParametersOperation;
      }else if (cmd === '82') {
          //配置震动检测使能
          operationID = TaskOperationID.mk_bg_taskConfigVibrationDetectionStatusOperation;
      }else if (cmd === '83') {
          //配置震动检测阈值
          operationID = TaskOperationID.mk_bg_taskConfigVibrationThresholdsOperation;
      }else if (cmd === '84') {
          //配置震动上发间隔
          operationID = TaskOperationID.mk_bg_taskConfigVibrationDetectionReportIntervalOperation;
      }else if (cmd === '85') {
          //配置震动次数判断间隔
          operationID = TaskOperationID.mk_bg_taskConfigVibrationTimeoutOperation;
      }else if (cmd === '86') {
          //配置闲置功能使能
          operationID = TaskOperationID.mk_bg_taskConfigManDownDetectionStatusOperation;
      }else if (cmd === '87') {
          //配置闲置超时时间
          operationID = TaskOperationID.mk_bg_taskConfigIdleDetectionTimeoutOperation;
      }else if (cmd === '88') {
          //配置防拆报警使能
          operationID = TaskOperationID.mk_bg_taskConfigTamperAlarmStatusOperation;
      }else if (cmd === '89') {
          //配置活动记录使能
          operationID = TaskOperationID.mk_bg_taskConfigActiveStateCountStatusOperation;
      }else if (cmd === '8a') {
          //配置活动判定间隔
          operationID = TaskOperationID.mk_bg_taskConfigActiveStateTimeoutOperation;
      }else if (cmd === '8b') {
          //闲置清除
          operationID = TaskOperationID.mk_bg_taskConfigIdleStutasResetOperation;
      }else if (cmd === 'a0') {
          //读取多少天本地存储的数据
          operationID = TaskOperationID.mk_bg_taskReadNumberOfDaysStoredDataOperation;
      }else if (cmd === 'a1') {
          //清除存储的所有数据
          operationID = TaskOperationID.mk_bg_taskClearAllDatasOperation;
      }else if (cmd === 'a2') {
          //暂停/恢复数据传输
          operationID = TaskOperationID.mk_bg_taskPauseSendLocalDataOperation;
      }

  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_bg_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_bg_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_bg_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_bg_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_bg_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    if (hexContent.length >= 10 && hexContent.startsWith('ed01')) {
      state = hexContent.substring(8, 10);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_bg_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}
