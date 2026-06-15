/** 当前 BLE 会话 MAC，供 CentralManager / ConnectModel 共用，避免循环依赖 */

let connectedMacAddress = '';

export function setConnectedMacAddress(mac: string): void {
  connectedMacAddress = mac.trim() ? mac : '';
}

export function getConnectedMacAddress(): string {
  return connectedMacAddress;
}

export function clearConnectedMacAddress(): void {
  connectedMacAddress = '';
}

/** Android Nordic DFU 需要 MAC；优先用连接时缓存的广播 MAC */
export function resolveDfuBluetoothAddress(fallbackId: string): string {
  const mac = getConnectedMacAddress().trim();
  if (mac) {
    return mac;
  }
  return fallbackId.trim();
}

/** 对齐 MKBGConnectModel / MKBGScanController */
let proType = 0;
let needCharging = false;

export function setScanSession(pro: number, charging: boolean): void {
  proType = pro;
  needCharging = charging;
}

export function getProType(): number {
  return proType;
}

export function getNeedCharging(): boolean {
  return needCharging;
}
