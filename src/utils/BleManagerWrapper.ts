/**
 * ble-manager 封装层
 * 一比一复刻 MKBXPBDBleManager 的扫描逻辑
 */
import { Platform, PermissionsAndroid } from 'react-native';
import { BleManager, Device, State } from 'react-native-ble-plx';
import { Buffer } from 'buffer';

export type ScannedDevice = {
  id: string;
  name?: string | null;
  rssi: number;
};

export type ScanCallback = (device: ScannedDevice) => void;

class BleManagerWrapper {
  private manager: BleManager;
  private isScanning = false;
  private scanCallback: ScanCallback | null = null;

  constructor() {
    this.manager = new BleManager();
  }

  async ensureBluetoothReady(): Promise<boolean> {
    try {
      const state = await this.manager.state();
      console.log('[BleManagerWrapper] 蓝牙状态:', state);
      if (state === State.PoweredOn) {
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
        const sub = this.manager.onStateChange(s => {
          if (s === State.PoweredOn) {
            clearTimeout(timeout);
            sub.remove();
            resolve(true);
          }
        }, true);
      });
    } catch (error) {
      console.error('[BleManagerWrapper] 初始化失败:', error);
      return false;
    }
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);

      const allGranted = Object.values(granted).every(
        v => v === PermissionsAndroid.RESULTS.GRANTED
      );

      console.log('[BleManagerWrapper] 权限结果:', allGranted ? '✅ 已授予' : '❌ 被拒绝');
      return allGranted;
    } catch (err) {
      console.warn('[BleManagerWrapper] 请求权限失败:', err);
      return false;
    }
  }

  async checkBluetoothState(): Promise<boolean> {
    try {
      const state = await this.manager.state();
      return state === State.PoweredOn;
    } catch {
      return false;
    }
  }

  /**
   * 一比一复刻 MKBXPBDBleManager.parScanData
   */
  private parScanData(scannedDevice: Device): ScannedDevice | null {
    // 1. 检查 RSSI 有效性（与老工程完全一致）
    if (scannedDevice.rssi == null || scannedDevice.rssi === -127) {
      return null;
    }

    // 2. 检查 manufacturerData 是否存在（与老工程完全一致）
    if (scannedDevice.manufacturerData == null) {
      return null;
    }

    // 3. 过滤设备 ID：只保留以 '50:32' 或 'ff' 开头的设备（与老工程完全一致）
    // const target = (scannedDevice.id.toLowerCase().startsWith('50:32') || scannedDevice.id.toLowerCase().startsWith('ff'));
    // if (!target) {
    //   return null;
    // }

    // 4. 将 base64 转换为 hex（与老工程完全一致）
    let manuData: string;
    try {
      const buffer = Buffer.from(scannedDevice.manufacturerData, 'base64');
      const bytes = Array.from(buffer);
      manuData = bytes.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return null;
    }

    // 5. 检查 manufacturerData 长度和前缀（与老工程完全一致）
    // 老工程：if (manuData.length <= 8 || !manuData.startsWith('4c000215')) return null;
    if (manuData.length <= 8 || !manuData.startsWith('4c000215')) {
      return null;
    }

    console.log('设备的id:' + scannedDevice.id);
    console.log('解析之前的 manufacturerData:' + scannedDevice.manufacturerData);
    console.log('解析之后的 manuData:' + manuData);

    // 6. 构造返回数据（与老工程完全一致）
    const deviceModel: ScannedDevice = {
      name: scannedDevice.localName ? scannedDevice.localName : 'N/A',
      rssi: scannedDevice.rssi,
      id: scannedDevice.id,
    };

    console.log('🎯 发现 4c000215 设备:', deviceModel);
    return deviceModel;
  }

  async startScan(callback: ScanCallback): Promise<void> {
    console.log('[BleManagerWrapper] startScan 调用');

    if (this.isScanning) {
      this.manager.stopDeviceScan();
      this.isScanning = false;
    }

    if (Platform.OS === 'android') {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('蓝牙权限被拒绝');
      }
    }

    const ready = await this.ensureBluetoothReady();
    if (!ready) {
      throw new Error('蓝牙未开启');
    }

    this.scanCallback = callback;
    this.isScanning = true;

    console.log('[BleManagerWrapper] 开始扫描...');

    // 与老工程完全一致的扫描方式：空 filter，null options
    this.manager.startDeviceScan(
      [],  // 空数组，不过滤 service UUIDs
      null, // null options
      (error, scannedDevice) => {
        if (error) {
          console.error('[BleManagerWrapper] 扫描错误:', error.message);
          return;
        }
        if (!scannedDevice || !this.scanCallback) {
          return;
        }
        const device = this.parScanData(scannedDevice);
        if (device) {
          this.scanCallback(device);
        }
      }
    );
  }

  async stopScan(): Promise<void> {
    if (!this.isScanning) return;
    this.isScanning = false;
    this.scanCallback = null;
    this.manager.stopDeviceScan();
    console.log('[BleManagerWrapper] 扫描已停止');
  }

  destroy(): void {
    this.scanCallback = null;
    this.isScanning = false;
    this.manager.stopDeviceScan();
    this.manager.destroy();
  }
}

export default new BleManagerWrapper();