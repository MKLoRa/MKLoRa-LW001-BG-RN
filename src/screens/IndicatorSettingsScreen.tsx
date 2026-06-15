import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readIndicatorSettings,
  configIndicatorSettings,
  IndicatorSettingsState,
  DEFAULT_INDICATOR_SETTINGS,
} from '../utils/indicatorSettingsApi';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const IndicatorSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [state, setState] = useState<IndicatorSettingsState>(DEFAULT_INDICATOR_SETTINGS);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readIndicatorSettings();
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

  const onSave = async () => {
    setConfiguring(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configIndicatorSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setConfiguring(false);
    }
  };

  const busy = loading || configuring;

  return (
    <StackScreenLayout
      title="Indicator Settings"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={busy}
      saving={configuring}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Section 0: Tamper & Low-power */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Tamper"
            value={state.Tamper}
            onValueChange={v => setState(s => ({...s, Tamper: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Low-power"
            value={state.LowPower}
            onValueChange={v => setState(s => ({...s, LowPower: v}))}
            disabled={busy}
          />
        </View>

        {/* Section 1: WIFI Fix */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="In WIFI Fix"
            value={state.InWIFIFix}
            onValueChange={v => setState(s => ({...s, InWIFIFix: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="WIFI Fix Successful"
            value={state.WIFIFixSuccessful}
            onValueChange={v => setState(s => ({...s, WIFIFixSuccessful: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Fail To WIFI Fix"
            value={state.FailToWIFIFix}
            onValueChange={v => setState(s => ({...s, FailToWIFIFix: v}))}
            disabled={busy}
          />
        </View>

        {/* Section 2: Bluetooth Fix */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="In Bluetooth Fix"
            value={state.InBluetoothFix}
            onValueChange={v => setState(s => ({...s, InBluetoothFix: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="BT Fix Successful"
            value={state.BTFixSuccessful}
            onValueChange={v => setState(s => ({...s, BTFixSuccessful: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Fail To BT Fix"
            value={state.FailToBTFix}
            onValueChange={v => setState(s => ({...s, FailToBTFix: v}))}
            disabled={busy}
          />
        </View>

        {/* Section 3: GPS Fix */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="In GPS Fix"
            value={state.InGPSFix}
            onValueChange={v => setState(s => ({...s, InGPSFix: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="GPS Fix successful"
            value={state.GPSFixsuccessful}
            onValueChange={v => setState(s => ({...s, GPSFixsuccessful: v}))}
            disabled={busy}
          />
          <View style={styles.line} />
          <TextSwitchCell
            label="Fail To GPS Fix"
            value={state.FailToGPSFix}
            onValueChange={v => setState(s => ({...s, FailToGPSFix: v}))}
            disabled={busy}
          />
        </View>

        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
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
  bottom: {height: 24},
});

export default IndicatorSettingsScreen;