import React, {useCallback, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {StyleSheet, View} from 'react-native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import NoteTextSwitchCell from '../components/cells/NoteTextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  readBgGpsFixSettings,
  configBgGpsFixSettings,
  apiErrorMessage,
} from '../utils/gpsFixApi';
import {waitForBleReady} from '../utils/bgApi';
import {
  type GpsFixState,
  DEFAULT_GPS_FIX,
} from '../utils/gpsFixModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const GpsFixScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [state, setState] = useState<GpsFixState>(DEFAULT_GPS_FIX);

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
      const data = await readBgGpsFixSettings();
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

  const onSave = async () => {
    if (!dataReady || loading || saving) {
      if (loading) {
        showToast('Reading device settings, please wait...');
      }
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        readData(() => false);
        return;
      }
      await configBgGpsFixSettings(state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      readData(() => false);
    } finally {
      setSaving(false);
    }
  };

  const filterDigits = (t: string) => t.replace(/\D/g, '');

  return (
    <StackScreenLayout
      title="GPS Fix"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Coarse Timeout"
            value={state.timeout}
            placeholder="1~7620"
            unit="s"
            maxLength={4}
            keyboardType="number-pad"
            onChangeText={timeout =>
              setState(prev => ({...prev, timeout: filterDigits(timeout)}))
            }
          />
          <View style={styles.line} />
          <TextFieldCell
            label="PDOP Limit"
            value={state.pdop}
            placeholder="25~100"
            unit="x 0.1"
            maxLength={3}
            keyboardType="number-pad"
            onChangeText={pdop =>
              setState(prev => ({...prev, pdop: filterDigits(pdop)}))
            }
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Time Budget"
            value={state.timeBudget}
            placeholder="0~76200"
            unit="s"
            maxLength={5}
            keyboardType="number-pad"
            onChangeText={timeBudget =>
              setState(prev => ({...prev, timeBudget: filterDigits(timeBudget)}))
            }
          />
        </View>
        <SectionSpacer />
        <NoteTextSwitchCell
          label="Extreme Mode"
          value={state.extremeMode}
          onValueChange={extremeMode => setState(prev => ({...prev, extremeMode}))}
          note="*When Extrme Mode is on, the reported GPS data will be shortened to achieve the maximum transmission distance"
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
    backgroundColor: '#e8e8e8',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default GpsFixScreen;
