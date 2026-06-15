/**
 * MKBGInterface+MKBGConfig — auto-generated from iOS MKBGInterface+MKBGConfig.m
 * Run: python3 scripts/generate_interface_config.py
 */

import {TaskOperationID} from './TaskOperationID';
import {BLELogicalRelationship, DeviceMode, FilterRules, FilterRulesType, GpsFixMode, GpsMode, LoRaWanMessageType, LoRaWanModem, LoRaWanRegion, LowPowerPrompt, OnOffMethod, PHYMode, PositioningStrategy, RepoweredDefaultMode, TxPower, V2LowPowerPrompt} from './MKBGSDKDefines';
import type {BLEFilterRawData, IndicatorSettings, MotionModeEvents, TimingModeTimePoint} from './MKBGSDKDefines';
import {checkHexCharacter, fetchHexValue, getHexByBinary, hexStringFromSignedNumber} from '../utils/BleHexUtils';
import {fetchDeviceModeValue, fetchGpsFixModeValue, fetchGpsModeValue, fetchOnOffMethodString, fetchPHYTypeString, fetchPositioningStrategyCommand, fetchTimingModeReportingTimePoint, fetchTxPower, isConfirmRawFilterProtocol, lorawanRegionString} from './MKBGSDKDataAdopter';
import {
  configData,
  paramsError,
  passwordToHex,
  type SucBlock,
  type FailedBlock,
} from './MKBGConfigSupport';

export const MKBGInterfaceConfig = {
  restartDevice(suc?: SucBlock, failed?: FailedBlock) {
    const commandString = 'ed010100';
    configData(TaskOperationID.mk_bg_taskRestartDeviceOperation, commandString, suc, failed);
  },
  factoryReset(suc?: SucBlock, failed?: FailedBlock) {
    const commandString = 'ed010200';
    configData(TaskOperationID.mk_bg_taskFactoryResetOperation, commandString, suc, failed);
  },
  configDeviceTime(timestamp: number, suc?: SucBlock, failed?: FailedBlock) {
    const value = fetchHexValue(timestamp, 4);
    const commandString = `ed010304${value}`;
    configData(TaskOperationID.mk_bg_taskConfigDeviceTimeOperation, commandString, suc, failed);
  },
  configTimeZone(time_zone: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time_zone < -12 || time_zone > 12) {
        paramsError(failed); return;
    }
    const zoneValue = hexStringFromSignedNumber(time_zone);
    const commandString = `ed010401${zoneValue}`;
    configData(TaskOperationID.mk_bg_taskConfigTimeZoneOperation, commandString, suc, failed);
  },
  configPassword(password: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!password || password.length !== 8) {
        paramsError(failed); return;
    }
    const commandString = `ed010508${passwordToHex(password)}`;
    configData(TaskOperationID.mk_bg_taskConfigPasswordOperation, commandString, suc, failed);
  },
  configWorkMode(device_mode: DeviceMode, suc?: SucBlock, failed?: FailedBlock) {
    const mode = fetchDeviceModeValue(device_mode);
    const commandString = `ed010601${mode}`;
    configData(TaskOperationID.mk_bg_taskConfigWorkModeOperation, commandString, suc, failed);
  },
  configRepoweredDefaultMode(mode: RepoweredDefaultMode, suc?: SucBlock, failed?: FailedBlock) {
    let modeString = '00';
    if (mode === RepoweredDefaultMode.RevertToLastMode) {
        modeString = '01';
    }
    const commandString = `ed010701${modeString}`;
    configData(TaskOperationID.mk_bg_taskConfigRepoweredDefaultModeOperation, commandString, suc, failed);
  },
  configHeartbeatInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 300 || interval > 86400) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(interval, 4);
    const commandString = `ed010804${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigHeartbeatIntervalOperation, commandString, suc, failed);
  },
  configOffByMagnetStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01090101' : 'ed01090100');
    configData(TaskOperationID.mk_bg_taskConfigOffByMagnetStatusOperation, commandString, suc, failed);
  },
  configShutdownPayloadStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed010a0101' : 'ed010a0100');
    configData(TaskOperationID.mk_bg_taskConfigShutdownPayloadStatusOperation, commandString, suc, failed);
  },
  configOfflineFix(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed010b0101' : 'ed010b0100');
    configData(TaskOperationID.mk_bg_taskConfigOfflineFixStatusOperation, commandString, suc, failed);
  },
  configLowPowerPayload(is_on: boolean, prompt: LowPowerPrompt, suc?: SucBlock, failed?: FailedBlock) {
    const payload = (is_on ? '1' : '0');
    const promptString = (prompt === LowPowerPrompt.FivePercent) ? '0' : '1';
    const binary = `000000${payload}${promptString}`;
    const hex = getHexByBinary(binary);
    const commandString = `ed010c01${hex}`;
    configData(TaskOperationID.mk_bg_taskConfigLowPowerPayloadOperation, commandString, suc, failed);
  },
  configIndicatorSettings(protocol: IndicatorSettings, suc?: SucBlock, failed?: FailedBlock) {
    const Tamper = (protocol.Tamper ? '1' : '0');
    const LowPower = (protocol.LowPower ? '1' : '0');
    const InBluetoothFix = (protocol.InBluetoothFix ? '1' : '0');
    const BTFixSuccessful = (protocol.BTFixSuccessful ? '1' : '0');
    const FailToBTFix = (protocol.FailToBTFix ? '1' : '0');
    const InGPSFix = (protocol.InGPSFix ? '1' : '0');
    const GPSFixsuccessful = (protocol.GPSFixsuccessful ? '1' : '0');
    const FailToGPSFix = (protocol.FailToGPSFix ? '1' : '0');
    const binaryLow = `${FailToGPSFix}${GPSFixsuccessful}${InGPSFix}${FailToBTFix}${BTFixSuccessful}${InBluetoothFix}${LowPower}${Tamper}`;
    const InWIFIFix = (protocol.InWIFIFix ? '1' : '0');
    const WIFIFixSuccessful = (protocol.WIFIFixSuccessful ? '1' : '0');
    const FailToWIFIFix = (protocol.FailToWIFIFix ? '1' : '0');
    const binaryHigh = `11111${FailToWIFIFix}${WIFIFixSuccessful}${InWIFIFix}`;
    const commandString = `ed010d02${getHexByBinary(binaryHigh)}${getHexByBinary(binaryLow)}`;
    configData(TaskOperationID.mk_bg_taskConfigIndicatorSettingsOperation, commandString, suc, failed);
  },
  configOnOffMethod(method: OnOffMethod, suc?: SucBlock, failed?: FailedBlock) {
    const methodValue = fetchOnOffMethodString(method);
    const commandString = `ed011501${methodValue}`;
    configData(TaskOperationID.mk_bg_taskConfigOnOffMethodOperation, commandString, suc, failed);
  },
  batteryReset(suc?: SucBlock, failed?: FailedBlock) {
    const commandString = 'ed011600';
    configData(TaskOperationID.mk_bg_taskBatteryResetOperation, commandString, suc, failed);
  },
  configLowPowerPayloadStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed011a0101' : 'ed011a0100');
    configData(TaskOperationID.mk_bg_taskConfigLowPowerPayloadStatusOperation, commandString, suc, failed);
  },
  configLowPowerPrompt(prompt: V2LowPowerPrompt, suc?: SucBlock, failed?: FailedBlock) {
    const promptValue = fetchHexValue(prompt, 1);
    const commandString = `ed011b01${promptValue}`;
    configData(TaskOperationID.mk_bg_taskConfigLowPowerPromptOperation, commandString, suc, failed);
  },
  configAutoPowerOnAfterCharging(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed011d0101' : 'ed011d0100');
    configData(TaskOperationID.mk_bg_taskConfigAutoPowerOnAfterChargingOperation, commandString, suc, failed);
  },
  configPeriodicModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012001${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigPeriodicModePositioningStrategyOperation, commandString, suc, failed);
  },
  configPeriodicModeReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 30 || interval > 86400) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 4);
    const commandString = `ed012104${value}`;
    configData(TaskOperationID.mk_bg_taskConfigPeriodicModeReportIntervalOperation, commandString, suc, failed);
  },
  configTimingModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012201${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigTimingModePositioningStrategyOperation, commandString, suc, failed);
  },
  configTimingModeReportingTimePoint(data_list: TimingModeTimePoint[], suc?: SucBlock, failed?: FailedBlock) {
    const dataString = fetchTimingModeReportingTimePoint(data_list);
    if (!dataString) {
        paramsError(failed); return;
    }
    const commandString = `ed0123${dataString}`;
    configData(TaskOperationID.mk_bg_taskConfigTimingModeReportingTimePointOperation, commandString, suc, failed);
  },
  configMotionModeEvents(protocol: MotionModeEvents, suc?: SucBlock, failed?: FailedBlock) {
    const notifyEventOnStartValue = (protocol.notifyEventOnStart ? '1' : '0');
    const fixOnStartValue = (protocol.fixOnStart ? '1' : '0');
    const notifyEventInTripValue = (protocol.notifyEventInTrip ? '1' : '0');
    const fixInTripValue = (protocol.fixInTrip ? '1' : '0');
    const notifyEventOnEndValue = (protocol.notifyEventOnEnd ? '1' : '0');
    const fixOnEndValue = (protocol.fixOnEnd ? '1' : '0');
    const resultValue = `00${fixOnEndValue}${notifyEventOnEndValue}${fixInTripValue}${notifyEventInTripValue}${fixOnStartValue}${notifyEventOnStartValue}`;
    const cmdValue = getHexByBinary(resultValue);
    const commandString = `ed012401${cmdValue}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeEventsOperation, commandString, suc, failed);
  },
  configMotionModeNumberOfFixOnStart(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 255) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(number, 1);
    const commandString = `ed012501${value}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnStartOperation, commandString, suc, failed);
  },
  configMotionModePosStrategyOnStart(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012601${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnStartOperation, commandString, suc, failed);
  },
  configMotionModeReportIntervalInTrip(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 86400) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 4);
    const commandString = `ed012704${value}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalInTripOperation, commandString, suc, failed);
  },
  configMotionModePosStrategyInTrip(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012801${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModePosStrategyInTripOperation, commandString, suc, failed);
  },
  configMotionModeTripEndTimeout(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 3 || time > 180) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(time, 1);
    const commandString = `ed012901${value}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeTripEndTimeoutOperation, commandString, suc, failed);
  },
  configMotionModeNumberOfFixOnEnd(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 255) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(number, 1);
    const commandString = `ed012a01${value}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnEndOperation, commandString, suc, failed);
  },
  configMotionModeReportIntervalOnEnd(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 300) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 2);
    const commandString = `ed012b02${value}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalOnEndOperation, commandString, suc, failed);
  },
  configMotionModePosStrategyOnEnd(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012c01${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnEndOperation, commandString, suc, failed);
  },
  configDownlinkForPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    const strategyString = fetchPositioningStrategyCommand(strategy);
    const commandString = `ed012d01${strategyString}`;
    configData(TaskOperationID.mk_bg_taskConfigDownlinkForPositioningStrategyOperation, commandString, suc, failed);
  },
  configWifiPositioningTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 5) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 1);
    const commandString = `ed013001${value}`;
    configData(TaskOperationID.mk_bg_taskConfigWifiPositioningTimeoutOperation, commandString, suc, failed);
  },
  configWifiNumberOfBSSID(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 5) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(number, 1);
    const commandString = `ed013101${value}`;
    configData(TaskOperationID.mk_bg_taskConfigWifiNumberOfBSSIDOperation, commandString, suc, failed);
  },
  configBLEPositioningTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 10) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 1);
    const commandString = `ed013201${value}`;
    configData(TaskOperationID.mk_bg_taskConfigBLEPositioningTimeoutOperation, commandString, suc, failed);
  },
  configBLENumberOfMac(number: number, suc?: SucBlock, failed?: FailedBlock) {
    if (number < 1 || number > 5) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(number, 1);
    const commandString = `ed013301${value}`;
    configData(TaskOperationID.mk_bg_taskConfigBLENumberOfMacOperation, commandString, suc, failed);
  },
  configBLELogicalRelationship(ship: BLELogicalRelationship, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (ship === BLELogicalRelationship.AND ? 'ed01340101' : 'ed01340100');
    configData(TaskOperationID.mk_bg_taskConfigBLELogicalRelationshipOperation, commandString, suc, failed);
  },
configBLEFilterStatusWithType(type: number, is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
  const typeString = type === 0 ? '35' : '3e';
  const state = is_on ? '01' : '00';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterAStatusOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBStatusOperation;
  const commandString = `ed01${typeString}01${state}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceNameWithType(type: number, rules: number, deviceName: string, suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed01360100' : 'ed013f0100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterADeviceNameOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBDeviceNameOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  if (!deviceName || deviceName.length === 0 || deviceName.length > 29) {
    paramsError(failed);
    return;
  }
  // 将设备名称转换为 ASCII 十六进制
  let tempString = '';
  for (let i = 0; i < deviceName.length; i++) {
    const asciiCode = deviceName.charCodeAt(i);
    tempString += asciiCode.toString(16).padStart(2, '0');
  }
  const typeString = type === 0 ? '36' : '3f';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterADeviceNameOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBDeviceNameOperation;
  const lenString = fetchHexValue(deviceName.length + 1, 1);
  const commandString = `ed01${typeString}${lenString}${rulesString}${tempString}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceMacWithType(type: number, rules: number, mac: string, suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed01370100' : 'ed01400100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterAMacOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBMacOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  // 移除分隔符
  let cleanMac = mac.replace(/:/g, '').replace(/-/g, '');
  if (!cleanMac || cleanMac.length === 0 || cleanMac.length > 12 || !checkHexCharacter(cleanMac) || cleanMac.length % 2 !== 0) {
    paramsError(failed);
    return;
  }
  const typeString = type === 0 ? '37' : '40';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterAMacOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBMacOperation;
  let lenString = ((cleanMac.length / 2) + 1).toString(16);
  if (lenString.length === 1) lenString = `0${lenString}`;
  const commandString = `ed01${typeString}${lenString}${rulesString}${cleanMac}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceMajorWithType(type: number, rules: number, majorMin: number, majorMax: number, suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed01380100' : 'ed01410100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterAMajorOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBMajorOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  if (majorMin < 0 || majorMin > 65535 || majorMax < majorMin || majorMax > 65535) {
    paramsError(failed);
    return;
  }
  const minString = fetchHexValue(majorMin, 2);
  const maxString = fetchHexValue(majorMax, 2);
  const typeString = type === 0 ? '38' : '41';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterAMajorOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBMajorOperation;
  const commandString = `ed01${typeString}05${rulesString}${minString}${maxString}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceMinorWithType(type: number, rules: number, minorMin: number, minorMax: number, suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed01390100' : 'ed01420100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterAMinorOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBMinorOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  if (minorMin < 0 || minorMin > 65535 || minorMax < minorMin || minorMax > 65535) {
    paramsError(failed);
    return;
  }
  const minString = fetchHexValue(minorMin, 2);
  const maxString = fetchHexValue(minorMax, 2);
  const typeString = type === 0 ? '39' : '42';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterAMinorOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBMinorOperation;
  const commandString = `ed01${typeString}05${rulesString}${minString}${maxString}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceRawDataWithType(type: number, rules: number, rawDataList: any[], suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed013a0100' : 'ed01430100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterARawDataOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBRawDataOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  if (!rawDataList || rawDataList.length === 0 || rawDataList.length > 5) {
    paramsError(failed);
    return;
  }
  let contentData = '';
  for (const protocol of rawDataList) {
    if (!isConfirmRawFilterProtocol(protocol)) {
      paramsError(failed);
      return;
    }
    const minIndex = fetchHexValue(protocol.minIndex, 1);
    const maxIndex = fetchHexValue(protocol.maxIndex, 1);
    const lenString = fetchHexValue((protocol.rawData.length / 2) + 3, 1);
    const conditionString = `${lenString}${protocol.dataType}${minIndex}${maxIndex}${protocol.rawData}`;
    contentData += conditionString;
  }
  const lenString = fetchHexValue((contentData.length / 2) + 1, 1);
  const typeString = type === 0 ? '3a' : '43';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterARawDataOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBRawDataOperation;
  const commandString = `ed01${typeString}${lenString}${rulesString}${contentData}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceUUIDWithType(type: number, rules: number, uuid: string, suc?: SucBlock, failed?: FailedBlock) {
  if (rules === 0) {
    const commandString = type === 0 ? 'ed013b0100' : 'ed01440100';
    const taskID = type === 0 
      ? TaskOperationID.mk_bg_taskConfigBLEFilterAUUIDOperation 
      : TaskOperationID.mk_bg_taskConfigBLEFilterBUUIDOperation;
    configData(taskID, commandString, suc, failed);
    return;
  }
  if (!checkHexCharacter(uuid) || uuid.length === 0 || uuid.length > 32 || uuid.length % 2 !== 0) {
    paramsError(failed);
    return;
  }
  const lenString = fetchHexValue((uuid.length / 2) + 1, 1);
  const typeString = type === 0 ? '3b' : '44';
  const rulesString = rules === 1 ? '01' : '02';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterAUUIDOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBUUIDOperation;
  const commandString = `ed01${typeString}${lenString}${rulesString}${uuid}`;
  configData(taskID, commandString, suc, failed);
},
configBLEFilterDeviceRSSIWithType(type: number, rssi: number, suc?: SucBlock, failed?: FailedBlock) {
  if (rssi < -127 || rssi > 0) {
    paramsError(failed);
    return;
  }
  const rssiValue = hexStringFromSignedNumber(rssi);
  const typeString = type === 0 ? '3c' : '45';
  const taskID = type === 0 
    ? TaskOperationID.mk_bg_taskConfigBLEFilterARSSIOperation 
    : TaskOperationID.mk_bg_taskConfigBLEFilterBRSSIOperation;
  const commandString = `ed01${typeString}01${rssiValue}`;
  configData(taskID, commandString, suc, failed);
},
  configGpsColdStardTime(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 3 || time > 15) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(time, 1);
    const commandString = `ed014701${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsColdStardTimeOperation, commandString, suc, failed);
  },
  configGpsCoarseAccuracyMask(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 5 || value > 100) {
        paramsError(failed); return;
    }
    const valueString = fetchHexValue(value, 1);
    const commandString = `ed014801${valueString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsCoarseAccuracyMaskOperation, commandString, suc, failed);
  },
  configGpsFineAccuracyTarget(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 5 || value > 100) {
        paramsError(failed); return;
    }
    const valueString = fetchHexValue(value, 1);
    const commandString = `ed014901${valueString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsFineAccuracyTargetOperation, commandString, suc, failed);
  },
  configGpsCoarseTime(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 1 || time > 7620) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(time, 2);
    const commandString = `ed014a02${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsCoarseTimeOperation, commandString, suc, failed);
  },
  configGpsFineTime(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 0 || time > 76200) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(time, 4);
    const commandString = `ed014b04${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsFineTimeOperation, commandString, suc, failed);
  },
  configGpsPDOPLimit(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 25 || value > 100) {
        paramsError(failed); return;
    }
    const valueString = fetchHexValue(value, 1);
    const commandString = `ed014c01${valueString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsPDOPLimitOperation, commandString, suc, failed);
  },
  configGpsFixMode(mode: GpsFixMode, suc?: SucBlock, failed?: FailedBlock) {
    const type = fetchGpsFixModeValue(mode);
    const commandString = `ed014d01${type}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsFixModeOperation, commandString, suc, failed);
  },
  configGpsMode(mode: GpsMode, suc?: SucBlock, failed?: FailedBlock) {
    const type = fetchGpsModeValue(mode);
    const commandString = `ed014e01${type}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsModeOperation, commandString, suc, failed);
  },
  configGpsTimeBudget(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 0 || time > 76200) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(time, 4);
    const commandString = `ed014f04${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsTimeBudgetOperation, commandString, suc, failed);
  },
  configGpsAutonomousAidingStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01500101' : 'ed01500100');
    configData(TaskOperationID.mk_bg_taskConfigGpsAutonomousAidingStatusOperation, commandString, suc, failed);
  },
  configGpsAdingAccuracy(value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (value < 5 || value > 1000) {
        paramsError(failed); return;
    }
    const valueString = fetchHexValue(value, 2);
    const commandString = `ed015102${valueString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsAdingAccuracyOperation, commandString, suc, failed);
  },
  configGpsAidingTime(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 1 || time > 7620) {
        paramsError(failed); return;
    }
    const timeString = fetchHexValue(time, 2);
    const commandString = `ed015202${timeString}`;
    configData(TaskOperationID.mk_bg_taskConfigGpsAidingTimeOperation, commandString, suc, failed);
  },
  configGpsExtremeModeStatus(extreme_mode: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (extreme_mode ? 'ed01530101' : 'ed01530100');
    configData(TaskOperationID.mk_bg_taskConfigGpsExtremeModeStatusOperation, commandString, suc, failed);
  },
  configRegion(region: LoRaWanRegion, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = `ed016001${lorawanRegionString(region)}`;
    configData(TaskOperationID.mk_bg_taskConfigRegionOperation, commandString, suc, failed);
  },
  configModem(modem: LoRaWanModem, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (modem === LoRaWanModem.ABP) ? 'ed01610101' : 'ed01610102';
    configData(TaskOperationID.mk_bg_taskConfigModemOperation, commandString, suc, failed);
  },
  configDEVEUI(dev_eui: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!dev_eui || dev_eui.length !== 16 || !checkHexCharacter(dev_eui)) {
        paramsError(failed); return;
    }
    const commandString = `ed016308${dev_eui}`;
    configData(TaskOperationID.mk_bg_taskConfigDEVEUIOperation, commandString, suc, failed);
  },
  configAPPEUI(app_eui: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!app_eui || app_eui.length !== 16 || !checkHexCharacter(app_eui)) {
        paramsError(failed); return;
    }
    const commandString = `ed016408${app_eui}`;
    configData(TaskOperationID.mk_bg_taskConfigAPPEUIOperation, commandString, suc, failed);
  },
  configAPPKEY(app_key: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!app_key || app_key.length !== 32 || !checkHexCharacter(app_key)) {
        paramsError(failed); return;
    }
    const commandString = `ed016510${app_key}`;
    configData(TaskOperationID.mk_bg_taskConfigAPPKEYOperation, commandString, suc, failed);
  },
  configDEVADDR(dev_addr: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!dev_addr || dev_addr.length !== 8 || !checkHexCharacter(dev_addr)) {
        paramsError(failed); return;
    }
    const commandString = `ed016604${dev_addr}`;
    configData(TaskOperationID.mk_bg_taskConfigDEVADDROperation, commandString, suc, failed);
  },
  configAPPSKEY(app_skey: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!app_skey || app_skey.length !== 32 || !checkHexCharacter(app_skey)) {
        paramsError(failed); return;
    }
    const commandString = `ed016710${app_skey}`;
    configData(TaskOperationID.mk_bg_taskConfigAPPSKEYOperation, commandString, suc, failed);
  },
  configNWKSKEY(nwk_skey: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!nwk_skey || nwk_skey.length !== 32 || !checkHexCharacter(nwk_skey)) {
        paramsError(failed); return;
    }
    const commandString = `ed016810${nwk_skey}`;
    configData(TaskOperationID.mk_bg_taskConfigNWKSKEYOperation, commandString, suc, failed);
  },
  configMessageType(message_type: LoRaWanMessageType, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (message_type === LoRaWanMessageType.Unconfirm) ? 'ed01690100' : 'ed01690101';
    configData(TaskOperationID.mk_bg_taskConfigMessageTypeOperation, commandString, suc, failed);
  },
  configCHL(chl_value: number, chh_value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (chl_value < 0 || chl_value > 95 || chh_value < chl_value || chh_value > 95) {
        paramsError(failed); return;
    }
    const lowValue = fetchHexValue(chl_value, 1);
    const highValue = fetchHexValue(chh_value, 1);
    const commandString = `ed016a02${lowValue}${highValue}`;
    configData(TaskOperationID.mk_bg_taskConfigCHValueOperation, commandString, suc, failed);
  },
  configDR(dr_value: number, suc?: SucBlock, failed?: FailedBlock) {
    if (dr_value < 0 || dr_value > 15) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(dr_value, 1);
    const commandString = `ed016b01${value}`;
    configData(TaskOperationID.mk_bg_taskConfigDRValueOperation, commandString, suc, failed);
  },
  configUplinkStrategy(is_on: boolean, twice: boolean, drl: number, drh: number, suc?: SucBlock, failed?: FailedBlock) {
    if (drl < 0 || drl > 15 || drh < drl || drh > 15) {
        paramsError(failed); return;
    }
    const lowValue = fetchHexValue(drl, 1);
    const highValue = fetchHexValue(drh, 1);
    const commandString = `ed016c04${(is_on ? '01' : '00')}${(twice ? '02' : '01')}${lowValue}${highValue}`;
    configData(TaskOperationID.mk_bg_taskConfigUplinkStrategyOperation, commandString, suc, failed);
  },
  configDutyCycleStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed016d0101' : 'ed016d0100');
    configData(TaskOperationID.mk_bg_taskConfigDutyCycleStatusOperation, commandString, suc, failed);
  },
  configTimeSyncInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 0 || interval > 255) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 1);
    const commandString = `ed016e01${value}`;
    configData(TaskOperationID.mk_bg_taskConfigTimeSyncIntervalOperation, commandString, suc, failed);
  },
  configReconnectInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 0 || interval > 30) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 1);
    const commandString = `ed016f01${value}`;
    configData(TaskOperationID.mk_bg_taskConfigReconnectIntervalOperation, commandString, suc, failed);
  },
  configBeaconModeStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01700101' : 'ed01700100');
    configData(TaskOperationID.mk_bg_taskConfigBeaconModeStatusOperation, commandString, suc, failed);
  },
  configBeaconAdvInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 100) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(interval, 1);
    const commandString = `ed017101${value}`;
    configData(TaskOperationID.mk_bg_taskConfigBeaconAdvIntervalOperation, commandString, suc, failed);
  },
  configDeviceConnectable(connectable: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (connectable ? 'ed01720101' : 'ed01720100');
    configData(TaskOperationID.mk_bg_taskConfigDeviceConnectableOperation, commandString, suc, failed);
  },
  configDeviceBroadcastTimeout(time: number, suc?: SucBlock, failed?: FailedBlock) {
    if (time < 1 || time > 60) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(time, 1);
    const commandString = `ed017301${value}`;
    configData(TaskOperationID.mk_bg_taskConfigDeviceBroadcastTimeoutOperation, commandString, suc, failed);
  },
  configBeaconProximityUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    if (!uuid || uuid.length !== 32 || !checkHexCharacter(uuid)) {
        paramsError(failed); return;
    }
    const commandString = `ed017410${uuid}`;
    configData(TaskOperationID.mk_bg_taskConfigBeaconProximityUUIDOperation, commandString, suc, failed);
  },
  configMajor(major: number, suc?: SucBlock, failed?: FailedBlock) {
    if (major < 0 || major > 65535) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(major, 2);
    const commandString = `ed017502${value}`;
    configData(TaskOperationID.mk_bg_taskConfigBeaconMajorOperation, commandString, suc, failed);
  },
  configMinor(minor: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minor < 0 || minor > 65535) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(minor, 2);
    const commandString = `ed017602${value}`;
    configData(TaskOperationID.mk_bg_taskConfigBeaconMinorOperation, commandString, suc, failed);
  },
  configMeasuredPower(measured_power: number, suc?: SucBlock, failed?: FailedBlock) {
    if (measured_power > 0 || measured_power < -127) {
        paramsError(failed); return;
    }
    const power = hexStringFromSignedNumber(measured_power);
    const commandString = `ed017701${power}`;
    configData(TaskOperationID.mk_bg_taskConfigMeasuredPowerOperation, commandString, suc, failed);
  },
  configTxPower(tx_power: TxPower, suc?: SucBlock, failed?: FailedBlock) {
    const value = fetchTxPower(tx_power);
    const commandString = `ed017801${value}`;
    configData(TaskOperationID.mk_bg_taskConfigTxPowerOperation, commandString, suc, failed);
  },
  configDeviceName(device_name: string, suc?: SucBlock, failed?: FailedBlock) {
    if (typeof device_name !== 'string' || device_name.length > 13) {
        paramsError(failed); return;
    }
    const tempString = passwordToHex(device_name);
    let lenString = `${device_name.length.toString(16)}`;
    if (lenString.length === 1) {
        lenString = `0${lenString}`;
    }
    const commandString = `ed0179${lenString}${tempString}`;
    configData(TaskOperationID.mk_bg_taskConfigDeviceNameOperation, commandString, suc, failed);
  },
  configScanningPHYType(mode: PHYMode, suc?: SucBlock, failed?: FailedBlock) {
    const type = fetchPHYTypeString(mode);
    const commandString = `ed017a01${type}`;
    configData(TaskOperationID.mk_bg_taskConfigScanningPHYTypeOperation, commandString, suc, failed);
  },
  configThreeAxisWakeupConditions(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 1 || threshold > 20 || duration < 1 || duration > 10) {
        paramsError(failed); return;
    }
    const thresholdString = fetchHexValue(threshold, 1);
    const durationString = fetchHexValue(duration, 1);
    const commandString = `ed018002${thresholdString}${durationString}`;
    configData(TaskOperationID.mk_bg_taskConfigThreeAxisWakeupConditionsOperation, commandString, suc, failed);
  },
  configThreeAxisMotionParameters(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 250 || duration < 1 || duration > 50) {
        paramsError(failed); return;
    }
    const thresholdString = fetchHexValue(threshold, 1);
    const durationString = fetchHexValue(duration, 1);
    const commandString = `ed018102${thresholdString}${durationString}`;
    configData(TaskOperationID.mk_bg_taskConfigThreeAxisMotionParametersOperation, commandString, suc, failed);
  },
  configVibrationDetectionStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01820101' : 'ed01820100');
    configData(TaskOperationID.mk_bg_taskConfigVibrationDetectionStatusOperation, commandString, suc, failed);
  },
  configVibrationThresholds(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 255) {
        paramsError(failed); return;
    }
    const thresholdString = fetchHexValue(threshold, 1);
    const commandString = `ed018301${thresholdString}`;
    configData(TaskOperationID.mk_bg_taskConfigVibrationThresholdsOperation, commandString, suc, failed);
  },
  configVibrationDetectionReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 3 || interval > 255) {
        paramsError(failed); return;
    }
    const intervalString = fetchHexValue(interval, 1);
    const commandString = `ed018401${intervalString}`;
    configData(TaskOperationID.mk_bg_taskConfigVibrationDetectionReportIntervalOperation, commandString, suc, failed);
  },
  configVibrationTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 20) {
        paramsError(failed); return;
    }
    const intervalString = fetchHexValue(interval, 1);
    const commandString = `ed018501${intervalString}`;
    configData(TaskOperationID.mk_bg_taskConfigVibrationTimeoutOperation, commandString, suc, failed);
  },
  configManDownDetectionStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01860101' : 'ed01860100');
    configData(TaskOperationID.mk_bg_taskConfigManDownDetectionStatusOperation, commandString, suc, failed);
  },
  configIdleDetectionTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 8760) {
        paramsError(failed); return;
    }
    const intervalString = fetchHexValue(interval, 2);
    const commandString = `ed018702${intervalString}`;
    configData(TaskOperationID.mk_bg_taskConfigIdleDetectionTimeoutOperation, commandString, suc, failed);
  },
  configTamperAlarm(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01880101' : 'ed01880100');
    configData(TaskOperationID.mk_bg_taskConfigTamperAlarmStatusOperation, commandString, suc, failed);
  },
  configActiveStateCountStatus(is_on: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (is_on ? 'ed01890101' : 'ed01890100');
    configData(TaskOperationID.mk_bg_taskConfigActiveStateCountStatusOperation, commandString, suc, failed);
  },
  configActiveStateTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 86400) {
        paramsError(failed); return;
    }
    const intervalString = fetchHexValue(interval, 4);
    const commandString = `ed018a04${intervalString}`;
    configData(TaskOperationID.mk_bg_taskConfigActiveStateTimeoutOperation, commandString, suc, failed);
  },
  configIdleStutasReset(suc?: SucBlock, failed?: FailedBlock) {
    const commandString = 'ed018b00';
    configData(TaskOperationID.mk_bg_taskConfigIdleStutasResetOperation, commandString, suc, failed);
  },
  readNumberOfDaysStoredData(days: number, suc?: SucBlock, failed?: FailedBlock) {
    if (days < 1 || days > 65535) {
        paramsError(failed); return;
    }
    const value = fetchHexValue(days, 2);
    const commandString = `ed01a002${value}`;
    configData(TaskOperationID.mk_bg_taskReadNumberOfDaysStoredDataOperation, commandString, suc, failed);
  },
  clearAllDatas(suc?: SucBlock, failed?: FailedBlock) {
    const commandString = 'ed01a100';
    configData(TaskOperationID.mk_bg_taskClearAllDatasOperation, commandString, suc, failed);
  },
  pauseSendLocalData(pause: boolean, suc?: SucBlock, failed?: FailedBlock) {
    const commandString = (pause ? 'ed01a20100' : 'ed01a20101');
    configData(TaskOperationID.mk_bg_taskPauseSendLocalDataOperation, commandString, suc, failed);
  },
};

export default MKBGInterfaceConfig;