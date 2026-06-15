import {ScannedDeviceModel} from '../sdk/MKBGSDKDefines';

export interface ScanListItem extends ScannedDeviceModel {
  scanTime: string;
  lastScanDate: number;
}
