import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import BleManagerWrapper, { ScannedDevice } from '../utils/BleManagerWrapper';

const BLETestScreen: React.FC = () => {
  const [devices, setDevices] = useState<ScannedDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [bluetoothState, setBluetoothState] = useState<string>('unknown');
  const [logs, setLogs] = useState<string[]>([]);
  const [ibeaconCount, setIbeaconCount] = useState(0);

  const isScanningRef = useRef(false);
  const deviceCountRef = useRef(0);
  const ibeaconCountRef = useRef(0);

  useEffect(() => {
    checkBluetooth();
    return () => {
      BleManagerWrapper.destroy();
    };
  }, []);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 499)]);
    console.log(`[BLETest] ${message}`);
  };

  const checkBluetooth = async () => {
    try {
      const ready = await BleManagerWrapper.ensureBluetoothReady();
      setBluetoothState(ready ? 'on' : 'off');
      addLog(`蓝牙状态: ${ready ? '✅ 已开启' : '❌ 已关闭'}`);
    } catch (error) {
      addLog(`检查蓝牙状态失败: ${error}`);
    }
  };

  const startScan = async () => {
    addLog('===== 开始扫描 iBeacon =====');
    // 不清除已发现的设备，保留之前的结果
    // setDevices([]);
    // setIbeaconCount(0);
    // deviceCountRef.current = 0;
    // ibeaconCountRef.current = 0;

    try {
      addLog('📌 1. 请求权限...');
      const hasPermission = await BleManagerWrapper.requestPermissions();
      addLog(`📌 2. 权限结果: ${hasPermission}`);
      if (!hasPermission) {
        Alert.alert('权限不足', '请授予蓝牙和位置权限');
        return;
      }

      addLog('📌 3. 检查蓝牙状态...');
      const ready = await BleManagerWrapper.ensureBluetoothReady();
      addLog(`📌 4. 蓝牙状态: ${ready}`);
      if (!ready) {
        Alert.alert('蓝牙未开启', '请先开启蓝牙');
        return;
      }

      setIsScanning(true);
      isScanningRef.current = true;
      addLog('📌 5. 开始扫描...');

      await BleManagerWrapper.startScan((device: ScannedDevice) => {
        if (!device) return;
        
        addLog(`📱 发现设备: ${device.name || '未知'} (${device.id}) RSSI: ${device.rssi}`);
        
        ibeaconCountRef.current += 1;
        setIbeaconCount(ibeaconCountRef.current);
        
        setDevices(prev => {
          const existingIndex = prev.findIndex(d => d.id === device.id);
          if (existingIndex !== -1) {
            const newDevices = [...prev];
            newDevices[existingIndex] = device;
            return newDevices;
          }
          deviceCountRef.current += 1;
          return [...prev, device];
        });
      });

      addLog('✅ 扫描启动成功，持续扫描中...');
    } catch (error) {
      addLog(`❌ 错误: ${error}`);
      Alert.alert('扫描失败', String(error));
      setIsScanning(false);
      isScanningRef.current = false;
    }
  };

  const stopScan = async () => {
    addLog('🛑 手动停止扫描');
    await BleManagerWrapper.stopScan();
    setIsScanning(false);
    isScanningRef.current = false;
    
    const msg = `共 ${deviceCountRef.current} 个设备`;
    const ibeaconMsg = ibeaconCountRef.current > 0 
      ? `，发现 ${ibeaconCountRef.current} 个 iBeacon` 
      : '，没有发现 iBeacon 设备';
    addLog(msg + ibeaconMsg);
  };

  const clearDevices = () => {
    setDevices([]);
    setIbeaconCount(0);
    deviceCountRef.current = 0;
    ibeaconCountRef.current = 0;
    addLog('🧹 已清空设备列表');
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const renderItem = ({ item }: { item: ScannedDevice }) => (
    <View style={styles.deviceItem}>
      <View style={styles.deviceRow}>
        <Text style={styles.deviceName}>
          {item.name || '未知设备'}
        </Text>
        <Text style={styles.deviceRssi}>{item.rssi} dBm</Text>
      </View>
      <Text style={styles.deviceId}>ID: {item.id}</Text>
      <Text style={styles.ibeaconInfo}>📍 iBeacon 设备</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>BLE iBeacon 扫描测试</Text>
        <Text style={styles.status}>
          蓝牙: {bluetoothState === 'on' ? '🟢 已开启' : '🔴 已关闭'}
        </Text>
        <Text style={styles.status}>
          扫描: {isScanning ? '🔄 扫描中' : '⏸️ 已停止'}
        </Text>
        <Text style={styles.deviceCount}>
          发现设备: {devices.length} 个 · iBeacon: {ibeaconCount} 个
        </Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, isScanning && styles.buttonStop]}
          onPress={isScanning ? stopScan : startScan}
        >
          <Text style={styles.buttonText}>
            {isScanning ? '🛑 停止扫描' : '🚀 开始扫描'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buttonSmall} onPress={clearDevices}>
          <Text style={styles.buttonText}>清空设备</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buttonSmall} onPress={clearLogs}>
          <Text style={styles.buttonText}>清空日志</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>📱 iBeacon 设备列表</Text>
      <FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        style={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {isScanning ? '🔍 扫描 iBeacon 中，等待设备...' : '点击 "开始扫描" 发现 iBeacon 设备'}
          </Text>
        }
      />

      <Text style={styles.sectionTitle}>📋 日志</Text>
      <ScrollView style={styles.logContainer}>
        {logs.map((log, index) => (
          <Text key={index} style={styles.logText}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  status: {
    fontSize: 14,
    color: '#666',
    marginVertical: 2,
  },
  deviceCount: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    color: '#2196F3',
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    gap: 8,
  },
  button: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 120,
  },
  buttonStop: {
    backgroundColor: '#ff6b6b',
  },
  buttonSmall: {
    backgroundColor: '#666',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#e8e8e8',
  },
  list: {
    flex: 1,
    maxHeight: 350,
  },
  deviceItem: {
    backgroundColor: '#fff',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  deviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  deviceRssi: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'normal',
  },
  deviceId: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  ibeaconInfo: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
    marginTop: 4,
  },
  emptyText: {
    textAlign: 'center',
    padding: 30,
    color: '#999',
  },
  logContainer: {
    maxHeight: 100,
    backgroundColor: '#1a1a1a',
    padding: 8,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 4,
  },
  logText: {
    color: '#0f0',
    fontSize: 10,
    fontFamily: 'monospace',
    marginVertical: 1,
  },
});

export default BLETestScreen;