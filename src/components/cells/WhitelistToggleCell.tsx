import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

interface Props {
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

/** 对齐 MKFilterDataCell / MKRawAdvDataOperationCell 的 Whitelist 单选按钮 */
const WhitelistToggleCell: React.FC<Props> = ({selected, onPress, disabled}) => (
  <Pressable
    style={[styles.btn, disabled && styles.disabled]}
    onPress={onPress}
    disabled={disabled}>
    <View style={[styles.icon, selected && styles.iconSelected]}>
      {selected ? <Text style={styles.check}>✓</Text> : null}
    </View>
    <Text style={styles.label}>Whitelist</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: 15,
    marginBottom: 8,
    minWidth: 120,
    height: 30,
  },
  disabled: {opacity: 0.4},
  icon: {
    width: 15,
    height: 15,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#999',
    marginRight: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconSelected: {
    borderColor: '#2F84D0',
    backgroundColor: '#2F84D0',
  },
  check: {fontSize: 10, color: '#fff', fontWeight: '700'},
  label: {fontSize: 13, color: '#333'},
});

export default WhitelistToggleCell;
