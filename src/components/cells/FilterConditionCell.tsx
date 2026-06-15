import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {NAVBAR_COLOR} from '../../theme/colors';
import OptionPickerModal from '../OptionPickerModal';

const OPTIONS = ['And', 'Or'] as const;

interface Props {
  enabled: boolean;
  abIsOr: boolean;
  onChange: (abIsOr: boolean) => void;
}

const FilterConditionCell: React.FC<Props> = ({enabled, abIsOr, onChange}) => {
  const [pickerVisible, setPickerVisible] = React.useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.left}>Filter Condition  A</Text>
      <Pressable
        style={[styles.centerBtn, !enabled && styles.centerBtnDisabled]}
        disabled={!enabled}
        onPress={() => setPickerVisible(true)}>
        <Text style={[styles.centerText, !enabled && styles.centerTextDisabled]}>
          {OPTIONS[abIsOr ? 1 : 0]}
        </Text>
      </Pressable>
      <Text style={styles.right}>Filter Condition  B</Text>

      {pickerVisible ? (
        <OptionPickerModal
          visible
          title="Filter Relationship"
          options={[...OPTIONS]}
          selectedIndex={abIsOr ? 1 : 0}
          onSelect={index => {
            onChange(index === 1);
            setPickerVisible(false);
          }}
          onDismiss={() => setPickerVisible(false)}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    backgroundColor: '#fff',
  },
  left: {flex: 1, fontSize: 15, color: '#333'},
  right: {flex: 1, fontSize: 15, color: '#333', textAlign: 'right'},
  centerBtn: {
    width: 50,
    height: 35,
    borderRadius: 4,
    backgroundColor: NAVBAR_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerBtnDisabled: {backgroundColor: '#ccc'},
  centerText: {fontSize: 14, color: '#fff', fontWeight: '600'},
  centerTextDisabled: {color: '#666'},
});

export default FilterConditionCell;
