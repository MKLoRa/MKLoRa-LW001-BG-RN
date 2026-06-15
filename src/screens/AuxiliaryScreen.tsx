import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {apiErrorMessage, waitForBleReady} from '../utils/filterDeviceApi';
import {readTamperAlarm, configTamperAlarm} from '../utils/auxiliaryApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type AuxiliaryRoute = 'Downlink' | 'Vibration' | 'ManDown' | 'ActiveStateCount';

/** 对齐 iOS MKBGAuxoliaryController loadSection0Datas */
const MENU_ITEMS: {label: string; route: AuxiliaryRoute}[] = [
  {label: 'Downlink For Position', route: 'Downlink'},
  {label: 'Shock Detection', route: 'Vibration'},
  {label: 'ManDown Detection', route: 'ManDown'},
  {label: 'Active State Count', route: 'ActiveStateCount'},
];

const AuxiliaryScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [configuring, setConfiguring] = useState(false);
  const [tamperAlarmEnabled, setTamperAlarmEnabled] = useState(false);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readTamperAlarm();
      if (!cancelled()) {
        setTamperAlarmEnabled(data.isOn);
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

  const onTamperAlarmChange = async (value: boolean) => {
    setConfiguring(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        await readData(() => false);
        return;
      }
      await configTamperAlarm(value);
      setTamperAlarmEnabled(value);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
      await readData(() => false);
    } finally {
      setConfiguring(false);
    }
  };

  return (
    <StackScreenLayout
      title="Auxiliary Operation"
      onBack={() => navigation.goBack()}
      loading={loading || configuring}>
      <ScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          {MENU_ITEMS.map(item => (
            <NormalTextCell
              key={item.route}
              label={item.label}
              showArrow
              onPress={() => navigation.navigate(item.route)}
            />
          ))}
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Tamper Alarm"
            value={tamperAlarmEnabled}
            onValueChange={onTamperAlarmChange}
            disabled={configuring}
          />
        </View>
        <View style={styles.bottom} />
      </ScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default AuxiliaryScreen;