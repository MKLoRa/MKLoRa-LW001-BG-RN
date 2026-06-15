import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  apiErrorMessage,
  configPeriodicMode,
  readPeriodicMode,
  waitForBleReady,
} from '../utils/filterDeviceApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// Positioning Strategy 显示选项（与 iOS loadSection0Datas 保持一致）
const POSITIONING_STRATEGY_OPTIONS = [
  'WIFI',           // 索引 0
  'BLE',            // 索引 1
  'GPS',            // 索引 2
  'WIFI+GPS',       // 索引 3
  'BLE+GPS',        // 索引 4
  'WIFI+BLE',       // 索引 5
  'WIFI+BLE+GPS',   // 索引 6
];

// 将设备返回值(1~7)转换为显示索引(0~6)
// 根据 iOS MKBGPeriodicModeModel.m getPositioningStrategy
const deviceValueToDisplayIndex = (deviceValue: number): number => {
  switch (deviceValue) {
    case 1: return 0;  // WIFI
    case 2: return 1;  // BLE
    case 3: return 5;  // WIFI+BLE
    case 4: return 2;  // GPS
    case 5: return 3;  // WIFI+GPS
    case 6: return 4;  // BLE+GPS
    case 7: return 6;  // WIFI+BLE+GPS
    default: return 0;
  }
};

// 获取显示标签
const positioningStrategyLabel = (displayIndex: number): string => {
  if (displayIndex >= 0 && displayIndex < POSITIONING_STRATEGY_OPTIONS.length) {
    return POSITIONING_STRATEGY_OPTIONS[displayIndex];
  }
  return POSITIONING_STRATEGY_OPTIONS[0];
};

const PeriodicModeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [strategyDisplayIndex, setStrategyDisplayIndex] = useState(0);
  const [interval, setInterval] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readPeriodicMode();
      console.log('读取到的原始数据:', data);
      console.log('原始 strategy 值（设备返回值）:', data.strategy);
      
      if (!cancelled()) {
        // data.strategy 是设备返回值（1~7），需要转换为显示索引
        const displayIndex = deviceValueToDisplayIndex(data.strategy);
        console.log('转换后的显示索引:', displayIndex);
        console.log('对应的显示文字:', POSITIONING_STRATEGY_OPTIONS[displayIndex]);
        setStrategyDisplayIndex(displayIndex);
        setInterval(data.interval);
      }
    } catch (e) {
      console.error('读取失败:', e);
      if (!cancelled()) {
        showToast(apiErrorMessage(e));
      }
    } finally {
      if (!cancelled()) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      readData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [readData]),
  );

  const onSave = async () => {
    // SDK 内部会自动将显示索引转换为设备值，所以直接传入显示索引
    console.log('保存: 显示索引=', strategyDisplayIndex);
    console.log('保存: 显示文字=', POSITIONING_STRATEGY_OPTIONS[strategyDisplayIndex]);
    console.log('保存: 上报间隔=', interval);
    
    // 验证 interval 范围（30 ~ 86400）
    const intervalNum = parseInt(interval, 10);
    if (isNaN(intervalNum) || intervalNum < 30 || intervalNum > 86400) {
      showToast('Report Interval should be between 30 and 86400');
      return;
    }
    
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      // 直接传入显示索引，SDK 内部会转换为设备值
      await configPeriodicMode(strategyDisplayIndex, interval);
      showToast('Success');
    } catch (e) {
      console.error('保存失败:', e);
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <StackScreenLayout
      title="Periodic Mode"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading || saving}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <PickerButtonCell
          label="Positioning Strategy"
          value={loading ? "Loading..." : positioningStrategyLabel(strategyDisplayIndex)}
          onPress={() => setPickerOpen(true)}
        />
        <TextFieldCell
          label="Report Interval"
          value={interval}
          placeholder="30 ~ 86400"
          keyboardType="number-pad"
          unit="s"
          onChangeText={setInterval}
        />
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
      {pickerOpen ? (
        <OptionPickerModal
          visible
          title="Positioning Strategy"
          options={[...POSITIONING_STRATEGY_OPTIONS]}
          selectedIndex={strategyDisplayIndex}
          onSelect={i => {
            setStrategyDisplayIndex(i);
            setPickerOpen(false);
          }}
          onDismiss={() => setPickerOpen(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  bottom: {height: 24},
});

export default PeriodicModeScreen;