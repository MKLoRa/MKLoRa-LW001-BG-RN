import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import MkSwitchToggle from '../MkSwitchToggle';
import WhitelistToggleCell from './WhitelistToggleCell';

interface Props {
  isOn: boolean;
  whiteList: boolean;
  onToggle: (isOn: boolean) => void;
  onWhiteListChange: (whiteList: boolean) => void;
  onAdd: () => void;
  onRemove: () => void;
  disabled?: boolean;
}

/** 对齐 MKRawAdvDataOperationCell */
const RawAdvDataOperationCell: React.FC<Props> = ({
  isOn,
  whiteList,
  onToggle,
  onWhiteListChange,
  onAdd,
  onRemove,
  disabled,
}) => (
  <View style={[styles.wrap, isOn ? styles.wrapExpanded : null]}>
    <View style={styles.topRow}>
      <Text style={styles.title} numberOfLines={2}>
        Filter by Raw Adv Data
      </Text>
      {isOn ? (
        <View style={styles.ops}>
          <Pressable style={styles.opBtn} onPress={onRemove} disabled={disabled}>
            <Text style={styles.opText}>−</Text>
          </Pressable>
          <Pressable style={styles.opBtn} onPress={onAdd} disabled={disabled}>
            <Text style={styles.opText}>+</Text>
          </Pressable>
        </View>
      ) : null}
      <MkSwitchToggle value={isOn} onValueChange={onToggle} disabled={disabled} />
    </View>
    {isOn ? (
      <WhitelistToggleCell
        selected={whiteList}
        onPress={() => onWhiteListChange(!whiteList)}
        disabled={disabled}
      />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    paddingVertical: 10,
    minHeight: 44,
  },
  wrapExpanded: {minHeight: 80},
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  title: {flex: 1, fontSize: 15, color: '#333'},
  ops: {flexDirection: 'row', gap: 10},
  opBtn: {
    width: 40,
    height: 30,
    borderRadius: 4,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  opText: {fontSize: 22, color: '#333', lineHeight: 24},
});

export default RawAdvDataOperationCell;
