import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readOnOffSettings,
  configOnOffMethod,
  configOffByMagnet,
  configDefaultMode,
  configAutoPowerOn,
  type OnOffSettingsState,
} from '../utils/onOffSettingsApi';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';
import MKBGConnectModel from '../sdk/MKBGConnectModel';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// ON/Off Method 选项
const ON_OFF_METHOD_OPTIONS = ['Multiple approaches', 'Continuous approach'];

// Default Mode 选项
const DEFAULT_MODE_OPTIONS = ['OFF', 'Revert to last mode'];

const OnOffSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [state, setState] = useState<OnOffSettingsState>({
    method: 0,
    offByMagnet: false,
    defaultMode: 0,
    autoPowerOn: false,
  });
  const [methodPickerOpen, setMethodPickerOpen] = useState(false);
  const [defaultModePickerOpen, setDefaultModePickerOpen] = useState(false);

  const deviceType = MKBGConnectModel.shared().deviceType;
  const isV2Charging = deviceType === 2;
  const isFirmware107 = MKBGConnectModel.shared().firmwareVersion107?.() ?? false;

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readOnOffSettings();
      if (!cancelled()) {
        setState(data);
      }
    } catch (e) {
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

  // ON/Off Method 配置 - 实时生效
  const onMethodSelect = async (index: number) => {
    setMethodPickerOpen(false);
    setConfiguring(true);
    try {
      await configOnOffMethod(index);
      setState(prev => ({...prev, method: index}));
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setConfiguring(false);
    }
  };

  // Off By Magnet 开关 - 实时生效
  const onOffByMagnetChange = async (value: boolean) => {
    setState(prev => ({...prev, offByMagnet: value}));
    setConfiguring(true);
    try {
      await configOffByMagnet(value);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      setState(prev => ({...prev, offByMagnet: !value}));
    } finally {
      setConfiguring(false);
    }
  };

  // Default Mode 配置 - 实时生效
  const onDefaultModeSelect = async (index: number) => {
    setDefaultModePickerOpen(false);
    setConfiguring(true);
    try {
      await configDefaultMode(index);
      setState(prev => ({...prev, defaultMode: index}));
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setConfiguring(false);
    }
  };

  // Auto Power On 开关 - 实时生效 (仅 V2 充电版)
  const onAutoPowerOnChange = async (value: boolean) => {
    setState(prev => ({...prev, autoPowerOn: value}));
    setConfiguring(true);
    try {
      await configAutoPowerOn(value);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      setState(prev => ({...prev, autoPowerOn: !value}));
    } finally {
      setConfiguring(false);
    }
  };

  const busy = loading || configuring;

  return (
    <StackScreenLayout
      title="ON/OFF Settings"
      onBack={() => navigation.goBack()}
      loading={busy}
      saving={configuring}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* ON/Off Method - 仅在固件版本 1.0.7 以上显示 */}
        {isFirmware107 ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <PickerButtonCell
                label="ON/Off Method"
                value={ON_OFF_METHOD_OPTIONS[state.method] ?? ON_OFF_METHOD_OPTIONS[0]}
                onPress={() => setMethodPickerOpen(true)}
              />
            </View>
          </>
        ) : null}

        {/* Off By Magnet */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Off By Magnet"
            value={state.offByMagnet}
            onValueChange={onOffByMagnetChange}
            disabled={busy}
          />
        </View>

        {/* Default Mode */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Default Mode"
            value={DEFAULT_MODE_OPTIONS[state.defaultMode] ?? DEFAULT_MODE_OPTIONS[0]}
            onPress={() => setDefaultModePickerOpen(true)}
          />
          <Text style={styles.pickerNote}>
            *Default Operating mode after the device is repowered.
          </Text>
        </View>

        {/* Auto Power On - 仅 V2 充电版显示 */}
        {isV2Charging ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextSwitchCell
                label="Auto Power On"
                value={state.autoPowerOn}
                onValueChange={onAutoPowerOnChange}
                disabled={busy}
              />
              <Text style={styles.switchNote}>
                *When the battery run out, the device will be turned on when the device is in charged.
              </Text>
            </View>
          </>
        ) : null}

        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      {/* ON/Off Method Picker */}
      <OptionPickerModal
        visible={methodPickerOpen}
        title="ON/Off Method"
        options={[...ON_OFF_METHOD_OPTIONS]}
        selectedIndex={state.method}
        onSelect={onMethodSelect}
        onDismiss={() => setMethodPickerOpen(false)}
      />

      {/* Default Mode Picker */}
      <OptionPickerModal
        visible={defaultModePickerOpen}
        title="Default Mode"
        options={[...DEFAULT_MODE_OPTIONS]}
        selectedIndex={state.defaultMode}
        onSelect={onDefaultModeSelect}
        onDismiss={() => setDefaultModePickerOpen(false)}
      />
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {
    backgroundColor: '#fff',
  },
  pickerNote: {
    fontSize: 12,
    color: '#dfdfdf',
    marginTop: 6,
    marginBottom: 10,
    marginHorizontal: 15,
    lineHeight: 16,
  },
  switchNote: {
    fontSize: 12,
    color: '#dfdfdf',
    marginTop: 6,
    marginBottom: 10,
    marginHorizontal: 15,
    lineHeight: 16,
  },
  bottom: {height: 24},
});

export default OnOffSettingsScreen;