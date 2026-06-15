/**
 * MKBGConnectModel — 连接 + 时间同步 + 读固件（对齐 MKBGConnectModel.m）
 */

import {Platform} from 'react-native';
import MKBGCentralManager from './MKBGCentralManager';
import MKBGInterface from './MKBGInterface';
import MKBGInterfaceConfig from './MKBGInterfaceConfig';
import {ScannedDeviceModel} from './MKBGSDKDefines';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {
  clearConnectedMacAddress,
  getConnectedMacAddress,
  getProType,
  setConnectedMacAddress,
} from '../utils/bgSession';
import {
  clearSyncDataList,
  clearSyncSessionPrefs,
} from '../utils/syncDataStorage';
import {waitForBleReady} from '../utils/bgApi';

export enum BgConnectDeviceType {
  V120 = 0,
  V220 = 1,
  V221 = 2,
}

class MKBGConnectModel {
  private static instance: MKBGConnectModel | null = null;
  hasPassword = false;
  firmware = '';
  /** 0: PRO-A  1: PRO-B */
  proType = 0;
  deviceType: BgConnectDeviceType = BgConnectDeviceType.V120;
  private debuggerMode = false;
  private dfuInProgress = false;

  static shared(): MKBGConnectModel {
    if (!MKBGConnectModel.instance) {
      MKBGConnectModel.instance = new MKBGConnectModel();
    }
    return MKBGConnectModel.instance;
  }

  setProType(value: number): void {
    this.proType = value;
  }

  mapDeviceTypeFromAdv(typeHex: string): BgConnectDeviceType {
    if (typeHex === '20') {
      return BgConnectDeviceType.V220;
    }
    if (typeHex === '21') {
      return BgConnectDeviceType.V221;
    }
    return BgConnectDeviceType.V120;
  }

  firmwareVersion107(): boolean {
    if (!this.firmware.trim()) {
      return false;
    }
    const temp = this.firmware.replace(/V/gi, '').replace(/\s/g, '');
    const parts = temp.split('.');
    if (parts.length !== 3) {
      return false;
    }
    const major = parseInt(parts[0], 10);
    const minor = parseInt(parts[1], 10);
    const patch = parseInt(parts[2], 10);
    if (major > 1) {
      return true;
    }
    if (major === 1 && minor > 0) {
      return true;
    }
    return major === 1 && minor === 0 && patch >= 7;
  }

  async connectDevice(
    device: ScannedDeviceModel,
    password: string,
  ): Promise<void> {
    this.proType = getProType();
    this.deviceType = this.mapDeviceTypeFromAdv(device.deviceType);
    const pwd = password.trim();
    if (pwd.length !== 8) {
      throw new Error('The password should be 8 characters.');
    }

    const central = MKBGCentralManager.shared();
    await central.connectPeripheral(device.id, pwd);
    this.hasPassword = true;

    setConnectedMacAddress(device.macAddress ?? '');

    const synced = await this.configDate();
    if (!synced) {
      clearConnectedMacAddress();
      await central.disconnect();
      throw new Error('Config Date Error');
    }

    const fwOk = await this.readFirmware();
    if (!fwOk) {
      clearConnectedMacAddress();
      await central.disconnect();
      throw new Error('Read Firmware Error');
    }

    await clearSyncSessionPrefs();
    await clearSyncDataList();
  }

  async clearLocalDebuggerLogs(): Promise<void> {
    const mac = getConnectedMacAddress();
    if (!mac) {
      return;
    }
    await clearDebuggerLogs(mac);
  }

  setDebuggerMode(enabled: boolean): void {
    this.debuggerMode = enabled;
  }

  isDebuggerMode(): boolean {
    return this.debuggerMode;
  }

  setDfuInProgress(inProgress: boolean): void {
    this.dfuInProgress = inProgress;
  }

  isDfuInProgress(): boolean {
    return this.dfuInProgress;
  }

  async disconnectFromDevice(): Promise<void> {
    await this.clearLocalDebuggerLogs();
    MKBGCentralManager.shared().suppressNextConnectStateAlert();
    await MKBGCentralManager.shared().disconnect();
    this.hasPassword = false;
    this.firmware = '';
    clearConnectedMacAddress();
  }

  private async configDate(): Promise<boolean> {
    if (!(await waitForBleReady())) {
      return false;
    }
    // 密码验证后稍等再同步时间（Android 在 connect 内已有 500ms，此处两端都缓冲）
    await new Promise<void>(r =>
      setTimeout(r, Platform.OS === 'android' ? 200 : 150),
    );
    const timestamp = Math.floor(Date.now() / 1000);
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        await new Promise<void>(r =>
          setTimeout(r, Platform.OS === 'android' ? 400 : 200),
        );
      }
      const ok = await new Promise<boolean>(resolve => {
        MKBGInterfaceConfig.configDeviceTime(
          timestamp,
          () => resolve(true),
          () => resolve(false),
        );
      });
      if (ok) {
        return true;
      }
    }
    return false;
  }

  private readFirmware(): Promise<boolean> {
    return new Promise(resolve => {
      MKBGInterface.read_firmware(
        data => {
          const result = data?.result as Record<string, unknown> | undefined;
          const fw = String(result?.firmware ?? '').trim();
          if (fw) {
            this.firmware = fw;
            resolve(true);
            return;
          }
          resolve(false);
        },
        () => resolve(false),
      );
    });
  }
}

export default MKBGConnectModel;
