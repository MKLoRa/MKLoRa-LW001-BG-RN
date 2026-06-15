import React, {useCallback} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {TxPower} from '../sdk/MKBGSDKDefines';
import {
  BG_BLE_TX_POWER_LEVELS,
  pbBleTxPowerFromIndex,
  pbBleTxPowerIndex,
  txPowerLabel,
} from '../utils/broadcastContentModel';

interface Props {
  value: TxPower;
  onChange: (v: TxPower) => void;
  disabled?: boolean;
}

const BroadcastTxPowerCell: React.FC<Props> = ({value, onChange, disabled = false}) => {
  const index = pbBleTxPowerIndex(value);
  const maxIndex = BG_BLE_TX_POWER_LEVELS.length - 1;
  const label = txPowerLabel(value);

  const onDecrease = useCallback(() => {
    if (!disabled && index > 0) {
      onChange(pbBleTxPowerFromIndex(index - 1));
    }
  }, [index, onChange, disabled]);

  const onIncrease = useCallback(() => {
    if (!disabled && index < maxIndex) {
      onChange(pbBleTxPowerFromIndex(index + 1));
    }
  }, [index, maxIndex, onChange, disabled]);

  return (
    <View style={[styles.wrap, disabled && styles.disabled]}>
      <View style={styles.header}>
        <Text style={styles.title}>Tx Power</Text>
        <Text style={styles.valueDisplay}>{label}</Text>
      </View>
      <Text style={styles.note}>-40dBm  -20dBm  -16dBm  -12dBm  -8dBm  -4dBm  0dBm  2dBm  3dBm  4dBm  5dBm  6dBm  7dBm  8dBm</Text>
      <View style={styles.sliderRow}>
        <Pressable
          onPress={onDecrease}
          hitSlop={8}
          style={({pressed}) => [
            styles.stepBtn,
            pressed && styles.stepBtnPressed,
            (disabled || index === 0) && styles.stepBtnDisabled,
          ]}
          disabled={disabled || index === 0}>
          <Text style={[
            styles.stepBtnText,
            (disabled || index === 0) && styles.stepBtnTextDisabled,
          ]}>−</Text>
        </Pressable>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {width: `${(index / maxIndex) * 100}%`},
            ]}
          />
          {/* 刻度标记 */}
          <View style={styles.marks}>
            {BG_BLE_TX_POWER_LEVELS.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.mark,
                  idx === index && styles.markActive,
                ]}
              />
            ))}
          </View>
        </View>
        <Pressable
          onPress={onIncrease}
          hitSlop={8}
          style={({pressed}) => [
            styles.stepBtn,
            pressed && styles.stepBtnPressed,
            (disabled || index === maxIndex) && styles.stepBtnDisabled,
          ]}
          disabled={disabled || index === maxIndex}>
          <Text style={[
            styles.stepBtnText,
            (disabled || index === maxIndex) && styles.stepBtnTextDisabled,
          ]}>+</Text>
        </Pressable>
      </View>
      <View style={styles.valueRow}>
        <Text style={styles.minLabel}>{txPowerLabel(BG_BLE_TX_POWER_LEVELS[0])}</Text>
        <Text style={styles.maxLabel}>{txPowerLabel(BG_BLE_TX_POWER_LEVELS[maxIndex])}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
  },
  disabled: {
    opacity: 0.6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  valueDisplay: {
    fontSize: 15,
    fontWeight: '500',
    color: '#2F84D0',
  },
  note: {
    fontSize: 11,
    color: '#999',
    marginBottom: 12,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPressed: {
    backgroundColor: '#e0e0e0',
  },
  stepBtnDisabled: {
    backgroundColor: '#f5f5f5',
  },
  stepBtnText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#2F84D0',
  },
  stepBtnTextDisabled: {
    color: '#ccc',
  },
  track: {
    flex: 1,
    height: 8,
    backgroundColor: '#e8e8e8',
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  fill: {
    height: '100%',
    backgroundColor: '#2F84D0',
    borderRadius: 4,
  },
  marks: {
    position: 'absolute',
    flexDirection: 'row',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  mark: {
    width: 2,
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 1,
  },
  markActive: {
    backgroundColor: '#fff',
    height: 14,
    width: 2,
  },
  valueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  minLabel: {
    fontSize: 11,
    color: '#999',
  },
  maxLabel: {
    fontSize: 11,
    color: '#999',
  },
});

export default BroadcastTxPowerCell;