import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import NormalTextCell from '../components/cells/NormalTextCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  apiErrorMessage,
  configWorkMode,
  readWorkMode,
  waitForBleReady,
} from '../utils/filterDeviceApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// 设备模式选项（与 iOS 保持一致）
const DEVICE_MODE_OPTIONS = ['Standby Mode', 'Timing Mode', 'Periodic Mode', 'Motion Mode'];

// 将设备模式值转换为显示索引（根据 iOS 的映射关系）
// iOS 枚举值: standbyMode=?, timingMode=?, periodicMode=?, motionMode=?
const deviceModeToPickerIndex = (mode: number): number => {
  // 根据 iOS MKBGDeviceModeController.m 中的 updateDeviceMode 方法:
  // timingMode -> index 1, periodicMode -> index 2, motionMode -> index 3
  // 其他情况（包括 standbyMode）-> index 0
  if (mode === 3) { // mk_bg_deviceMode_timingMode
    return 1;
  } else if (mode === 2) { // mk_bg_deviceMode_periodicMode
    return 2;
  } else if (mode === 4) { // mk_bg_deviceMode_motionMode
    return 3;
  }
  // mk_bg_deviceMode_standbyMode 或其他
  return 0;
};

// 将显示索引转换为设备模式值（根据 iOS 的保存逻辑）
const pickerIndexToDeviceMode = (index: number): number => {
  // 根据 iOS MKBGDeviceModeController.m 中的 saveWorkModeToDevice 方法:
  // index 0 -> standbyMode, index 1 -> timingMode, index 2 -> periodicMode, index 3 -> motionMode
  if (index === 1) {
    return 3; // mk_bg_deviceMode_timingMode
  } else if (index === 2) {
    return 2; // mk_bg_deviceMode_periodicMode
  } else if (index === 3) {
    return 4; // mk_bg_deviceMode_motionMode
  }
  return 1; // mk_bg_deviceMode_standbyMode
};

const DeviceModeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [modeIndex, setModeIndex] = useState(0);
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
      const mode = await readWorkMode();
      console.log('读取到的设备模式原始值:', mode);
      
      if (!cancelled()) {
        const index = deviceModeToPickerIndex(mode);
        console.log('转换后的显示索引:', index);
        setModeIndex(index);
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

  const saveMode = async (index: number) => {
    const deviceMode = pickerIndexToDeviceMode(index);
    console.log('准备保存: 索引=', index, '设备模式值=', deviceMode);
    
    setConfiguring(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        readData(() => false);
        return;
      }
      await configWorkMode(deviceMode);
      setModeIndex(index);
      showToast('Save success');
    } catch (e) {
      console.error('保存失败:', e);
      showToast(apiErrorMessage(e));
      readData(() => false);
    } finally {
      setConfiguring(false);
    }
  };

  return (
    <StackScreenLayout
      title="Device Mode"
      onBack={() => navigation.goBack()}
      loading={loading || configuring}
      saving={configuring}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <PickerButtonCell
          label="Device Mode"
          value={loading ? "Loading..." : DEVICE_MODE_OPTIONS[modeIndex]}
          onPress={() => setPickerOpen(true)}
        />
        <SectionSpacer />
        <NormalTextCell
          label="Timing Mode"
          showArrow
          onPress={() => navigation.navigate('TimingMode')}
        />
        <NormalTextCell
          label="Periodic Mode"
          showArrow
          onPress={() => navigation.navigate('PeriodicMode')}
        />
        <NormalTextCell
          label="Motion Mode"
          showArrow
          onPress={() => navigation.navigate('MotionMode')}
        />
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
      {pickerOpen ? (
        <OptionPickerModal
          visible
          title="Device Mode"
          options={[...DEVICE_MODE_OPTIONS]}
          selectedIndex={modeIndex}
          onSelect={index => {
            setPickerOpen(false);
            saveMode(index);
          }}
          onDismiss={() => setPickerOpen(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({scroll: {flex: 1}, bottom: {height: 24}});

export default DeviceModeScreen;