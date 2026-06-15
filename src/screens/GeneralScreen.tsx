import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {
  msbRead,
  msbConfig,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const GeneralScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [interval, setInterval] = useState('');

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      const ready = await waitForBleReady();
      if (!ready) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await new Promise<void>(r => setTimeout(r, 150));
      const res = await msbRead.heartbeatInterval();
      const v = res.interval;
      setInterval(v != null ? String(v) : '');
    } catch (e) {
      showToast(apiErrorMessage(e) || 'Read Interval Error');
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
    const n = parseInt(interval, 10);
    if (!interval || Number.isNaN(n) || n < 300 || n > 86400) {
      Alert.alert(
        'Error',
        'Opps！Save failed. Please check the input characters and try again.',
      );
      return;
    }
    setLoading(true);
    try {
      await msbConfig.heartbeatInterval(n);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <TabScreenLayout
      title="General Settings"
      onBack={onBack}
      onSave={saveData}
      loading={loading}>
      <KeyboardFormScrollView style={styles.scroll}>
        {/* Device Mode */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Device Mode"
            showArrow
            onPress={() => navigation.navigate('DeviceMode')}
          />
        </View>

        {/* Auxiliary Operation */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Auxiliary Operation"
            showArrow
            onPress={() => navigation.navigate('Auxiliary')}
          />
        </View>

        {/* Heartbeat Interval */}
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Heartbeat Interval"
            value={interval}
            placeholder="300~86400"
            unit="S"
            maxLength={5}
            keyboardType="number-pad"
            onChangeText={setInterval}
          />
        </View>

        {/* Bluetooth Settings */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Bluetooth Settings"
            showArrow
            onPress={() => navigation.navigate('BleSettings')}
          />
        </View>

        {/* 3-Axis Settings */}
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="3-Axis Settings"
            showArrow
            onPress={() => navigation.navigate('AxisSetting')}
          />
        </View>
      </KeyboardFormScrollView>
    </TabScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
});

export default GeneralScreen;