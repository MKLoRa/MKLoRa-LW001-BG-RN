import React, {useCallback, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RouteProp} from '@react-navigation/native';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import SectionSpacer from '../components/cells/SectionSpacer';
import RssiSliderCell from '../components/cells/RssiSliderCell';
import BleFilterDataCell from '../components/cells/BleFilterDataCell';
import RawAdvDataOperationCell from '../components/cells/RawAdvDataOperationCell';
import FilterRawAdvDataRowCell from '../components/cells/FilterRawAdvDataRowCell';
import NoteTextSwitchCell from '../components/cells/NoteTextSwitchCell';
import {
  configFilterConditionSettings,
  readFilterConditionSettings,
  type FilterConditionState,
  type FilterRawAdvItem,
} from '../utils/filterConditionApi';
import {
  DEFAULT_FILTER_CONDITION,
  SAVE_VALIDATION_MSG_FILTER_CONDITION,
  validateFilterCondition,
  validateRawAdvItem,
} from '../utils/filterConditionModel';
import {apiErrorMessage, waitForBleReady} from '../utils/bgApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'FilterCondition'>;

const FilterConditionScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const filterClass = route.params?.filterClass ?? 'A';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<FilterConditionState>(DEFAULT_FILTER_CONDITION);

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      setState(await readFilterConditionSettings(filterClass));
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [filterClass]);

  useFocusEffect(
    useCallback(() => {
      readData();
    }, [readData]),
  );

  const patchRawItem = (index: number, patch: Partial<FilterRawAdvItem>) => {
    setState(prev => {
      const rawDataList = [...prev.rawDataList];
      rawDataList[index] = {...rawDataList[index], ...patch};
      return {...prev, rawDataList};
    });
  };

  const addRawItem = () => {
    if (state.rawDataList.length >= 5) {
      showToast('You can set up to 5 filters!');
      return;
    }
    setState(prev => ({
      ...prev,
      rawDataList: [
        ...prev.rawDataList,
        {dataType: '', minIndex: '', maxIndex: '', rawData: ''},
      ],
    }));
  };

  const removeRawItem = () => {
    if (state.rawDataList.length === 0) {
      return;
    }
    setState(prev => ({
      ...prev,
      rawDataList: prev.rawDataList.slice(0, -1),
    }));
  };

  const onSave = async () => {
    if (state.rawDataIsOn) {
      for (const item of state.rawDataList) {
        if (!validateRawAdvItem(item)) {
          showToast('Filter by Raw Adv Data Params Error');
          return;
        }
      }
    }
    if (!validateFilterCondition(state)) {
      showToast(SAVE_VALIDATION_MSG_FILTER_CONDITION);
      return;
    }
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configFilterConditionSettings(filterClass, state);
      showToast('Success');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const busy = loading || saving;
  const title = filterClass === 'A' ? 'Filter Condition A' : 'Filter Condition B';

  return (
    <StackScreenLayout
      title={title}
      onBack={() => navigation.goBack()}
      onSave={onSave}
      loading={busy}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <RssiSliderCell
          value={state.rssi}
          disabled={busy}
          onChange={rssi => setState(s => ({...s, rssi}))}
        />
        <SectionSpacer />
        <View style={styles.group}>
          <BleFilterDataCell
            label="Filter by MAC Address"
            mode="single"
            placeholder="1 ~ 6 Bytes"
            maxLength={12}
            inputFilter="hex"
            value={state.mac}
            onChange={patch => setState(s => ({...s, mac: {...s.mac, ...patch}}))}
          />
          <BleFilterDataCell
            label="Filter by ADV Name"
            mode="single"
            placeholder="1 ~ 29 Characters"
            maxLength={29}
            value={state.advName}
            onChange={patch => setState(s => ({...s, advName: {...s.advName, ...patch}}))}
          />
          <BleFilterDataCell
            label="Filter by iBeacon Proximity UUID"
            mode="single"
            placeholder="1 ~ 16 Bytes"
            maxLength={32}
            inputFilter="hex"
            value={state.uuid}
            onChange={patch => setState(s => ({...s, uuid: {...s.uuid, ...patch}}))}
          />
          <BleFilterDataCell
            label="Filter by iBeacon Major"
            mode="range"
            value={state.major}
            onChange={patch => setState(s => ({...s, major: {...s.major, ...patch}}))}
          />
          <BleFilterDataCell
            label="Filter by iBeacon Minor"
            mode="range"
            value={state.minor}
            onChange={patch => setState(s => ({...s, minor: {...s.minor, ...patch}}))}
          />
        </View>
        <SectionSpacer />
        <RawAdvDataOperationCell
          isOn={state.rawDataIsOn}
          whiteList={state.rawDataWhiteList}
          disabled={busy}
          onToggle={rawDataIsOn => setState(s => ({...s, rawDataIsOn}))}
          onWhiteListChange={rawDataWhiteList =>
            setState(s => ({...s, rawDataWhiteList}))
          }
          onAdd={addRawItem}
          onRemove={removeRawItem}
        />
        {state.rawDataIsOn
          ? state.rawDataList.map((item, index) => (
              <FilterRawAdvDataRowCell
                key={index}
                value={item}
                onChange={patch => patchRawItem(index, patch)}
              />
            ))
          : null}
        <SectionSpacer />
        <NoteTextSwitchCell
          label={`Enable Filter Condition ${filterClass}`}
          value={state.enableFilterConditions}
          onValueChange={enableFilterConditions =>
            setState(s => ({...s, enableFilterConditions}))
          }
          note={`*Turn on the Filter Condition ${filterClass} ,all filtration of this page will take effect.Turn off the Filter Condition ${filterClass}, all filtration of this page will not take effect.`}
        />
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

export default FilterConditionScreen;
