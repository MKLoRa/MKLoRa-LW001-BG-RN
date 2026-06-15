import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import TextFieldCell from '../components/cells/TextFieldCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import ButtonNoteCell from '../components/cells/ButtonNoteCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  configManDown,
  readManDown,
  configIdleStatusReset,
} from '../utils/auxiliaryApi';
import {apiErrorMessage, waitForBleReady} from '../utils/filterDeviceApi';
import {
  type ManDownState,
  SAVE_VALIDATION_MSG_AUXILIARY,
} from '../utils/auxiliaryModel';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const DEFAULT_STATE: ManDownState = {
  detection: false,
  timeout: '1',  // 使用 timeout，不是 idleTimeout
};

const ManDownScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [state, setState] = useState<ManDownState>(DEFAULT_STATE);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readManDown();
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
      await configManDown(state);
      showToast('Success');
    } catch (e) {
      const msg = apiErrorMessage(e);
      if (msg === SAVE_VALIDATION_MSG_AUXILIARY) {
        Alert.alert('Error', msg);
      } else {
        showToast(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const onIdleStatusReset = () => {
    Alert.alert(
      'Reset Idle Status',
      'Whether to confirm the reset',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'YES',
          onPress: async () => {
            setResetting(true);
            try {
              if (!(await waitForBleReady())) {
                showToast('The current connection device is in disconnect');
                return;
              }
              await configIdleStatusReset();
              showToast('Reset Success');
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setResetting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <StackScreenLayout
      title="ManDown Detection"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={loading || saving || resetting}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Man Down Detection"
            value={state.detection}
            onValueChange={v => setState(s => ({...s, detection: v}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Idle Detection Timeout"
            value={state.timeout}
            placeholder="1~8760"
            unit="H"
            maxLength={4}
            keyboardType="number-pad"
            onChangeText={t => setState(s => ({...s, timeout: t}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <ButtonNoteCell
            label="Idle Status"
            buttonTitle="Reset"
            note=""
            onPress={onIdleStatusReset}
            disabled={resetting}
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

export default ManDownScreen;