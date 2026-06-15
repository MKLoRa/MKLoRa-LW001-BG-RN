import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import NormalTextCell from '../components/cells/NormalTextCell';
import FilterConditionCell from '../components/cells/FilterConditionCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readBleFixSettings,
  configBleFixSettings,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/bgApi';
import {type BleFixState, DEFAULT_BLE_FIX} from '../utils/bleFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const BleFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<BleFixState>(DEFAULT_BLE_FIX);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    setDataReady(false);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readBleFixSettings();
      if (!cancelled()) {
        setState(data);
        setDataReady(true);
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

  const busy = loading || saving;
  const logicalEnabled = state.conditionAIsOn && state.conditionBIsOn;

  const onSave = async () => {
    if (!dataReady || busy) {
      if (loading) {
        showToast('Reading device settings, please wait...');
      }
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configBleFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const filterDigits = (t: string) => t.replace(/\D/g, '');

  return (
    <StackScreenLayout
      title="Bluetooth Fix"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={!dataReady || busy}
      loading={busy}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Positioning Timeout"
            value={state.timeout}
            placeholder="1~10"
            unit="S"
            maxLength={2}
            onChangeText={t =>
              setState(s => ({...s, timeout: filterDigits(t)}))
            }
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Number Of MAC"
            value={state.number}
            placeholder="1~5"
            maxLength={1}
            onChangeText={t => setState(s => ({...s, number: filterDigits(t)}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Filter Condition  A"
            value={state.conditionAIsOn ? 'ON' : 'OFF'}
            showArrow
            onPress={() => navigation.navigate('FilterCondition', {filterClass: 'A'})}
          />
          <View style={styles.line} />
          <NormalTextCell
            label="Filter Condition  B"
            value={state.conditionBIsOn ? 'ON' : 'OFF'}
            showArrow
            onPress={() => navigation.navigate('FilterCondition', {filterClass: 'B'})}
          />
        </View>
        <SectionSpacer />
        <FilterConditionCell
          enabled={logicalEnabled}
          abIsOr={state.abIsOr}
          onChange={abIsOr => setState(s => ({...s, abIsOr}))}
        />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
});

export default BleFixScreen;
