import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import NormalTextCell from '../components/cells/NormalTextCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readBleSettings,
  configBleSettings,
} from '../utils/bleSettingsApi';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {
  type BleSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
} from '../utils/bleSettingsModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// PHY 选项（对齐 iOS mk_bg_PHYMode）
const PHY_OPTIONS = [
  '1M PHY (BLE 4.x)',        // mk_bg_PHYMode_BLE4 = 0
  '1M PHY (BLE 5)',          // mk_bg_PHYMode_BLE5 = 1
  '1M PHY (BLE 4.x + BLE 5)', // mk_bg_PHYMode_BLE4AndBLE5 = 2
  'Coded PHY (BLE 5)',       // mk_bg_PHYMode_CodedBLE5 = 3
];

const DEFAULT_STATE: BleSettingsState = {
  beaconModeIsOn: false,
  connectable: false,
  advInterval: '',
  broadcastTimeout: '',
  phy: 0,
};

const BleSettingsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<BleSettingsState>(DEFAULT_STATE);
  const [phyPickerOpen, setPhyPickerOpen] = useState(false);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readBleSettings();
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
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configBleSettings(state);
      showToast('Success');
    } catch (e) {
      const msg = apiErrorMessage(e);
      if (msg === SAVE_VALIDATION_MSG_BLE_SETTINGS) {
        Alert.alert('Error', msg);
      } else {
        showToast(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const onPHYSelect = (index: number) => {
    setState(prev => ({...prev, phy: index}));
    setPhyPickerOpen(false);
  };

  return (
    <StackScreenLayout
      title="Bluetooth Settings"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading || saving}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Broadcast Content - 入口 */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Broadcast Content"
            showArrow
            onPress={() => navigation.navigate('BroadcastContent')}
          />
        </View>

        {/* Beacon Mode 开关 */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Beacon Mode"
            value={state.beaconModeIsOn}
            onValueChange={v => setState(s => ({...s, beaconModeIsOn: v}))}
          />
        </View>

        {/* Beacon Mode 开启时显示的选项 */}
        {state.beaconModeIsOn ? (
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextSwitchCell
                label="Connectable"
                value={state.connectable}
                onValueChange={v => setState(s => ({...s, connectable: v}))}
              />
            </View>
            <SectionSpacer />
            <View style={styles.group}>
              <TextFieldCell
                label="ADV Interval"
                value={state.advInterval}
                placeholder="1~100"
                unit="x 100ms"
                maxLength={3}
                keyboardType="number-pad"
                onChangeText={t => setState(s => ({...s, advInterval: t}))}
              />
            </View>
          </>
        ) : (
          /* Beacon Mode 关闭时显示 Broadcast Timeout */
          <>
            <SectionSpacer />
            <View style={styles.group}>
              <TextFieldCell
                label="Broadcast Timeout"
                value={state.broadcastTimeout}
                placeholder="1~60"
                unit="Mins"
                maxLength={2}
                keyboardType="number-pad"
                onChangeText={t => setState(s => ({...s, broadcastTimeout: t}))}
              />
            </View>
          </>
        )}

        {/* Scanning Type/PHY - 始终显示 */}
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Scanning Type/PHY"
            value={PHY_OPTIONS[state.phy]}
            onPress={() => setPhyPickerOpen(true)}
          />
        </View>

        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      {/* PHY 选择弹窗 */}
      {phyPickerOpen ? (
        <OptionPickerModal
          visible
          title="Scanning Type/PHY"
          options={[...PHY_OPTIONS]}
          selectedIndex={state.phy}
          onSelect={onPHYSelect}
          onDismiss={() => setPhyPickerOpen(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default BleSettingsScreen;