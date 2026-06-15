import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import RssiSliderCell from '../components/cells/RssiSliderCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import BroadcastTxPowerCell from '../components/BroadcastTxPowerCell';
import {
  readBleSettings,
  configBleSettings,
} from '../utils/broadcastContentApi';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {
  type BroadcastSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
} from '../utils/broadcastContentModel';
import {TxPower} from '../sdk/MKBGSDKDefines';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DEFAULT_STATE: BroadcastSettingsState = {
  advName: '',
  uuid: '',
  major: '0',
  minor: '0',
  measuredPower: -60,
  txPower: TxPower.Neg4dBm,
};

const BroadcastContentScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<BroadcastSettingsState>(DEFAULT_STATE);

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

  return (
    <StackScreenLayout
      title="Broadcast Content"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading || saving}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="ADV Name"
            value={state.advName}
            placeholder="0~13 Characters"
            maxLength={13}
            keyboardType="ascii-capable"
            onChangeText={t => setState(s => ({...s, advName: t}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Proximity UUID"
            value={state.uuid}
            placeholder="16 Bytes"
            maxLength={32}
            inputFilter="hex"
            onChangeText={t => setState(s => ({...s, uuid: t}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Major"
            value={state.major}
            placeholder="0~65535"
            maxLength={5}
            keyboardType="number-pad"
            onChangeText={t => setState(s => ({...s, major: t}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Minor"
            value={state.minor}
            placeholder="0~65535"
            maxLength={5}
            keyboardType="number-pad"
            onChangeText={t => setState(s => ({...s, minor: t}))}
          />
        </View>
        <SectionSpacer />
        <RssiSliderCell
          value={state.measuredPower}
          disabled={loading || saving}
          onChange={measuredPower => setState(s => ({...s, measuredPower}))}
          showNote={false}
          label="RSSI@1m"
        />
        <SectionSpacer />
        <BroadcastTxPowerCell
          value={state.txPower}
          onChange={txPower => setState(s => ({...s, txPower}))}
        />
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default BroadcastContentScreen;