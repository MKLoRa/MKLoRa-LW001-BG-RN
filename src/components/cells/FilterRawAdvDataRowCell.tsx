import React from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import type {FilterRawAdvItem} from '../../utils/filterConditionModel';

interface Props {
  value: FilterRawAdvItem;
  onChange: (patch: Partial<FilterRawAdvItem>) => void;
}

/** 对齐 MKFilterRawAdvDataCell：DataType + Min~Max Byte + Raw data field */
const FilterRawAdvDataRowCell: React.FC<Props> = ({value, onChange}) => (
  <View style={styles.wrap}>
    <View style={styles.topRow}>
      <TextInput
        style={styles.smallInput}
        value={value.dataType}
        placeholder="Data Type"
        placeholderTextColor="#999"
        maxLength={2}
        autoCapitalize="characters"
        onChangeText={t => onChange({dataType: t.replace(/[^0-9a-fA-F]/g, '')})}
      />
      <TextInput
        style={styles.indexInput}
        value={value.minIndex}
        placeholder=""
        placeholderTextColor="#999"
        maxLength={2}
        keyboardType="number-pad"
        onChangeText={minIndex => onChange({minIndex: minIndex.replace(/\D/g, '')})}
      />
      <Text style={styles.tilde}>~</Text>
      <TextInput
        style={styles.indexInput}
        value={value.maxIndex}
        placeholder=""
        placeholderTextColor="#999"
        maxLength={2}
        keyboardType="number-pad"
        onChangeText={maxIndex => onChange({maxIndex: maxIndex.replace(/\D/g, '')})}
      />
      <Text style={styles.unit}>Byte</Text>
    </View>
    <TextInput
      style={styles.rawInput}
      value={value.rawData}
      placeholder="Raw data field"
      placeholderTextColor="#999"
      maxLength={58}
      autoCapitalize="characters"
      onChangeText={rawData => onChange({rawData: rawData.replace(/[^0-9a-fA-F]/g, '')})}
    />
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 5,
    minHeight: 95,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  smallInput: {
    width: 70,
    height: 30,
    borderWidth: 0.5,
    borderColor: '#a2a2a2',
    borderRadius: 6,
    paddingHorizontal: 8,
    fontSize: 13,
    color: '#333',
    marginRight: 20,
  },
  indexInput: {
    width: 40,
    height: 30,
    borderWidth: 0.5,
    borderColor: '#a2a2a2',
    borderRadius: 6,
    paddingHorizontal: 6,
    fontSize: 13,
    color: '#333',
  },
  tilde: {
    width: 20,
    textAlign: 'center',
    fontSize: 20,
    color: '#333',
  },
  unit: {
    marginLeft: 3,
    fontSize: 13,
    color: '#333',
    width: 40,
  },
  rawInput: {
    height: 30,
    borderWidth: 0.5,
    borderColor: '#a2a2a2',
    borderRadius: 6,
    paddingHorizontal: 8,
    fontSize: 13,
    color: '#333',
  },
});

export default FilterRawAdvDataRowCell;
