import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import TextFieldCell from '../components/cells/TextFieldCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  msbRead,
  msbConfig,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const LoRaAppScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [timeSyncInterval, setTimeSyncInterval] = useState('');
  const [reconnectInterval, setReconnectInterval] = useState('');

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      const timeRes = await msbRead.lorawanDevTimeSyncInterval();
      const reconnectRes = await msbRead.lorawanReconnectInterval();
      setTimeSyncInterval(
        timeRes.interval != null ? String(timeRes.interval) : '',
      );
      setReconnectInterval(
        reconnectRes.interval != null ? String(reconnectRes.interval) : '',
      );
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

  const saveData = async () => {
    const t = parseInt(timeSyncInterval, 10);
    const r = parseInt(reconnectInterval, 10);
    if (
      !timeSyncInterval ||
      Number.isNaN(t) ||
      t < 0 ||
      t > 255 ||
      !reconnectInterval ||
      Number.isNaN(r) ||
      r < 0 ||
      r > 30
    ) {
      Alert.alert(
        'Error',
        'Opps！Save failed. Please check the input characters and try again.',
      );
      return;
    }
    setLoading(true);
    try {
      await msbConfig.lorawanDevTimeSyncInterval(t);
      await msbConfig.lorawanReconnectInterval(r);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <StackScreenLayout
      title="Application Settings"
      onBack={() => navigation.goBack()}
      onSave={saveData}
      loading={loading}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Time Sync Interval"
            value={timeSyncInterval}
            placeholder="0~255"
            unit="H"
            maxLength={3}
            onChangeText={setTimeSyncInterval}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Reconnect Interval"
            value={reconnectInterval}
            placeholder="0~30"
            unit="Days"
            maxLength={2}
            onChangeText={setReconnectInterval}
          />
        </View>
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
});

export default LoRaAppScreen;
