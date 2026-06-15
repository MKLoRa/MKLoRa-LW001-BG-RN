import React from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import {RootStackParamList} from '../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'Options'>;

const OPTIONS = [
  {title: 'LW001-BG PRO-A', proType: 0, needCharging: false},
  {title: 'LW001-BG PRO-B', proType: 1, needCharging: true},
] as const;

const OptionsScreen: React.FC<Props> = ({navigation}) => {
  return (
    <StackScreenLayout title="Device Options">
      <View style={styles.body}>
        <FlatList
          data={[...OPTIONS]}
          keyExtractor={item => item.title}
          renderItem={({item}) => (
            <Pressable
              style={styles.row}
              onPress={() =>
                navigation.navigate('Scan', {
                  proType: item.proType,
                  needCharging: item.needCharging,
                })
              }>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          )}
        />
      </View>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  body: {flex: 1, backgroundColor: '#fff'},
  row: {
    height: 44,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  title: {fontSize: 16, color: '#333'},
  arrow: {fontSize: 20, color: '#ccc'},
});

export default OptionsScreen;
