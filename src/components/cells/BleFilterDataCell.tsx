import React from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import MkSwitchToggle from '../MkSwitchToggle';
import WhitelistToggleCell from './WhitelistToggleCell';
import {borderedInputStyle} from './TextFieldCell';

export type BleFilterDataValue = {
  isOn: boolean;
  whiteList: boolean;
  textValue: string;
  leftValue?: string;
  rightValue?: string;
};

interface Props {
  label: string;
  mode: 'single' | 'range';
  value: BleFilterDataValue;
  placeholder?: string;
  maxLength?: number;
  inputFilter?: 'hex' | 'decimal' | undefined;
  onChange: (patch: Partial<BleFilterDataValue>) => void;
}

function filterText(
  raw: string,
  inputFilter: Props['inputFilter'],
  maxLength?: number,
): string {
  let next = raw;
  if (inputFilter === 'hex') {
    next = raw.replace(/[^0-9a-fA-F]/g, '');
  } else if (inputFilter === 'decimal') {
    next = raw.replace(/\D/g, '');
  }
  if (maxLength != null) {
    next = next.slice(0, maxLength);
  }
  return next;
}

/** 对齐 MKFilterDataCell：开关 + Whitelist 单选 + 输入区 */
const BleFilterDataCell: React.FC<Props> = ({
  label,
  mode,
  value,
  placeholder,
  maxLength,
  inputFilter,
  onChange,
}) => (
  <View style={[styles.wrap, value.isOn ? styles.wrapOn : styles.wrapOff]}>
    <View style={styles.header}>
      <Text style={styles.label}>{label}</Text>
      <MkSwitchToggle value={value.isOn} onValueChange={isOn => onChange({isOn})} />
    </View>
    {value.isOn ? (
      <>
        <WhitelistToggleCell
          selected={value.whiteList}
          onPress={() => onChange({whiteList: !value.whiteList})}
        />
        {mode === 'single' ? (
          <View style={styles.singleInputWrap}>
            <View style={styles.singleBorderBox}>
              <View style={styles.singleTopLine} />
              <TextInput
                style={styles.singleInput}
                value={value.textValue}
                placeholder={placeholder}
                placeholderTextColor="#999"
                maxLength={maxLength}
                autoCapitalize={inputFilter === 'hex' ? 'characters' : 'none'}
                autoCorrect={false}
                onChangeText={t =>
                  onChange({textValue: filterText(t, inputFilter, maxLength)})
                }
              />
            </View>
          </View>
        ) : (
          <View style={styles.rangeRow}>
            <Text style={styles.rangeLabel}>From</Text>
            <TextInput
              style={[styles.rangeInput, styles.rangeInputLeft]}
              value={value.leftValue ?? ''}
              placeholder="0~65535"
              placeholderTextColor="#999"
              keyboardType="number-pad"
              maxLength={5}
              onChangeText={leftValue =>
                onChange({leftValue: filterText(leftValue, 'decimal', 5)})
              }
            />
            <Text style={styles.rangeLabel}>To</Text>
            <TextInput
              style={[styles.rangeInput, styles.rangeInputRight]}
              value={value.rightValue ?? ''}
              placeholder="0~65535"
              placeholderTextColor="#999"
              keyboardType="number-pad"
              maxLength={5}
              onChangeText={rightValue =>
                onChange({rightValue: filterText(rightValue, 'decimal', 5)})
              }
            />
          </View>
        )}
      </>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e8e8e8',
  },
  wrapOff: {minHeight: 60},
  wrapOn: {minHeight: 145},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 15,
    minHeight: 30,
  },
  label: {flex: 1, fontSize: 15, color: '#333', paddingRight: 10},
  singleInputWrap: {
    marginHorizontal: 15,
    marginBottom: 10,
  },
  singleBorderBox: {
    height: 35,
    ...borderedInputStyle,
    overflow: 'hidden',
  },
  singleTopLine: {
    height: 2,
    backgroundColor: '#e8e8e8',
  },
  singleInput: {
    flex: 1,
    fontSize: 13,
    color: '#333',
    paddingHorizontal: 8,
    paddingVertical: 0,
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingRight: 15,
    paddingBottom: 10,
  },
  rangeLabel: {
    width: 40,
    fontSize: 13,
    color: '#333',
  },
  rangeInput: {
    width: 90,
    height: 35,
    fontSize: 13,
    color: '#333',
    paddingHorizontal: 8,
    ...borderedInputStyle,
  },
  rangeInputLeft: {
    marginLeft: 10,
    marginRight: 15,
  },
  rangeInputRight: {
    marginLeft: 10,
  },
});

export default BleFilterDataCell;
