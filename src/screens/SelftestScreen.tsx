import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  pcbaStatusDisplay,
  readSelftest,
  selftestStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {apiErrorMessage} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Selftest'>;

const DEFAULT: SelftestState = {
  gps: '0',
  acceData: '0',
  pcbaStatus: '0',
};

const SelftestScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<SelftestState>(DEFAULT);

  const loadData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      const data = await readSelftest();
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
      loadData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [loadData]),
  );

  return (
    <StackScreenLayout
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      loading={loading}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(state.gps, state.acceData)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(state.pcbaStatus)}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default SelftestScreen;
