import {useCallback, useEffect, useRef} from 'react';
import {Alert} from 'react-native';
import MKBGCentralManager, {
  type TabBarDisconnectListener,
} from '../sdk/MKBGCentralManager';
import MKBGConnectModel from '../sdk/MKBGConnectModel';
import {resetToScan} from '../navigation/navigationRef';
import {
  disconnectAlertForType,
  DISCONNECT_ALERT_BT_UNAVAILABLE,
  DISCONNECT_ALERT_DEVICE_OFF,
} from '../utils/disconnectMessages';

/**
 * 对齐 iOS MKBGTabBarController：全局监听断开，点确定后一律回扫描页。
 */
export function useTabBarDisconnectAlerts() {
  const disconnectTypeHandled = useRef(false);

  const showAlert = useCallback((title: string, message: string) => {
    const inDebugger = MKBGConnectModel.shared().isDebuggerMode();
    Alert.alert(title || ' ', message, [
      {
        text: 'OK',
        onPress: () => {
          disconnectTypeHandled.current = false;
          if (!inDebugger) {
            void resetToScan();
          }
        },
      },
    ]);
  }, []);

  useEffect(() => {
    const central = MKBGCentralManager.shared();
    const listener: TabBarDisconnectListener = {
      onDisconnectType: type => {
        if (MKBGConnectModel.shared().isDfuInProgress()) {
          return;
        }
        disconnectTypeHandled.current = true;
        const {title, message} = disconnectAlertForType(type);
        showAlert(title, message);
      },
      onConnectStateChanged: () => {
        if (MKBGConnectModel.shared().isDfuInProgress()) {
          return;
        }
        if (disconnectTypeHandled.current) {
          return;
        }
        const {title, message} = DISCONNECT_ALERT_DEVICE_OFF;
        showAlert(title, message);
      },
      onCentralStateChanged: () => {
        if (MKBGConnectModel.shared().isDfuInProgress()) {
          return;
        }
        if (disconnectTypeHandled.current) {
          return;
        }
        const {title, message} = DISCONNECT_ALERT_BT_UNAVAILABLE;
        showAlert(title, message);
      },
    };
    central.setTabBarDisconnectListener(listener);
    return () => central.setTabBarDisconnectListener(null);
  }, [showAlert]);
}
