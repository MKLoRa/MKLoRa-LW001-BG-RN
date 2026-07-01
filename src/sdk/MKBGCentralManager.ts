/**
 * MKBGCentralManager — BLE 中心管理（1:1 对齐 MKBGCentralManager.m / MKBGOperation.m / CBPeripheral+MKBGAdd.m）
 */

import {
  BleManager,
  Device,
  Characteristic,
  Subscription,
  State,
  ScanMode,
} from 'react-native-ble-plx';
import {PermissionsAndroid, Platform} from 'react-native';
import {
  binaryByHex,
  getDecimalWithHex,
  getDecimalStringWithHex,
  hexStringFromData,
  signedHexTurnString,
  stringToData,
} from '../utils/BleHexUtils';
import {
  CentralConnectStatus,
  CentralManagerStatus,
  PROTOCOL,
  ScannedDeviceModel,
} from './MKBGSDKDefines';
import {TaskOperationID} from './TaskOperationID';
import {
  parseReadDataWithCharacteristic,
  type TaskParseResult,
} from './MKBGTaskAdopter';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {getConnectedMacAddress} from '../utils/bgSession';
import {buildPasswordCommand} from './protocol/CommandBuilder';
import {base64ToBytes, bytesToBase64, utf8Decode} from '../utils/base64';
import {
  extractAa02BytesFromScanPayload,
  extractBgServiceDataHex,
  deviceHasBgAdvertisementSignature,
  getBgDeviceDisplayName,
  getBgScanServiceFilter,
  isBgReferenceRawLen,
  isDefaultBgIBeaconDevice,
  logBgScanDebug,
  logBgScanOnce,
  logBgScanSuccess,
  mergeBleScanRecordBytes,
  parseBgServiceDataHex,
  resetBgScanDebugState,
  runBgScanReferenceSelfTest,
  rawHasBgSignatureBytes,
  scanRecordContainsAa02Marker,
  shouldLogBgScanDevice,
} from '../utils/bgScanAdvertisement';

export const NOTIFICATIONS = {
  connectStateChanged: 'mk_bg_peripheralConnectStateChangedNotification',
  centralStateChanged: 'mk_bg_centralManagerStateChangedNotification',
  deviceDisconnectType: 'mk_bg_deviceDisconnectTypeNotification',
} as const;

export type SdkResponse = {msg: string; code: string; result: unknown};

type SuccessCallback = (data: SdkResponse) => void;
type FailedCallback = (error: Error) => void;

interface PendingOperation {
  operationID: TaskOperationID;
  successBlock?: SuccessCallback;
  failureBlock?: FailedCallback;
  packetChunks?: Uint8Array[];
  commandBlock?: () => Promise<void>;
  /** ee 分包配置：先按序写入多帧（间隔 50ms），再等待最终 notify */
  chunkedWrites?: string[];
}

export interface ScanDelegate {
  mk_bg_receiveDevice?: (device: ScannedDeviceModel) => void;
  mk_bg_startScan?: () => void;
  mk_bg_stopScan?: () => void;
}

export interface LogDelegate {
  mk_bg_receiveLog?: (log: string) => void;
}

export interface StorageDataDelegate {
  mk_bg_receiveStorageData?: (content: string) => void;
}

/** TabBar 层断开通知（对齐 MKMPTabBarController addNotifications） */
export interface TabBarDisconnectListener {
  onDisconnectType?: (type: string) => void;
  onConnectStateChanged?: () => void;
  onCentralStateChanged?: () => void;
}

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function shortUuid(uuid: string): string {
  const n = normalizeUuid(uuid);
  return n.length >= 8 ? n.substring(4, 8) : n;
}

/** BG 配置应答 fallback：ed01 CMD → TaskOperationID（来自 MKBGInterface+MKBGConfig.m） */
const CONFIG_CMD_TO_TASK: Partial<Record<string, TaskOperationID>> = {
  '01': TaskOperationID.mk_bg_taskRestartDeviceOperation,
  '02': TaskOperationID.mk_bg_taskFactoryResetOperation,
  '03': TaskOperationID.mk_bg_taskConfigDeviceTimeOperation,
  '04': TaskOperationID.mk_bg_taskConfigTimeZoneOperation,
  '05': TaskOperationID.mk_bg_taskConfigPasswordOperation,
  '06': TaskOperationID.mk_bg_taskConfigWorkModeOperation,
  '07': TaskOperationID.mk_bg_taskConfigRepoweredDefaultModeOperation,
  '08': TaskOperationID.mk_bg_taskConfigHeartbeatIntervalOperation,
  '09': TaskOperationID.mk_bg_taskConfigOffByMagnetStatusOperation,
  '0a': TaskOperationID.mk_bg_taskConfigShutdownPayloadStatusOperation,
  '0b': TaskOperationID.mk_bg_taskConfigOfflineFixStatusOperation,
  '0c': TaskOperationID.mk_bg_taskConfigLowPowerPayloadOperation,
  '0d': TaskOperationID.mk_bg_taskConfigIndicatorSettingsOperation,
  '15': TaskOperationID.mk_bg_taskConfigOnOffMethodOperation,
  '16': TaskOperationID.mk_bg_taskBatteryResetOperation,
  '1a': TaskOperationID.mk_bg_taskConfigLowPowerPayloadStatusOperation,
  '1b': TaskOperationID.mk_bg_taskConfigLowPowerPromptOperation,
  '1d': TaskOperationID.mk_bg_taskConfigAutoPowerOnAfterChargingOperation,
  '20': TaskOperationID.mk_bg_taskConfigPeriodicModePositioningStrategyOperation,
  '21': TaskOperationID.mk_bg_taskConfigPeriodicModeReportIntervalOperation,
  '22': TaskOperationID.mk_bg_taskConfigTimingModePositioningStrategyOperation,
  '23': TaskOperationID.mk_bg_taskConfigTimingModeReportingTimePointOperation,
  '24': TaskOperationID.mk_bg_taskConfigMotionModeEventsOperation,
  '25': TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnStartOperation,
  '26': TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnStartOperation,
  '27': TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalInTripOperation,
  '28': TaskOperationID.mk_bg_taskConfigMotionModePosStrategyInTripOperation,
  '29': TaskOperationID.mk_bg_taskConfigMotionModeTripEndTimeoutOperation,
  '2a': TaskOperationID.mk_bg_taskConfigMotionModeNumberOfFixOnEndOperation,
  '2b': TaskOperationID.mk_bg_taskConfigMotionModeReportIntervalOnEndOperation,
  '2c': TaskOperationID.mk_bg_taskConfigMotionModePosStrategyOnEndOperation,
  '2d': TaskOperationID.mk_bg_taskConfigDownlinkForPositioningStrategyOperation,
  '30': TaskOperationID.mk_bg_taskConfigWifiPositioningTimeoutOperation,
  '31': TaskOperationID.mk_bg_taskConfigWifiNumberOfBSSIDOperation,
  '32': TaskOperationID.mk_bg_taskConfigBLEPositioningTimeoutOperation,
  '33': TaskOperationID.mk_bg_taskConfigBLENumberOfMacOperation,
  '34': TaskOperationID.mk_bg_taskConfigBLELogicalRelationshipOperation,
  '47': TaskOperationID.mk_bg_taskConfigGpsColdStardTimeOperation,
  '48': TaskOperationID.mk_bg_taskConfigGpsCoarseAccuracyMaskOperation,
  '49': TaskOperationID.mk_bg_taskConfigGpsFineAccuracyTargetOperation,
  '4a': TaskOperationID.mk_bg_taskConfigGpsCoarseTimeOperation,
  '4b': TaskOperationID.mk_bg_taskConfigGpsFineTimeOperation,
  '4c': TaskOperationID.mk_bg_taskConfigGpsPDOPLimitOperation,
  '4d': TaskOperationID.mk_bg_taskConfigGpsFixModeOperation,
  '4e': TaskOperationID.mk_bg_taskConfigGpsModeOperation,
  '4f': TaskOperationID.mk_bg_taskConfigGpsTimeBudgetOperation,
  '50': TaskOperationID.mk_bg_taskConfigGpsAutonomousAidingStatusOperation,
  '51': TaskOperationID.mk_bg_taskConfigGpsAdingAccuracyOperation,
  '52': TaskOperationID.mk_bg_taskConfigGpsAidingTimeOperation,
  '53': TaskOperationID.mk_bg_taskConfigGpsExtremeModeStatusOperation,
  '60': TaskOperationID.mk_bg_taskConfigRegionOperation,
  '61': TaskOperationID.mk_bg_taskConfigModemOperation,
  '63': TaskOperationID.mk_bg_taskConfigDEVEUIOperation,
  '64': TaskOperationID.mk_bg_taskConfigAPPEUIOperation,
  '65': TaskOperationID.mk_bg_taskConfigAPPKEYOperation,
  '66': TaskOperationID.mk_bg_taskConfigDEVADDROperation,
  '67': TaskOperationID.mk_bg_taskConfigAPPSKEYOperation,
  '68': TaskOperationID.mk_bg_taskConfigNWKSKEYOperation,
  '69': TaskOperationID.mk_bg_taskConfigMessageTypeOperation,
  '6a': TaskOperationID.mk_bg_taskConfigCHValueOperation,
  '6b': TaskOperationID.mk_bg_taskConfigDRValueOperation,
  '6c': TaskOperationID.mk_bg_taskConfigUplinkStrategyOperation,
  '6d': TaskOperationID.mk_bg_taskConfigDutyCycleStatusOperation,
  '6e': TaskOperationID.mk_bg_taskConfigTimeSyncIntervalOperation,
  '6f': TaskOperationID.mk_bg_taskConfigReconnectIntervalOperation,
  '70': TaskOperationID.mk_bg_taskConfigBeaconModeStatusOperation,
  '71': TaskOperationID.mk_bg_taskConfigBeaconAdvIntervalOperation,
  '72': TaskOperationID.mk_bg_taskConfigDeviceConnectableOperation,
  '73': TaskOperationID.mk_bg_taskConfigDeviceBroadcastTimeoutOperation,
  '74': TaskOperationID.mk_bg_taskConfigBeaconProximityUUIDOperation,
  '75': TaskOperationID.mk_bg_taskConfigBeaconMajorOperation,
  '76': TaskOperationID.mk_bg_taskConfigBeaconMinorOperation,
  '77': TaskOperationID.mk_bg_taskConfigMeasuredPowerOperation,
  '78': TaskOperationID.mk_bg_taskConfigTxPowerOperation,
  '79': TaskOperationID.mk_bg_taskConfigDeviceNameOperation,
  '7a': TaskOperationID.mk_bg_taskConfigScanningPHYTypeOperation,
  '80': TaskOperationID.mk_bg_taskConfigThreeAxisWakeupConditionsOperation,
  '81': TaskOperationID.mk_bg_taskConfigThreeAxisMotionParametersOperation,
  '82': TaskOperationID.mk_bg_taskConfigVibrationDetectionStatusOperation,
  '83': TaskOperationID.mk_bg_taskConfigVibrationThresholdsOperation,
  '84': TaskOperationID.mk_bg_taskConfigVibrationDetectionReportIntervalOperation,
  '85': TaskOperationID.mk_bg_taskConfigVibrationTimeoutOperation,
  '86': TaskOperationID.mk_bg_taskConfigManDownDetectionStatusOperation,
  '87': TaskOperationID.mk_bg_taskConfigIdleDetectionTimeoutOperation,
  '88': TaskOperationID.mk_bg_taskConfigTamperAlarmStatusOperation,
  '89': TaskOperationID.mk_bg_taskConfigActiveStateCountStatusOperation,
  '8a': TaskOperationID.mk_bg_taskConfigActiveStateTimeoutOperation,
  '8b': TaskOperationID.mk_bg_taskConfigIdleStutasResetOperation,
  'a0': TaskOperationID.mk_bg_taskReadNumberOfDaysStoredDataOperation,
  'a1': TaskOperationID.mk_bg_taskClearAllDatasOperation,
  'a2': TaskOperationID.mk_bg_taskPauseSendLocalDataOperation,
};

class MKBGCentralManager {
  private static instance: MKBGCentralManager | null = null;
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private subscriptions: Subscription[] = [];
  private deviceDisconnectedSub: Subscription | null = null;
  private passwordChar: Characteristic | null = null;
  /** AA02 bg_custom（用户协议） */
  private customChar: Characteristic | null = null;
  /** 180F 电池电量 */
  private batteryPowerChar: Characteristic | null = null;
  private logChar: Characteristic | null = null;
  private storageChar: Characteristic | null = null;
  private disconnectChar: Characteristic | null = null;
  /** 180A 设备信息 */
  private manufacturerChar: Characteristic | null = null;
  private deviceModelChar: Characteristic | null = null;
  private hardwareChar: Characteristic | null = null;
  private softwareChar: Characteristic | null = null;
  private firmwareChar: Characteristic | null = null;
  /** sb_*NotifySuccessKey + AA03 storage */
  private notifyReady = {password: false, disconnect: false, custom: false, storage: false};
  /** MKBLEBaseCentralManager readyToCommunication（notify 就绪，密码之前） */
  private bleReady = false;
  private logSubscription: Subscription | null = null;
  private storageSubscription: Subscription | null = null;
  private operationQueue: PendingOperation[] = [];
  private currentOperation: PendingOperation | null = null;
  private operationTimer: ReturnType<typeof setInterval> | null = null;
  private receiveTimerCount = 0;
  /** 当前任务是否已收到应答（防止 notify 早于 write 完成时提前启动下一任务） */
  private opFinished = false;
  private opWaitResolve: (() => void) | null = null;
  private opWaitReject: ((e: Error) => void) | null = null;
  /** 密码验证专用（对齐 MPCentralManager / PIRCentralManager，不走 operation 队列） */
  private passwordResolve: ((ok: boolean) => void) | null = null;
  private bleState: State = State.Unknown;
  private isScanning = false;
  /** PRO-B 扫描充电版（deviceType 21）；对齐 startScan:needCharging */
  private needCharging = false;
  /** iOS 部分广播包 manufacturer 为空，缓存最近一次有效 content */
  private scanContentCache = new Map<string, string>();
  /** Android：广播包与 scan response 分次回调时合并 AD */
  private scanRecordCache = new Map<string, Uint8Array>();
  /** scan response 中的 LW001-BG-XXXX */
  private scanNameCache = new Map<string, string>();
  /** Android：跨回调合并 serviceData（回应包 AA02） */
  private scanServiceDataCache = new Map<string, Record<string, unknown>>();
  /** 跨回调缓存 AA02 Service Data（Android scan response 可能晚于广播包） */
  private scanAa02Cache = new Map<string, Uint8Array>();
  /** 调试：扫描回调计数 */
  private scanCallbackCount = 0;
  private scanUniqueIds = new Set<string>();
  private scanIBeaconCount = 0;
  private scanLw001NameCount = 0;
  private scanServiceDataCount = 0;
  private scanAa02CachedCount = 0;
  private scanAa02RawMarkerIds = new Set<string>();
  private scanBgLikeCount = 0;
  private scanMaxIncomingRawLen = 0;
  private scanBgSignatureRawHits = 0;
  private scanBgSignatureLoggedIds = new Set<string>();

  connectStatus: CentralConnectStatus = CentralConnectStatus.Unknown;
  delegate?: ScanDelegate;
  logDelegate?: LogDelegate;
  storageDataDelegate?: StorageDataDelegate;
  /** 对齐 iOS notifyLogData：为 false 时不向上层派发日志 */
  private logNotifyEnabled = false;
  private storageNotifyEnabled = false;
  disconnectTypeCallback?: (type: string) => void;
  private tabBarDisconnectListener: TabBarDisconnectListener | null = null;
  private disconnectTypeNotified = false;
  private suppressConnectStateAlert = false;
  private suppressDisconnectAlertsForDfu = false;

  constructor() {
    this.attachBleStateListener();
  }

  private attachBleStateListener(): void {
    this.manager.onStateChange(state => {
      const prev = this.bleState;
      this.bleState = state;
      // 仅连接中由 PoweredOn 变为不可用才提示（避免启动时 Unknown/Resetting 误弹窗）
      if (
        prev === State.PoweredOn &&
        state !== State.PoweredOn &&
        this.connectStatus === CentralConnectStatus.Connected
      ) {
        this.tabBarDisconnectListener?.onCentralStateChanged?.();
      }
    }, true);
  }

  setTabBarDisconnectListener(listener: TabBarDisconnectListener | null): void {
    this.tabBarDisconnectListener = listener;
  }

  suppressNextConnectStateAlert(): void {
    this.suppressConnectStateAlert = true;
  }

  prepareForDfuTeardown(): void {
    this.suppressDisconnectAlertsForDfu = true;
    this.suppressNextConnectStateAlert();
  }

  /**
   * Android DFU 前释放 ble-plx（对齐原生：先断连再交给 Nordic 独占 GATT）。
   * cancelConnection 不足以释放控制器上的连接句柄，必须 destroy BleManager。
   */
  async teardownBleForDfu(): Promise<void> {
    this.prepareForDfuTeardown();
    this.stopScan();
    this.stopReceiveTimer();
    await this.disconnect();
    try {
      await this.manager.destroy();
    } catch {
      /* ignore */
    }
    if (Platform.OS === 'android') {
      await new Promise<void>(r => setTimeout(r, 500));
    }
    this.manager = new BleManager();
    this.attachBleStateListener();
  }

  /** Android：Nordic DFU 启动前释放 ble-plx GATT，避免 GATT CONN TIMEOUT / MTU 冲突 */
  async disconnectForDfu(): Promise<void> {
    await this.teardownBleForDfu();
  }

  clearDisconnectTypeNotified(): void {
    this.disconnectTypeNotified = false;
  }

  private notifyDisconnectType(type: string): void {
    this.disconnectTypeNotified = true;
    this.disconnectTypeCallback?.(type);
    this.tabBarDisconnectListener?.onDisconnectType?.(type);
  }

  private notifyConnectStateChangedIfNeeded(): void {
    if (this.suppressDisconnectAlertsForDfu) {
      this.suppressDisconnectAlertsForDfu = false;
      this.suppressConnectStateAlert = false;
      return;
    }
    if (this.suppressConnectStateAlert || this.disconnectTypeNotified) {
      this.suppressConnectStateAlert = false;
      return;
    }
    this.tabBarDisconnectListener?.onConnectStateChanged?.();
    this.suppressConnectStateAlert = false;
  }

  private attachDeviceDisconnectMonitor(device: Device): void {
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = device.onDisconnected(() => {
      void this.handleUnexpectedDisconnect();
    });
  }

  private clearConnectionResources(): void {
    this.stopReceiveTimer();
    const disconnectErr = new Error('Device disconnected');
    const activeOp = this.currentOperation;
    const queuedOps = this.operationQueue.splice(0);
    if (activeOp) {
      activeOp.failureBlock?.(disconnectErr);
    }
    for (const op of queuedOps) {
      op.failureBlock?.(disconnectErr);
    }
    this.opFinished = true;
    this.opWaitReject?.(disconnectErr);
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.passwordResolve = null;
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = null;
    this.subscriptions.forEach(s => s.remove());
    this.subscriptions = [];
    this.currentOperation = null;
    this.bleReady = false;
    this.notifyReady = {password: false, disconnect: false, custom: false, storage: false};
    this.connectedDevice = null;
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.batteryPowerChar = null;
    this.logChar = null;
    this.storageChar = null;
    this.manufacturerChar = null;
    this.deviceModelChar = null;
    this.hardwareChar = null;
    this.softwareChar = null;
    this.firmwareChar = null;
    this.logSubscription?.remove();
    this.logSubscription = null;
    this.logNotifyEnabled = false;
    this.storageSubscription?.remove();
    this.storageSubscription = null;
    this.storageNotifyEnabled = false;
    this.connectStatus = CentralConnectStatus.Disconnect;
  }

  private async handleUnexpectedDisconnect(): Promise<void> {
    if (this.connectStatus === CentralConnectStatus.Disconnect) {
      return;
    }
    const shouldNotify =
      this.connectStatus === CentralConnectStatus.Connected;
    const mac = getConnectedMacAddress();
    if (mac) {
      await clearDebuggerLogs(mac);
    }
    this.clearConnectionResources();
    if (shouldNotify) {
      this.notifyConnectStateChangedIfNeeded();
    }
  }

  static shared(): MKBGCentralManager {
    if (!MKBGCentralManager.instance) {
      MKBGCentralManager.instance = new MKBGCentralManager();
    }
    return MKBGCentralManager.instance;
  }

  static sharedDealloc(): void {
    const inst = MKBGCentralManager.instance;
    if (!inst) {
      return;
    }
    MKBGCentralManager.instance = null;
    if (Platform.OS === 'android') {
      void inst.teardownBleForDfu();
      return;
    }
    inst.prepareForDfuTeardown();
    inst.stopScan();
    void inst.disconnect();
  }

  centralStatus(): CentralManagerStatus {
    return this.bleState === State.PoweredOn
      ? CentralManagerStatus.Enable
      : CentralManagerStatus.Unable;
  }

  getPeripheral(): Device | null {
    return this.connectedDevice;
  }

  /** 对齐 MKBLEBaseCentralManager readyToCommunication（notify 就绪即可发任务） */
  isReadyToCommunicate(): boolean {
    return (
      this.bleReady &&
      this.connectedDevice !== null &&
      this.customChar !== null
    );
  }

  async requestPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  
  // 方法3：使用类型声明
  type AndroidPermission = typeof PermissionsAndroid.PERMISSIONS[keyof typeof PermissionsAndroid.PERMISSIONS];
  
  const permissions: AndroidPermission[] = [
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
  ];
  
  try {
    const granted = await PermissionsAndroid.requestMultiple(permissions);
    const allGranted = Object.values(granted).every(
      v => v === PermissionsAndroid.RESULTS.GRANTED
    );
    
    if (!allGranted) {
      console.log('[BGScan] permission DENIED:', granted);
    } else {
      console.log('[BGScan] permission OK:', granted);
    }
    
    return allGranted;
  } catch (err) {
    console.warn('[MKBGCentralManager] Permission request error:', err);
    return false;
  }
}

  /** 等待蓝牙就绪（参考 MKBXPBDBleManager.state / onStateChange） */
  async ensureBluetoothReady(): Promise<boolean> {
    const current = await this.manager.state();
    this.bleState = current;
    if (current === State.PoweredOn) {
      return true;
    }
    if (Platform.OS === 'android') {
      try {
        await this.manager.enable();
      } catch {
        /* ignore */
      }
    }
    return new Promise(resolve => {
      const timeout = setTimeout(() => {
        sub.remove();
        resolve(false);
      }, 12000);
      const sub = this.manager.onStateChange(state => {
        this.bleState = state;
        if (state === State.PoweredOn) {
          clearTimeout(timeout);
          sub.remove();
          resolve(true);
        }
      }, true);
    });
  }

  async startScan(needCharging = false): Promise<void> {
  this.needCharging = needCharging;
  resetBgScanDebugState();
  this.scanCallbackCount = 0;
  this.scanUniqueIds.clear();
  this.scanIBeaconCount = 0;
  this.scanLw001NameCount = 0;
  this.scanServiceDataCount = 0;
  this.scanAa02CachedCount = 0;
  this.scanAa02RawMarkerIds.clear();
  this.scanBgLikeCount = 0;
  this.scanMaxIncomingRawLen = 0;
  this.scanBgSignatureRawHits = 0;
  this.scanBgSignatureLoggedIds.clear();
  console.log('[BGScan] startScan needCharging=', needCharging);
  runBgScanReferenceSelfTest();

  const permitted = await this.requestPermissions();
  if (!permitted) {
    console.log('[BGScan] ABORT: Bluetooth/Location permission not granted');
    return;
  }
  const ready = await this.ensureBluetoothReady();
  if (!ready) {
    console.log('[BGScan] ABORT: Bluetooth not PoweredOn');
    return;
  }
  console.log('[BGScan] Bluetooth ready, starting scan...');

  if (this.isScanning) {
    this.manager.stopDeviceScan();
  }
  this.isScanning = true;
  this.delegate?.mk_bg_startScan?.();

  // iOS / Android 均过滤 AA02 Service Data（与 MKBGCentralManager.m 一致）
  const serviceFilter = getBgScanServiceFilter();
  console.log('[BGScan] scan filter=', serviceFilter?.join(',') ?? 'null');

  this.manager.startDeviceScan(
    serviceFilter,
    Platform.OS === 'android'
      ? { allowDuplicates: true, scanMode: ScanMode.LowLatency }
      : { allowDuplicates: true },
    (error, device) => {
      if (error) {
        console.log('[BGScan] scan callback ERROR:', error.message);
        return;
      }
      if (!device) {
        return;
      }

      // ============================================================
      // 核心：直接打印所有包含 LW001 的设备
      // ============================================================
      const deviceName = (device.localName || device.name || '').toUpperCase();
      if (deviceName.includes('LW001')) {
        console.log('🎯🎯🎯 FOUND LW001 DEVICE! 🎯🎯🎯');
        console.log('  name:', device.localName || device.name);
        console.log('  id:', device.id);
        console.log('  rssi:', device.rssi);
        console.log('  serviceData:', JSON.stringify(device.serviceData, null, 2));
        console.log('  manufacturerData:', device.manufacturerData);
        if (device.rawScanRecord) {
          const raw = base64ToBytes(device.rawScanRecord);
          console.log('  rawScanRecord hex:', hexStringFromData(raw));
        }
        console.log('========================================');
      }

      // 原有统计逻辑
      this.scanCallbackCount += 1;
      this.scanUniqueIds.add(device.id);
      if (device.serviceData && Object.keys(device.serviceData).length > 0) {
        this.scanServiceDataCount += 1;
      }

      const incomingRaw = device.rawScanRecord
        ? base64ToBytes(device.rawScanRecord)
        : null;
      const rawLen = incomingRaw?.length ?? 0;
      this.scanMaxIncomingRawLen = Math.max(this.scanMaxIncomingRawLen, rawLen);
      if (incomingRaw && rawHasBgSignatureBytes(incomingRaw)) {
        this.scanBgSignatureRawHits += 1;
        if (!this.scanBgSignatureLoggedIds.has(device.id)) {
          this.scanBgSignatureLoggedIds.add(device.id);
          console.log(
            '[BGScan] BG signature in raw',
            device.id,
            `len=${rawLen}`,
            `localName=${device.localName ?? '(none)'}`,
            `head=${hexStringFromData(incomingRaw.subarray(0, Math.min(40, rawLen)))}`,
          );
        }
      }

      const merged = this.mergeDeviceScanRecord(device);
      const mergedServiceData = this.mergeDeviceServiceData(device);
      this.updateScanAa02Cache(device, merged, mergedServiceData);

      if (merged?.length && scanRecordContainsAa02Marker(merged)) {
        this.scanAa02RawMarkerIds.add(device.id);
      }

      if (isDefaultBgIBeaconDevice(device, merged)) {
        this.scanIBeaconCount += 1;
      }

      if (deviceHasBgAdvertisementSignature(device, merged, mergedServiceData)) {
        this.scanBgLikeCount += 1;
      }
      
      const cachedName = this.scanNameCache.get(device.id) ?? null;
      const displayName = getBgDeviceDisplayName(device, merged, cachedName);
      const scanName = displayName.toUpperCase();
      if (scanName.includes('LW001-BG') || scanName.includes('LW001')) {
        this.scanLw001NameCount += 1;
        this.scanNameCache.set(device.id, displayName);
        logBgScanDebug(device, merged, 'LW001', cachedName ?? undefined, mergedServiceData);
      }

      if (this.scanCallbackCount === 1) {
        console.log('[BGScan] first BLE device seen:', device.id, device.localName ?? device.name);
      }
      if (this.scanCallbackCount % 200 === 0) {
        console.log(
          `[BGScan] heartbeat: callbacks=${this.scanCallbackCount}`,
          `uniqueDevices=${this.scanUniqueIds.size}`,
          `iBeaconHits=${this.scanIBeaconCount}`,
          `lw001NameHits=${this.scanLw001NameCount}`,
          `withServiceData=${this.scanServiceDataCount}`,
          `aa02Cached=${this.scanAa02CachedCount}`,
          `aa02RawMarker=${this.scanAa02RawMarkerIds.size}`,
          `bgLikeHits=${this.scanBgLikeCount}`,
          `maxIncomingRawLen=${this.scanMaxIncomingRawLen}`,
          `bgSignatureRawHits=${this.scanBgSignatureRawHits}`,
        );
      }

      if (shouldLogBgScanDevice(device, merged, cachedName ?? undefined)) {
        logBgScanDebug(device, merged, 'candidate', cachedName ?? undefined, mergedServiceData);
      }

      const model = this.parseAdvertisement(device);
      if (model) {
        this.delegate?.mk_bg_receiveDevice?.(model);
      }
    },
  );

    logBgScanOnce(
      Platform.OS === 'android'
        ? 'Scan started (Android). AA02 ServiceData filter + ble-plx patch'
        : 'Scan started',
    );
}

  stopScan(): void {
    if (!this.isScanning) {
      return;
    }
    this.isScanning = false;
    const summary = {
      callbacks: this.scanCallbackCount,
      uniqueDevices: this.scanUniqueIds.size,
      iBeaconHits: this.scanIBeaconCount,
      lw001NameHits: this.scanLw001NameCount,
      aa02Cached: this.scanAa02CachedCount,
      aa02RawMarker: this.scanAa02RawMarkerIds.size,
      bgLikeHits: this.scanBgLikeCount,
      maxIncomingRawLen: this.scanMaxIncomingRawLen,
      bgSignatureRawHits: this.scanBgSignatureRawHits,
    };
    this.scanCallbackCount = 0;
    this.scanContentCache.clear();
    this.scanRecordCache.clear();
    this.scanNameCache.clear();
    this.scanServiceDataCache.clear();
    this.scanAa02Cache.clear();
    this.scanAa02RawMarkerIds.clear();
    this.scanBgSignatureLoggedIds.clear();
    this.scanUniqueIds.clear();
    resetBgScanDebugState();
    console.log('[BGScan] stopScan');
    if (summary.aa02Cached === 0 && summary.lw001NameHits === 0) {
      const hint =
        summary.callbacks === 0
          ? '→ 无任何 BLE 回调：检查蓝牙/权限/定位是否开启'
          : summary.bgLikeHits > 0
            ? '→ 发现 BG 特征片段但未凑齐 AA02 11 字节，请延长扫描或靠近设备'
          : summary.aa02RawMarker > 0
            ? '→ 发现 AA02 片段但 payload 未凑齐 11 字节，请延长扫描或靠近设备'
            : '→ LW001-BG 未出现在扫描结果中；请 BG 开机并靠近，用 nRF Connect 同机确认能看到 LW001-BG-XXXX';
      console.log(
        '[BGScan] 本次扫描未发现 LW001-BG：',
        `callbacks=${summary.callbacks}`,
        `uniqueDevices=${summary.uniqueDevices}`,
        `iBeaconHits=${summary.iBeaconHits}`,
        `bgLikeHits=${summary.bgLikeHits}`,
        `bgSignatureRawHits=${summary.bgSignatureRawHits}`,
        `maxIncomingRawLen=${summary.maxIncomingRawLen}`,
        `aa02RawMarker=${summary.aa02RawMarker}`,
        hint,
      );
    }
    this.manager.stopDeviceScan();
    this.delegate?.mk_bg_stopScan?.();
  }

  private formatMacFromHex(macHex: string): string {
    const pairs: string[] = [];
    for (let i = 0; i < 12; i += 2) {
      pairs.push(macHex.substring(i, i + 2));
    }
    return pairs.join(':');
  }

  private mergeDeviceScanRecord(device: Device): Uint8Array | null {
    const incoming = device.rawScanRecord
      ? base64ToBytes(device.rawScanRecord)
      : null;
    if (!incoming?.length) {
      return this.scanRecordCache.get(device.id) ?? null;
    }
    const prev = this.scanRecordCache.get(device.id) ?? null;
    const merged = mergeBleScanRecordBytes(prev, incoming);
    this.scanRecordCache.set(device.id, merged);
    return merged;
  }

  private mergeDeviceServiceData(device: Device): Record<string, unknown> | null {
    const incoming = device.serviceData as Record<string, unknown> | null;
    if (incoming && Object.keys(incoming).length > 0) {
      const prev = this.scanServiceDataCache.get(device.id) ?? {};
      this.scanServiceDataCache.set(device.id, {...prev, ...incoming});
    }
    const cached = this.scanServiceDataCache.get(device.id);
    return cached && Object.keys(cached).length > 0 ? cached : null;
  }

  private getScanDeviceName(device: Device): string {
    const merged = this.scanRecordCache.get(device.id) ?? null;
    const cachedName = this.scanNameCache.get(device.id) ?? null;
    const name = getBgDeviceDisplayName(device, merged, cachedName);
    if (name) {
      this.scanNameCache.set(device.id, name);
    }
    return name || this.scanNameCache.get(device.id) || '';
  }

  private updateScanAa02Cache(
    device: Device,
    merged: Uint8Array | null,
    mergedServiceData: Record<string, unknown> | null,
  ): void {
    const bytes = extractAa02BytesFromScanPayload(
      device,
      merged,
      undefined,
      mergedServiceData,
    );
    if (bytes?.length === PROTOCOL.ADV_PAYLOAD_LEN) {
      const prev = this.scanAa02Cache.get(device.id);
      if (!prev) {
        this.scanAa02CachedCount += 1;
        console.log(
          '[BGScan] cached AA02',
          device.id,
          hexStringFromData(bytes),
        );
      }
      this.scanAa02Cache.set(device.id, bytes);
    }
  }

  private extractAdvContentHex(device: Device): string | null {
    const merged = this.mergeDeviceScanRecord(device);
    const mergedServiceData = this.mergeDeviceServiceData(device);
    this.updateScanAa02Cache(device, merged, mergedServiceData);
    const cached = this.scanAa02Cache.get(device.id) ?? null;
    let content = extractBgServiceDataHex(device, merged, cached, mergedServiceData);
    if (content) {
      this.scanContentCache.set(device.id, content);
    } else {
      content = this.scanContentCache.get(device.id) ?? null;
    }
    return content;
  }

  private parseAdvertisement(device: Device): ScannedDeviceModel | null {
    const rssi = device.rssi;
    if (rssi == null || rssi === 127) {
      return null;
    }

    const merged = this.scanRecordCache.get(device.id) ?? null;
    const content = this.extractAdvContentHex(device);
    const deviceName = this.getScanDeviceName(device);
    if (!content) {
      const cachedName = this.scanNameCache.get(device.id) ?? null;
      if (shouldLogBgScanDevice(device, merged, cachedName ?? undefined)) {
        logBgScanDebug(device, merged, 'reject', cachedName ?? undefined);
      }
      return null;
    }

    const parsed = parseBgServiceDataHex(content);
    if (!parsed) {
      console.log('[BGScan] parseBgServiceDataHex failed content=', content);
      return null;
    }
    if (!this.needCharging && parsed.deviceType === '21') {
      logBgScanDebug(device, merged, 'skip-charging-only');
      return null;
    }

    logBgScanSuccess(device, content, deviceName);

    return {
      id: device.id,
      rssi,
      deviceName,
      macAddress: parsed.macAddress,
      deviceType: parsed.deviceType,
      txPower: parsed.txPower,
      moved: parsed.moved,
      idle: parsed.idle,
      disassembled: parsed.disassembled,
      lowBattery: parsed.lowBattery,
      workState: parsed.workState,
      voltage: parsed.voltage,
      needPassword: true,
      connectable: device.isConnectable ?? true,
    };
  }

  async connectPeripheral(deviceId: string, password?: string): Promise<Device> {
    this.suppressNextConnectStateAlert();
    this.stopScan();
    this.stopReceiveTimer();
    this.operationQueue = [];
    this.currentOperation = null;
    this.opFinished = true;
    this.passwordResolve = null;
    try {
      this.connectStatus = CentralConnectStatus.Connecting;
      if (this.connectedDevice?.id !== deviceId) {
        await this.disconnect();
      }
      this.connectedDevice = await this.manager.connectToDevice(deviceId, {
        timeout: 15000,
      });
      await this.connectedDevice.discoverAllServicesAndCharacteristics();
      if (Platform.OS === 'android') {
        try {
          await this.connectedDevice.requestMTU(247);
        } catch {
          /* ignore */
        }
        await new Promise<void>(r => setTimeout(r, 150));
      }
      await this.setupCharacteristics();
      this.bleReady = true;

      if (password && password.length === 8) {
        const ok = await this.sendPasswordToDevice(password);
        if (!ok) {
          throw new Error('Password Error');
        }
      }

      // Android：密码 AA00 应答与 AA04 首包配置之间需间隔，否则时间同步 notify 易丢
      if (Platform.OS === 'android') {
        await new Promise<void>(r => setTimeout(r, 500));
      }

      this.connectStatus = CentralConnectStatus.Connected;
      this.clearDisconnectTypeNotified();
      // 连接流程开始时 suppress 用于屏蔽 intentional disconnect；成功后须恢复，否则首次意外断连不弹窗
      this.suppressConnectStateAlert = false;
      this.attachDeviceDisconnectMonitor(this.connectedDevice);
      return this.connectedDevice;
    } catch (e) {
      this.connectStatus = CentralConnectStatus.ConnectedFailed;
      await this.disconnect();
      throw e instanceof Error ? e : new Error(String(e));
    }
  }

  private sbConnectSuccess(): boolean {
    if (
      !this.notifyReady.password ||
      !this.notifyReady.disconnect ||
      !this.notifyReady.custom ||
      !this.notifyReady.storage
    ) {
      return false;
    }
    return (
      this.batteryPowerChar != null &&
      this.manufacturerChar != null &&
      this.deviceModelChar != null &&
      this.hardwareChar != null &&
      this.softwareChar != null &&
      this.firmwareChar != null &&
      this.passwordChar != null &&
      this.disconnectChar != null &&
      this.customChar != null &&
      this.storageChar != null
    );
  }

  private async setupCharacteristics(): Promise<void> {
    if (!this.connectedDevice) {
      return;
    }
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.batteryPowerChar = null;
    this.logChar = null;
    this.storageChar = null;
    this.manufacturerChar = null;
    this.deviceModelChar = null;
    this.hardwareChar = null;
    this.softwareChar = null;
    this.firmwareChar = null;
    this.notifyReady = {password: false, disconnect: false, custom: false, storage: false};

    const services = await this.connectedDevice.services();
    for (const service of services) {
      const serviceShort = shortUuid(service.uuid);
      const chars = await service.characteristics();
      for (const char of chars) {
        const short = shortUuid(char.uuid);
        if (serviceShort === PROTOCOL.BATTERY_SERVICE) {
          if (short === PROTOCOL.BATTERY_LEVEL) {
            this.batteryPowerChar = char;
          }
          continue;
        }
        if (serviceShort === PROTOCOL.DIS_SERVICE) {
          if (short === '2A29') {
            this.manufacturerChar = char;
          } else if (short === '2A24') {
            this.deviceModelChar = char;
          } else if (short === '2A27') {
            this.hardwareChar = char;
          } else if (short === '2A28') {
            this.softwareChar = char;
          } else if (short === '2A26') {
            this.firmwareChar = char;
          }
          continue;
        }
        if (serviceShort !== PROTOCOL.SERVICE_CUSTOM) {
          continue;
        }
        if (short === PROTOCOL.CHAR_PASSWORD) {
          this.passwordChar = char;
          // 对齐原生 setNotifyValue:YES；不依赖 isNotifiable（Android ble-plx 常为 false）
          await this.enableCharacteristicNotify(char, short, data => {
            this.handlePasswordNotify(data);
          });
        } else if (short === PROTOCOL.CHAR_CUSTOM) {
          this.customChar = char;
          await this.enableCharacteristicNotify(char, short, data => {
            this.onOperationCharacteristicNotify(short, data);
          });
        } else if (short === PROTOCOL.CHAR_STORAGE) {
          this.storageChar = char;
          await this.enableCharacteristicNotify(char, short, data => {
            this.onStorageNotify(data);
          });
        } else if (short === PROTOCOL.CHAR_LOG) {
          this.logChar = char;
        } else if (short === PROTOCOL.CHAR_DISCONNECT) {
          this.disconnectChar = char;
          await this.enableCharacteristicNotify(char, short, data => {
            this.onCentralManagerNotify(short, data);
          });
        }
      }
    }

    if (!this.customChar) {
      throw new Error('AA02 characteristic not found');
    }

    await this.waitForSbConnectSuccess();
  }

  /** 对齐 didUpdateNotificationStateForCharacteristic → sb_updateCurrentNotifySuccess */
  private markNotifyReady(shortUuid: string): void {
    if (shortUuid === PROTOCOL.CHAR_PASSWORD) {
      this.notifyReady.password = true;
    } else if (shortUuid === PROTOCOL.CHAR_DISCONNECT) {
      this.notifyReady.disconnect = true;
    } else if (shortUuid === PROTOCOL.CHAR_CUSTOM) {
      this.notifyReady.custom = true;
    } else if (shortUuid === PROTOCOL.CHAR_STORAGE) {
      this.notifyReady.storage = true;
    }
  }

  private async enableCharacteristicNotify(
    char: Characteristic,
    charShort: string,
    onData: (data: Uint8Array) => void,
  ): Promise<void> {
    const sub = char.monitor((err, c) => {
      if (err) {
        return;
      }
      this.markNotifyReady(charShort);
      if (c?.value) {
        onData(base64ToBytes(c.value));
      }
    });
    this.subscriptions.push(sub);

    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      if (char.isNotifying) {
        this.markNotifyReady(charShort);
        return;
      }
      await new Promise<void>(r => setTimeout(r, 100));
      try {
        if (!this.connectedDevice) {
          break;
        }
        const chars = await this.connectedDevice.characteristicsForService(
          char.serviceUUID,
        );
        const refreshed = chars.find(
          (c: Characteristic) => shortUuid(c.uuid) === charShort,
        );
        if (refreshed?.isNotifying) {
          this.markNotifyReady(charShort);
          return;
        }
      } catch {
        /* retry */
      }
    }
    // Android ble-plx 有时 isNotifying 不翻转，monitor 已建立则视为就绪
    this.markNotifyReady(charShort);
  }

  private updateNotifyReadyFlags(chars: Characteristic[]): void {
    for (const char of chars) {
      if (!char.isNotifying) {
        continue;
      }
      this.markNotifyReady(shortUuid(char.uuid));
    }
  }

  /** 对齐 bg_connectSuccess：AA00/01/02 notify 确认 + DIS + log/custom 特征就绪 */
  private async waitForSbConnectSuccess(): Promise<void> {
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      if (this.sbConnectSuccess()) {
        return;
      }
      await new Promise<void>(r => setTimeout(r, 100));
      if (!this.connectedDevice) {
        throw new Error('Device disconnected');
      }
      try {
        const services = await this.connectedDevice.services();
        for (const service of services) {
          this.updateNotifyReadyFlags(await service.characteristics());
        }
      } catch {
        /* retry */
      }
    }
    throw new Error('Notify enable timeout');
  }

  /** 对齐 MKBGCentralManager didUpdateValue：AA03 存储数据 notify */
  private onStorageNotify(data: Uint8Array): void {
    const hex = hexStringFromData(data);
    if (!hex) {
      return;
    }
    this.storageDataDelegate?.mk_bg_receiveStorageData?.(hex);
  }

  /** 对齐 MKBGCentralManager didUpdateValue：AA01 断开类型（不进 operation 队列） */
  private onCentralManagerNotify(shortUuid: string, data: Uint8Array): void {
    if (shortUuid === PROTOCOL.CHAR_DISCONNECT) {
      const hex = hexStringFromData(data);
      if (hex.length >= 10) {
        this.notifyDisconnectType(hex.substring(8, 10));
      }
    }
  }

  /** AA00 密码应答：直接解析 hex（对齐 MKBGTaskAdopter.m / 协议 ED 01 01 01 00|01） */
  private handlePasswordNotify(data: Uint8Array): void {
    const hex = hexStringFromData(data);
    let state = '';
    if (hex.length >= 10) {
      state = hex.substring(8, 10);
    }
    if (__DEV__) {
      console.log('[MKBGCentralManager] AA00 notify:', hex, 'state:', state);
    }
    if (!this.passwordResolve) {
      return;
    }
    if (state === '01' || state === '00') {
      const resolve = this.passwordResolve;
      this.passwordResolve = null;
      resolve(state === '01');
    }
  }

  private feedCustomCharacteristicBytes(data: Uint8Array): void {
    if (!data.length || this.opFinished) {
      return;
    }
    this.onOperationCharacteristicNotify(PROTOCOL.CHAR_CUSTOM, data);
  }

  /** AA02 notify 不稳定时，写后 read 轮询应答（Android 兜底） */
  private async writeToCustomCharacteristic(commandData: string): Promise<void> {
    const char = this.customChar;
    if (!char) {
      throw new Error('Characteristic error');
    }
    const bytes = stringToData(commandData);
    if (char.isWritableWithResponse) {
      await char.writeWithResponse(bytesToBase64(bytes));
    } else if (char.isWritableWithoutResponse) {
      await char.writeWithoutResponse(bytesToBase64(bytes));
    } else {
      throw new Error('Characteristic not writable');
    }

    if (Platform.OS !== 'android' || !char.isReadable || this.opFinished) {
      return;
    }

    // 先等 notify；未收到时再 read 轮询（避免与 notify 双触发，feed 内检查 opFinished）
    await new Promise<void>(r => setTimeout(r, 200));
    const deadline = Date.now() + 1800;
    while (!this.opFinished && Date.now() < deadline) {
      if (!this.connectedDevice) {
        return;
      }
      try {
        const data = await char.read();
        if (data?.value) {
          this.feedCustomCharacteristicBytes(base64ToBytes(data.value));
          if (this.opFinished) {
            return;
          }
        }
      } catch {
        /* retry read */
      }
      await new Promise<void>(r => setTimeout(r, 120));
    }
  }

  /** 对齐 MKBLEBaseCentralManager didUpdateValue → executing operation（AA02） */
  private onOperationCharacteristicNotify(shortUuid: string, data: Uint8Array): void {
    const parsed = parseReadDataWithCharacteristic(shortUuid, data);
    if (!('operationID' in parsed)) {
      return;
    }

    if (!this.currentOperation) {
      return;
    }

    if ('success' in parsed.result) {
      const hex = hexStringFromData(data);
      if (__DEV__) {
        console.log(
          '[MKBGCentralManager] AA02 config notify:',
          hex,
          parsed.operationID,
          parsed.result,
        );
      }
      // ed01 配置：忽略长包 echo，只接受 1 字节结果应答；ee 分包不在此过滤
      if (hex.startsWith('ed01')) {
        if (hex.length < 10) {
          this.receiveTimerCount = 0;
          return;
        }
        const ackDataLen = parseInt(hex.substring(6, 8), 16);
        if (ackDataLen !== 1) {
          this.receiveTimerCount = 0;
          return;
        }
      }
    }

    let operationID = this.resolveNotifyOperationId(parsed, data);
    if (
      'success' in parsed.result &&
      this.currentOperation &&
      operationID !== this.currentOperation.operationID
    ) {
      const hex = hexStringFromData(data);
      if (hex.length >= 6 && hex.startsWith('ed01')) {
        const cmd = hex.substring(4, 6);
        const mapped = CONFIG_CMD_TO_TASK[cmd];
        if (mapped === this.currentOperation.operationID) {
          operationID = this.currentOperation.operationID;
        }
      }
    }
    this.dataParserReceivedData(operationID, parsed.result);
  }

  /** 配置应答若 parser 未识别 cmd，用 1 字节 CMD 映射当前任务 */
  private resolveNotifyOperationId(
    parsed: TaskParseResult,
    data: Uint8Array,
  ): TaskOperationID {
    if (!('operationID' in parsed)) {
      return TaskOperationID.mk_bg_defaultTaskOperationID;
    }
    let opId = parsed.operationID;
    if (
      opId !== TaskOperationID.mk_bg_defaultTaskOperationID ||
      !this.currentOperation ||
      !('success' in parsed.result)
    ) {
      return opId;
    }
    const hex = hexStringFromData(data);
    if (hex.length < 6 || !hex.startsWith('ed')) {
      return opId;
    }
    const cmd = hex.substring(4, 6);
    const expected = CONFIG_CMD_TO_TASK[cmd];
    if (expected === this.currentOperation.operationID) {
      return expected;
    }
    return opId;
  }

  private dataParserReceivedData(
    operationID: TaskOperationID,
    returnData: Record<string, unknown>,
  ): void {
    if (!this.currentOperation || this.currentOperation.operationID !== operationID) {
      return;
    }
    this.receiveTimerCount = 0;
    this.completeOperation(null, returnData);
  }

  private async writePasswordBytes(
    char: Characteristic,
    bytes: Uint8Array,
  ): Promise<void> {
    const b64 = bytesToBase64(bytes);
    if (char.isWritableWithResponse) {
      await char.writeWithResponse(b64);
      return;
    }
    if (char.isWritableWithoutResponse) {
      await char.writeWithoutResponse(b64);
      return;
    }
    throw new Error('Password characteristic not writable');
  }

  /** 对齐 MKBGCentralManager.m sendPasswordToDevice（独立写 AA00 + 等 notify） */
  private sendPasswordToDevice(password: string): Promise<boolean> {
    const char = this.passwordChar;
    if (!char) {
      return Promise.reject(new Error('Password characteristic not found'));
    }
    const commandHex = buildPasswordCommand(password);
    const bytes = stringToData(commandHex);
    if (__DEV__) {
      console.log('[MKBGCentralManager] password TX:', commandHex);
    }

    return new Promise<boolean>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.passwordResolve = null;
        reject(new Error('Password Error'));
      }, 10000);

      this.passwordResolve = ok => {
        clearTimeout(timeout);
        this.passwordResolve = null;
        resolve(ok);
      };

      void (async () => {
        try {
          // notify 订阅就绪后再写密码，避免应答丢失
          await new Promise<void>(r => setTimeout(r, 200));
          const active = this.passwordChar;
          if (!active) {
            throw new Error('Password characteristic not found');
          }
          await this.writePasswordBytes(active, bytes);
        } catch (err) {
          clearTimeout(timeout);
          this.passwordResolve = null;
          reject(err instanceof Error ? err : new Error('Password Error'));
        }
      })();
    });
  }

  addTaskWithTaskID(
    operationID: TaskOperationID,
    commandData: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!commandData) {
      failureBlock?.(new Error('The data sent to the device cannot be empty'));
      return;
    }
    const char = this.customChar;
    if (!char) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        await this.writeToCustomCharacteristic(commandData);
      },
    };
    this.enqueueOperation(op);
  }

  /**
   * ee 分包配置 Adv Name 列表：连发 chunkedWrites 后等待最终 notify
   */
  addChunkedConfigTask(
    operationID: TaskOperationID,
    chunkedWrites: string[],
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!chunkedWrites.length || !this.customChar) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      chunkedWrites,
      commandBlock: async () => {
        /* 数据已在 preflight 写入，此处只等待 notify */
      },
    };
    this.enqueueOperation(op);
  }

  private async writeCommandHex(commandData: string): Promise<void> {
    await this.writeToCustomCharacteristic(commandData);
  }

  private getCachedDisCharacteristic(shortUuidKey: string): Characteristic | null {
    switch (shortUuidKey) {
      case '2A19':
        return this.batteryPowerChar;
      case '2A24':
        return this.deviceModelChar;
      case '2A26':
        return this.firmwareChar;
      case '2A27':
        return this.hardwareChar;
      case '2A28':
        return this.softwareChar;
      case '2A29':
        return this.manufacturerChar;
      default:
        return null;
    }
  }

  addReadTaskWithTaskID(
    operationID: TaskOperationID,
    characteristicUuid: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.connectedDevice) {
      failureBlock?.(new Error('Device disconnected'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        const target = characteristicUuid.toUpperCase();
        let char = this.getCachedDisCharacteristic(target);
        if (!char) {
          const services = await this.connectedDevice!.services();
          for (const s of services) {
            const chars = await s.characteristics();
            for (const c of chars) {
              if (shortUuid(c.uuid) === target) {
                char = c;
                break;
              }
            }
            if (char) {
              break;
            }
          }
        }
        if (!char) {
          throw new Error('Characteristic not found');
        }
        const data = await char.read();
        if (!data?.value) {
          throw new Error('Empty characteristic value');
        }
        this.onOperationCharacteristicNotify(
          shortUuid(char.uuid),
          base64ToBytes(data.value),
        );
      },
    };
    this.enqueueOperation(op);
  }

  private enqueueOperation(op: PendingOperation): void {
    this.operationQueue.push(op);
    if (!this.currentOperation) {
      this.runNextOperation();
    }
  }

  private async runNextOperation(): Promise<void> {
    const op = this.operationQueue.shift();
    if (!op) {
      return;
    }
    this.currentOperation = op;
    this.opFinished = false;
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.receiveTimerCount = 0;
    // 对齐 MKBGOperation startCommunication：先开定时器再发命令，避免 Android notify 早于 timer 丢失
    this.startReceiveTimer();
    try {
      if (op.chunkedWrites?.length) {
        for (let i = 0; i < op.chunkedWrites.length; i++) {
          await this.writeCommandHex(op.chunkedWrites[i]);
          if (i < op.chunkedWrites.length - 1) {
            await new Promise<void>(r => setTimeout(r, 50));
          }
        }
      } else if (op.commandBlock) {
        await op.commandBlock();
      }
      if (!this.opFinished) {
        await new Promise<void>((resolve, reject) => {
          this.opWaitResolve = resolve;
          this.opWaitReject = reject;
        });
      }
    } catch (e) {
      if (!this.opFinished) {
        this.finishCurrentOperation(e as Error, null);
      }
    } finally {
      this.opWaitResolve = null;
      this.opWaitReject = null;
      this.runNextIfQueued();
    }
  }

  private startReceiveTimer(): void {
    this.stopReceiveTimer();
    this.operationTimer = setInterval(() => {
      this.receiveTimerCount += 1;
      if (this.receiveTimerCount >= 50) {
        this.completeOperation(new Error('Communication timeout'), null);
      }
    }, 100);
  }

  private stopReceiveTimer(): void {
    if (this.operationTimer) {
      clearInterval(this.operationTimer);
      this.operationTimer = null;
    }
  }

  private completeOperation(error: Error | null, returnData: unknown): void {
    this.finishCurrentOperation(error, returnData);
  }

  /** 结束当前 BLE 任务；下一任务仅在 runNextOperation 的 finally 中启动（对齐 iOS NSOperation 串行） */
  private finishCurrentOperation(error: Error | null, returnData: unknown): void {
    if (this.opFinished) {
      return;
    }
    this.opFinished = true;
    this.stopReceiveTimer();
    const op = this.currentOperation;
    this.currentOperation = null;
    if (!op) {
      this.opWaitReject?.(error ?? new Error('Request data error'));
      return;
    }
    if (error) {
      op.failureBlock?.(error);
      this.opWaitReject?.(error);
    } else if (returnData !== null && returnData !== undefined) {
      op.successBlock?.({msg: 'success', code: '1', result: returnData});
      this.opWaitResolve?.();
    } else {
      const reqErr = new Error('Request data error');
      op.failureBlock?.(reqErr);
      this.opWaitReject?.(reqErr);
    }
  }

  private runNextIfQueued(): void {
    if (this.operationQueue.length > 0 && !this.currentOperation) {
      this.runNextOperation();
    }
  }

  async disconnect(): Promise<void> {
    const wasConnected =
      this.connectStatus === CentralConnectStatus.Connected;
    if (this.connectedDevice) {
      try {
        await this.manager.cancelDeviceConnection(this.connectedDevice.id);
      } catch {
        /* ignore */
      }
    }
    this.clearConnectionResources();
    if (wasConnected) {
      this.notifyConnectStateChangedIfNeeded();
    } else {
      this.suppressConnectStateAlert = false;
    }
  }

  notifyLogData(enable: boolean): boolean {
    if (
      this.connectStatus !== CentralConnectStatus.Connected ||
      !this.connectedDevice ||
      !this.logChar ||
      !this.logChar.isNotifiable
    ) {
      return false;
    }
    if (enable) {
      if (this.logSubscription) {
        this.logNotifyEnabled = true;
        return true;
      }
      this.logNotifyEnabled = true;
      this.logSubscription = this.logChar.monitor((err, c) => {
        if (err || !c?.value || !this.logNotifyEnabled) {
          return;
        }
        try {
          const text = utf8Decode(base64ToBytes(c.value)).trim();
          if (text) {
            this.logDelegate?.mk_bg_receiveLog?.(text);
          }
        } catch {
          /* ignore */
        }
      });
      return true;
    }
    this.logNotifyEnabled = false;
    this.logSubscription?.remove();
    this.logSubscription = null;
    return true;
  }

  notifyStorageData(enable: boolean): boolean {
    if (
      this.connectStatus !== CentralConnectStatus.Connected ||
      !this.connectedDevice ||
      !this.storageChar ||
      !this.storageChar.isNotifiable
    ) {
      return false;
    }
    if (enable) {
      this.storageNotifyEnabled = true;
      if (this.storageSubscription) {
        return true;
      }
      this.storageSubscription = this.storageChar.monitor((err, c) => {
        if (err || !c?.value || !this.storageNotifyEnabled) {
          return;
        }
        const hex = hexStringFromData(base64ToBytes(c.value));
        if (hex) {
          this.storageDataDelegate?.mk_bg_receiveStorageData?.(hex);
        }
      });
      return true;
    }
    this.storageNotifyEnabled = false;
    this.storageSubscription?.remove();
    this.storageSubscription = null;
    return true;
  }
}

export default MKBGCentralManager;
