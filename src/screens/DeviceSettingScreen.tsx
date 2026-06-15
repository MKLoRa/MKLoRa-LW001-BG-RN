import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, Text, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import ChangePasswordModal from '../components/ChangePasswordModal';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {BG_TIME_ZONE_LIST} from '../constants/timeZones';
import {
  readDeviceSettings,
  configTimeZone,
  configShutdownPayload,
  configLowPowerPayload,
  configLowPowerPrompt,
  factoryResetDevice,
  changePassword,
  powerOff,
  LOW_POWER_PROMPT_OPTIONS_V1,
  LOW_POWER_PROMPT_OPTIONS_V2,
} from '../utils/deviceSettingApi';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import MKBGConnectModel from '../sdk/MKBGConnectModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** 对齐 MKBGDeviceController / MKBGDevicePageModel */
const DeviceSettingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [settingPassword, setSettingPassword] = useState(false);
  const [state, setState] = useState({
    currentTimeZone: 12,  // UTC 对应索引 12
    shutdownPayload: false,
    lowPowerPayload: false,
    lowPowerPrompt: 1,
  });
  const [timezonePicker, setTimezonePicker] = useState(false);
  const [promptPicker, setPromptPicker] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);

  const deviceType = MKBGConnectModel.shared().deviceType;
  const isV2Charging = deviceType === 2;  // V2充电版
  const lowPowerPromptOptions = isV2Charging ? LOW_POWER_PROMPT_OPTIONS_V2 : LOW_POWER_PROMPT_OPTIONS_V1;

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      const data = await readDeviceSettings();
      setState(data);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      readData();
    }, [readData]),
  );

// 时区选择 - 传入的是显示索引
const onTimezoneSelect = async (index: number) => {
  setTimezonePicker(false);
  setLoading(true);
  try {
    await configTimeZone(index);  // 直接传入索引，函数内部会转换
    setState(prev => ({...prev, currentTimeZone: index}));
    showToast('Success');
  } catch (e) {
    showToast(apiErrorMessage(e));
  } finally {
    setLoading(false);
  }
};

  // 关机上报开关 - 实时生效
  const onShutdownPayloadChange = async (value: boolean) => {
    setState(prev => ({...prev, shutdownPayload: value}));
    setLoading(true);
    try {
      await configShutdownPayload(value);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      setState(prev => ({...prev, shutdownPayload: !value}));
    } finally {
      setLoading(false);
    }
  };

  // 低电量上报开关 - 实时生效
  const onLowPowerPayloadChange = async (value: boolean) => {
    setState(prev => ({...prev, lowPowerPayload: value}));
    setLoading(true);
    try {
      await configLowPowerPayload(value, state.lowPowerPrompt);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      setState(prev => ({...prev, lowPowerPayload: !value}));
    } finally {
      setLoading(false);
    }
  };

// 低电量提示选择 - 传入的是显示索引
const onPromptSelect = async (index: number) => {
  setPromptPicker(false);
  setLoading(true);
  try {
    await configLowPowerPrompt(index, state.lowPowerPayload);
    setState(prev => ({...prev, lowPowerPrompt: index}));
    showToast('Success');
  } catch (e) {
    showToast(apiErrorMessage(e));
  } finally {
    setLoading(false);
  }
};

  const onFactoryReset = () => {
    Alert.alert(
      'Factory Reset',
      'After factory reset,all the data will be reseted to the factory values.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await factoryResetDevice();
              showToast('Factory reset successfully!Please reconnect the device.');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const onChangePassword = async (password: string) => {
    setPasswordModal(false);
    setSettingPassword(true);
    try {
      await changePassword(password);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSettingPassword(false);
    }
  };

  const onPowerOff = () => {
    Alert.alert(
      'Warning!',
      'Are you sure to turn off the device? Please make sure the device has a button to turn on!',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await powerOff();
              showToast('Power off successfully');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const busy = loading || settingPassword;

  return (
    <TabScreenLayout
      title="Device Settings"
      onBack={onBack}
      loading={busy}
      backgroundColor="#F2F2F2">
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Local Data Sync */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Local Data Sync"
            showArrow
            onPress={() => navigation.navigate('LocalDataSync')}
          />
        </View>

        {/* Indicator Settings */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Indicator Settings"
            showArrow
            onPress={() => navigation.navigate('IndicatorSettings')}
          />
        </View>

        {/* Current Time Zone */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Current Time Zone"
            value={BG_TIME_ZONE_LIST[state.currentTimeZone] ?? BG_TIME_ZONE_LIST[12]}
            onPress={() => setTimezonePicker(true)}
          />
        </View>

        {/* Shutdown Payload + Low-power Payload */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Shutdown Payload"
            value={state.shutdownPayload}
            onValueChange={onShutdownPayloadChange}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Low-power Payload"
            value={state.lowPowerPayload}
            onValueChange={onLowPowerPayloadChange}
          />
        </View>

        {/* On/Off */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="On/Off"
            showArrow
            onPress={() => navigation.navigate('OnOffSettings')}
          />
        </View>

        {/* Low Power Prompt */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Low Power Prompt"
            value={lowPowerPromptOptions[state.lowPowerPrompt] ?? lowPowerPromptOptions[1]}
            onPress={() => setPromptPicker(true)}
          />
          <Text style={styles.pickerNote}>
            *When the battery is less than or equal to {lowPowerPromptOptions[state.lowPowerPrompt]}, the green LED will flashe once every 10 seconds.
          </Text>
        </View>

        {/* Device Information */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Device Information"
            showArrow
            onPress={() => navigation.navigate('DeviceInfo')}
          />
        </View>

        {/* Factory Reset + Change Password */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Factory Reset"
            showArrow
            onPress={onFactoryReset}
          />
          <View style={styles.line} />
          <NormalTextCell
            label="Change Password"
            showArrow
            onPress={() => setPasswordModal(true)}
          />
        </View>

        {/* Power Off */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Power Off"
            value={false}
            onValueChange={v => {
              if (v) {
                onPowerOff();
              }
            }}
          />
        </View>
      </KeyboardFormScrollView>

      {/* Time Zone Picker */}
      <OptionPickerModal
        visible={timezonePicker}
        title="Current Time Zone"
        options={[...BG_TIME_ZONE_LIST]}
        selectedIndex={state.currentTimeZone}
        onSelect={onTimezoneSelect}
        onDismiss={() => setTimezonePicker(false)}
      />

      {/* Low Power Prompt Picker */}
      <OptionPickerModal
        visible={promptPicker}
        title="Low Power Prompt"
        options={[...lowPowerPromptOptions]}
        selectedIndex={state.lowPowerPrompt}
        onSelect={onPromptSelect}
        onDismiss={() => setPromptPicker(false)}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        visible={passwordModal}
        onCancel={() => setPasswordModal(false)}
        onConfirm={onChangePassword}
      />
    </TabScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {
    backgroundColor: '#fff',
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 15,
  },
  pickerNote: {
    fontSize: 12,
    color: '#dfdfdf',
    marginTop: 6,
    marginBottom: 10,
    marginHorizontal: 15,
    lineHeight: 16,
  },
});

export default DeviceSettingScreen;