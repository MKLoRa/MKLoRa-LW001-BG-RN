import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import NoteTextSwitchCell from '../components/cells/NoteTextSwitchCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {
  msbRead,
  msbConfig,
  apiErrorMessage,
  waitForBleReady,
} from '../utils/bgApi';
import {getProType} from '../utils/bgSession';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PositionScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(false);
  const [offlineFix, setOfflineFix] = useState(false);

  const readOfflineFix = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        return;
      }
      const res = await msbRead.offlineFixStatus();
      setOfflineFix(Boolean(res.isOn));
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      readOfflineFix();
    }, [readOfflineFix]),
  );

  const onOfflineFixChange = async (isOn: boolean) => {
    const prev = offlineFix;
    setOfflineFix(isOn);
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        setOfflineFix(prev);
        showToast('The current connection device is in disconnect');
        return;
      }
      await msbConfig.offlineFix(isOn);
    } catch (e) {
      setOfflineFix(prev);
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const openGpsFix = () => {
    if (getProType() === 1) {
      navigation.navigate('GpsFix');
      return;
    }
    navigation.navigate('GpsPosition');
  };

  return (
    <TabScreenLayout title="Positioning Strategy" onBack={onBack} loading={loading}>
      <ScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="WIFI Fix"
            showArrow
            onPress={() => navigation.navigate('WifiPosition')}
          />
          <View style={styles.line} />
          <NormalTextCell
            label="Bluetooth Fix"
            showArrow
            onPress={() => navigation.navigate('BleFix')}
          />
          <View style={styles.line} />
          <NormalTextCell
            label="GPS Fix"
            showArrow
            onPress={openGpsFix}
          />
        </View>
        <SectionSpacer />
        <NoteTextSwitchCell
          label="Offline Fix"
          value={offlineFix}
          onValueChange={onOfflineFixChange}
          note="* Whether to enable positioning when the device fails to connect to the Lorawan network"
        />
      </ScrollView>
    </TabScreenLayout>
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

export default PositionScreen;
